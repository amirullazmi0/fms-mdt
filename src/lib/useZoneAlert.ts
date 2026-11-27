'use client';
// Peringatan zona di kabin. Posisi & kecepatan diambil dari GPS tablet (tetap jalan tanpa sinyal);
// kalau GPS tablet mati / ditolak, pakai posisi tracker unit selama datanya masih baru.

import { useEffect, useRef, useState } from 'react';
import type { MdtPosition, SpeedZone } from './types';
import { distanceM, zoneAlert, type ZoneAlert } from './zoneAlert';

const TABLET_FRESH_MS = 15_000;
const TRACKER_FRESH_MS = 60_000;

export type GpsSource = 'tablet' | 'tracker' | 'none';

interface Fix {
    lat: number;
    lng: number;
    speed: number; // km/jam
    time: number;
}

// ---- Bunyi (Web Audio, tanpa file). Browser baru mengizinkan bunyi setelah layar disentuh. ----
let ctx: AudioContext | null = null;
function audio(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!ctx) {
        const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AC) return null;
        ctx = new AC();
    }
    if (ctx.state === 'suspended') void ctx.resume().catch(() => {});
    return ctx;
}

function beep(freq: number, ms: number, delay = 0) {
    const a = audio();
    if (!a) return;
    const t = a.currentTime + delay / 1000;
    const osc = a.createOscillator();
    const gain = a.createGain();
    osc.type = 'square';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.35, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + ms / 1000);
    osc.connect(gain).connect(a.destination);
    osc.start(t);
    osc.stop(t + ms / 1000 + 0.02);
}

export function useZoneAlert(zones: SpeedZone[], tracker: MdtPosition | null) {
    const [fix, setFix] = useState<Fix | null>(null);
    const [denied, setDenied] = useState(false);
    const [now, setNow] = useState(() => Date.now());
    const prev = useRef<Fix | null>(null);

    // Buka kunci bunyi pada sentuhan pertama.
    useEffect(() => {
        const unlock = () => audio();
        window.addEventListener('pointerdown', unlock);
        return () => window.removeEventListener('pointerdown', unlock);
    }, []);

    // GPS tablet.
    useEffect(() => {
        if (typeof navigator === 'undefined' || !navigator.geolocation) return;
        const id = navigator.geolocation.watchPosition(
            (p) => {
                const time = p.timestamp || Date.now();
                const { latitude: lat, longitude: lng } = p.coords;
                let speed = p.coords.speed != null && p.coords.speed >= 0 ? p.coords.speed * 3.6 : NaN;
                const last = prev.current;
                if (Number.isNaN(speed)) {
                    const dt = last ? (time - last.time) / 1000 : 0;
                    speed = last && dt >= 1 && dt <= 30 ? (distanceM(last.lat, last.lng, lat, lng) / dt) * 3.6 : 0;
                }
                const f = { lat, lng, speed: Math.round(speed), time };
                prev.current = f;
                setFix(f);
                setDenied(false);
            },
            (err) => {
                if (err.code === err.PERMISSION_DENIED) setDenied(true);
            },
            { enableHighAccuracy: true, maximumAge: 2000, timeout: 20_000 },
        );
        return () => navigator.geolocation.clearWatch(id);
    }, []);

    // Detak 2 detik: posisi yang basi tidak dipakai lagi.
    useEffect(() => {
        const t = setInterval(() => setNow(Date.now()), 2000);
        return () => clearInterval(t);
    }, []);

    let source: GpsSource = 'none';
    let pos: Fix | null = null;
    if (fix && now - fix.time < TABLET_FRESH_MS) {
        source = 'tablet';
        pos = fix;
    } else if (tracker && now - tracker.time < TRACKER_FRESH_MS) {
        source = 'tracker';
        pos = { lat: tracker.lat, lng: tracker.lng, speed: tracker.speed, time: tracker.time };
    }
    const alert: ZoneAlert | null = pos && zones.length ? zoneAlert(zones, pos.lat, pos.lng, pos.speed) : null;

    // Bunyi: melebihi batas = bip tiap detik; masuk peringatan baru = bip sekali (bahaya: 3 kali).
    const key = alert ? `${alert.zone.id}|${alert.level}` : '';
    const lastKey = useRef('');
    useEffect(() => {
        if (key && key !== lastKey.current) {
            if (alert?.level === 'hazard') [0, 250, 500].forEach((d) => beep(880, 180, d));
            else if (alert?.level === 'near') beep(660, 200);
        }
        lastKey.current = key;
        if (alert?.level !== 'over') return;
        beep(1200, 300);
        const t = setInterval(() => beep(1200, 300), 1000);
        return () => clearInterval(t);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [key]);

    return { alert, source, denied };
}
