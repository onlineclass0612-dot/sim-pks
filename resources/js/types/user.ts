/**
 * Centralized TypeScript interfaces for User Management (Master Pengguna)
 */

export interface UserItem {
    id: number;
    name: string;
    phone_number: string | null;
    email: string | null;
    role: string;
    role_label: string;
    wilayah_id: string | null;
    kecamatan_id?: string | null;
    desa_id?: string | null;
    tps_id: number | null;
    is_active: boolean;
    kecamatan?: { id: string; nama: string };
    desa?: { id: string; nama: string; parent?: { id: string; nama: string } };
    wilayah?: { id: string; nama: string; parent?: { id: string; nama: string } };
    tps?: { id: number; nomor_tps: number; desa?: { id: string; nama: string; parent?: { id: string; nama: string } } };
}

export interface NewCredentials {
    name: string;
    identifier: string;
    secret: string;
    type: string;
    role_label: string;
}

export interface KecamatanNode {
    id: string;
    nama: string;
    dapil_id: number;
    children?: Array<{
        id: string;
        nama: string;
        tps?: Array<{
            id: number;
            nomor_tps: number;
            saksi?: Array<{ id: number; name: string; tps_id: number }>;
        }>;
    }>;
}

export interface CoverageStats {
    total_tps: number;
    tps_terisi: number;
    coverage_saksi_pct: number;
    total_desa: number;
    desa_terisi_operator: number;
    coverage_operator_pct: number;
    total_relawan: number;
    total_saksi: number;
    kecamatan_coverage?: Array<{
        id: string;
        nama: string;
        total_tps: number;
        tps_terisi: number;
        total_desa: number;
        coverage_pct: number;
    }>;
}

export interface ImportCredentialItem {
    id: number;
    name: string;
    phone_number: string;
    pin: string;
    role: string;
    role_label: string;
    desa: string;
    tps: string;
}

export interface ParsedRow {
    name: string;
    phone_number: string;
    desa_nama?: string;
    desa_id?: string;
    nomor_tps?: number;
    status: 'valid' | 'invalid';
    errorMsg?: string;
}
