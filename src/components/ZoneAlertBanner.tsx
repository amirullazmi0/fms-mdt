'use client';
// Banner peringatan zona di atas layar MDT. Tidak menutup tombol status: operator tetap bisa
// menekan status saat banner tampil.
import { AlertTriangle, Gauge, MapPinned } from 'lucide-react';
import type { ZoneAlert } from '@/lib/zoneAlert';
import { cn } from '@/lib/utils';

const KIND: Record<string, string> = {
    downhill: 'Turunan',
    crossing: 'Crossing',
    barge: 'Area tongkang',
    other: 'Zona',
    hazard: 'Bahaya',
};

export function ZoneAlertBanner({ alert }: { alert: ZoneAlert | null }) {
    if (!alert) return null;
    const { level, zone, distM, inside, speed } = alert;
    const where = inside ? 'di dalam zona' : `${distM} m di depan`;

    if (level === 'over') {
        return (
            <div
                role="alert"
                className="pointer-events-none fixed inset-x-0 top-0 z-50 flex items-center gap-4 bg-red-600 px-5 py-4 text-white shadow-2xl motion-safe:animate-pulse"
            >
                <Gauge className="size-12 shrink-0" />
                <div className="min-w-0 flex-1">
                    <p className="text-[clamp(1.5rem,4vh,2.5rem)] font-black leading-tight">KURANGI KECEPATAN</p>
                    <p className="truncate text-lg font-semibold">
                        {KIND[zone.kind] ?? 'Zona'}: {zone.name}
                    </p>
                </div>
                <div className="shrink-0 text-right">
                    <p className="text-[clamp(2rem,6vh,3.5rem)] font-black leading-none tabular-nums">{speed}</p>
                    <p className="text-lg font-bold">batas {zone.limitKmh} km/jam</p>
                </div>
            </div>
        );
    }

    const hazard = level === 'hazard';
    const Icon = hazard ? AlertTriangle : MapPinned;
    return (
        <div
            role="status"
            className={cn(
                'pointer-events-none fixed inset-x-0 top-0 z-50 flex items-center gap-4 px-5 py-3 shadow-2xl',
                hazard ? 'bg-amber-400 text-amber-950' : 'bg-sky-500 text-sky-950',
            )}
        >
            <Icon className="size-10 shrink-0" />
            <div className="min-w-0 flex-1">
                <p className="truncate text-[clamp(1.25rem,3.4vh,2rem)] font-black leading-tight">
                    {hazard ? `AWAS ${zone.name.toUpperCase()}` : `${KIND[zone.kind] ?? 'Zona'}: ${zone.name}`}
                </p>
                <p className="text-lg font-semibold">
                    {where} · batas {zone.limitKmh} km/jam
                </p>
            </div>
            <p className="shrink-0 text-[clamp(1.5rem,4.5vh,2.75rem)] font-black tabular-nums">{speed} km/jam</p>
        </div>
    );
}
