// Peringatan zona di kabin, dihitung di tablet (tetap jalan tanpa sinyal).
// Zona diunduh saat sync (bootstrap) dan tersimpan di IndexedDB bersama data lain.

import type { SpeedZone } from './types';

/** Jarak mulai memberi tahu sebelum masuk zona (meter dari tepi zona). */
export const NEAR_M = 100;
/** Titik bahaya diperingatkan lebih awal. */
export const HAZARD_NEAR_M = 150;

export type ZoneAlertLevel = 'over' | 'hazard' | 'near';

export interface ZoneAlert {
    level: ZoneAlertLevel;
    zone: SpeedZone;
    /** Jarak ke tepi zona (0 = sudah di dalam). */
    distM: number;
    inside: boolean;
    speed: number;
}

export function distanceM(aLat: number, aLng: number, bLat: number, bLng: number): number {
    const rad = (d: number) => (d * Math.PI) / 180;
    const x =
        Math.sin(rad(bLat - aLat) / 2) ** 2 +
        Math.cos(rad(aLat)) * Math.cos(rad(bLat)) * Math.sin(rad(bLng - aLng) / 2) ** 2;
    return 6371000 * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
}

const RANK: Record<ZoneAlertLevel, number> = { over: 3, hazard: 2, near: 1 };

/**
 * Peringatan paling penting untuk posisi & kecepatan ini, atau null.
 * - over: di dalam zona dan melebihi batas.
 * - hazard: mendekati / di dalam titik bahaya, berapa pun kecepatannya.
 * - near: mendekati zona batas kecepatan (belum masuk), atau di dalam tapi masih di bawah batas.
 */
export function zoneAlert(zones: SpeedZone[], lat: number, lng: number, speed: number): ZoneAlert | null {
    let best: ZoneAlert | null = null;
    for (const z of zones) {
        const edge = distanceM(lat, lng, z.lat, z.lng) - z.radius;
        const inside = edge <= 0;
        const distM = Math.max(0, Math.round(edge));
        let level: ZoneAlertLevel | null = null;
        if (inside && speed > z.limitKmh) level = 'over';
        else if (z.kind === 'hazard' && edge <= HAZARD_NEAR_M) level = 'hazard';
        else if (edge <= NEAR_M) level = 'near';
        if (!level) continue;
        const a: ZoneAlert = { level, zone: z, distM, inside, speed };
        if (!best || RANK[level] > RANK[best.level] || (RANK[level] === RANK[best.level] && distM < best.distM)) best = a;
    }
    return best;
}
