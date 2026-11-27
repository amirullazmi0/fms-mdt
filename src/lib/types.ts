// Bentuk data dari backend (/api/mdt/*). Waktu = epoch ms.

export type DelayCategory = 'working' | 'standby_planned' | 'standby_unplanned' | 'breakdown';
export type UnitStatus = 'working' | 'standby' | 'breakdown';

export interface DelayCode {
    code: string;
    name: string;
    category: DelayCategory;
    status: UnitStatus;
    icon: string | null;
    sort: number;
    active: boolean;
}

export interface MdtUnit {
    imei: string;
    label: string;
    vehicle: string | null;
    unitType: string;
    payloadTon: number;
}

export interface MdtOperator {
    id: string;
    name: string;
    employeeNo: string | null;
}

export interface MdtDuty {
    assignmentId: string;
    shiftId: string;
    shiftName: string;
    /** finishing = shift sudah ditutup, ritase terakhir (hauling / dumping) belum selesai. */
    shiftStatus: 'planned' | 'active' | 'finishing';
    plannedStart: number;
    plannedEnd: number;
    startedAt: number | null;
    routeId: string;
    routeName: string;
    loadingName: string;
    unloadingName: string;
    driverId: string;
    driverName: string;
    targetRit: number | null; // target unit ini = target fleet ÷ jumlah DT fleet
    targetTon: number | null;
    fleetTargetRit?: number | null; // target fleet (rute) per shift
    fleetTargetTon?: number | null;
    fleetUnits?: number; // jumlah DT di fleet itu
    loading: MdtSite; // pit rute
    unloading: MdtSite; // dumping rute
}

export interface SiteZone {
    id?: string;
    kind: 'queue' | 'spot';
    lat: number;
    lng: number;
    radius: number;
}

export interface MdtSite {
    id: string;
    name: string;
    lat: number;
    lng: number;
    radius: number;
    zones: SiteZone[];
}

/** Posisi unit dari alat GPS / tracker di unit tersebut. time = waktu GPS. */
export interface MdtPosition {
    lat: number;
    lng: number;
    angle: number | null; // arah hadap (derajat), null = tidak diketahui
    speed: number; // km/jam
    time: number;
}

export interface MdtProduction {
    rit: number;
    ton: number;
    avgCycleMs: number;
    at: number;
}

export interface UnitStatusLog {
    id: string;
    delayCode: string | null;
    delayName: string | null;
    status: UnitStatus;
    startAt: number;
    source: string;
}

export interface MdtBootstrap {
    serverTime: number;
    unit: MdtUnit;
    duty: MdtDuty | null;
    production: MdtProduction | null;
    delayCodes: DelayCode[];
    operators: MdtOperator[];
    current: UnitStatusLog | null;
    position: MdtPosition | null; // posisi terakhir dari tracker unit (saat sync)
    zones?: SpeedZone[]; // zona batas kecepatan & bahaya aktif (dicek di tablet, tanpa sinyal)
}

/** Zona batas kecepatan. hazard = titik bahaya (lubang, longsoran): diperingatkan setiap mendekat. */
export interface SpeedZone {
    id: string;
    name: string;
    kind: 'downhill' | 'crossing' | 'barge' | 'other' | 'hazard';
    lat: number;
    lng: number;
    radius: number; // meter
    limitKmh: number;
}

export interface MdtPairResponse {
    token: string;
    imei: string;
    unit: MdtUnit;
}

export interface MdtStatusBatchResult {
    accepted: string[];
    rejected: string[];
    offsetMs: number;
}

/** Status yang sedang berlaku di tablet (bisa belum terkirim). */
export interface LocalStatus {
    delayCode: string;
    name: string;
    category: DelayCategory;
    since: number;
    auto?: boolean; // diisi status otomatis dari GPS (server), bukan ditekan operator
}

export interface ApiEnvelope<T> {
    success: boolean;
    message: string;
    data: T;
}
