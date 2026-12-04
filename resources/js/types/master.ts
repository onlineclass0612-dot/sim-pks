/**
 * Master Data Territory & Election Entities
 * Centralized TypeScript interfaces for Dapil, Kecamatan, Desa, and TPS.
 */

export interface Dapil {
    id: number;
    nama: string;
    nomor_urut: number;
    alokasi_kursi: number;
    kecamatan_count?: number;
    desa_count?: number;
    kecamatan?: Array<{ id: string; nama: string; dapil_id: number }>;
}

export interface Wilayah {
    id: string;
    nama: string;
    tingkat: 'kecamatan' | 'desa';
    parent_id?: string;
    dapil_id: number | null;
    dapil?: Dapil;
    tps_count?: number;
    children?: Wilayah[];
}

export interface SaksiUtama {
    id: number;
    name: string;
    phone_number: string;
    tps_id: number;
}

export interface TPS {
    id: number;
    desa_id: string;
    nomor_tps: number;
    dpt_l: number;
    dpt_p: number;
    total_dpt: number;
    latitude: string | null;
    longitude: string | null;
    saksi_utama?: SaksiUtama | null;
    desa?: Wilayah;
}

export interface ParsedTpsRow {
    kecamatan: string;
    desa: string;
    desa_id?: string;
    nomor_tps: number;
    dpt_l: number;
    dpt_p: number;
    latitude?: number;
    longitude?: number;
    status: 'valid' | 'invalid';
    errorMsg?: string;
}

export interface GuardedDeleteTarget {
    type: 'kecamatan' | 'desa' | 'tps';
    id: string | number;
    nama: string;
    subCount?: number;
}
