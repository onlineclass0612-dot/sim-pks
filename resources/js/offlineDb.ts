import Dexie, { Table } from 'dexie';

export interface OfflineDraftC1 {
    id?: number;
    tps_id: number;
    payload: {
        suara_sah: number | string;
        suara_tidak_sah: number | string;
        total_pengguna_hak_pilih: number | string;
        dpt_hadir?: number | string;
        dptb_hadir?: number | string;
        dpk_hadir?: number | string;
        suara_partai: { partai_id: number; jumlah_suara: number }[];
    };
    updated_at: string;
}

export interface OfflineKunjungan {
    id?: number;
    desa_id: string;
    payload: any;
    status_sync: 'pending' | 'synced' | 'failed';
    created_at: string;
}

export class SimPksOfflineDB extends Dexie {
    draftC1!: Table<OfflineDraftC1, number>;
    draftKunjungan!: Table<OfflineKunjungan, number>;

    constructor() {
        super('SimPksOfflineDB');
        this.version(1).stores({
            draftC1: '++id, tps_id, updated_at',
            draftKunjungan: '++id, desa_id, status_sync, created_at',
        });
    }
}

export const db = new SimPksOfflineDB();

/**
 * Simpan / perbarui draft C1 lokal saat offline
 */
export async function saveOfflineDraftC1(tpsId: number, payload: OfflineDraftC1['payload']) {
    const existing = await db.draftC1.where('tps_id').equals(tpsId).first();
    const now = new Date().toISOString();

    if (existing && existing.id) {
        await db.draftC1.update(existing.id, {
            payload,
            updated_at: now,
        });
        return existing.id;
    } else {
        return await db.draftC1.add({
            tps_id: tpsId,
            payload,
            updated_at: now,
        });
    }
}

/**
 * Ambil draft C1 lokal berdasarkan TPS
 */
export async function getOfflineDraftC1(tpsId: number) {
    return await db.draftC1.where('tps_id').equals(tpsId).first();
}

/**
 * Simpan data kunjungan relawan saat offline
 */
export async function saveOfflineKunjungan(desaId: string, payload: any) {
    return await db.draftKunjungan.add({
        desa_id: desaId,
        payload,
        status_sync: 'pending',
        created_at: new Date().toISOString(),
    });
}

/**
 * Ambil semua data kunjungan yang belum tersinkronisasi
 */
export async function getPendingKunjungan() {
    return await db.draftKunjungan.where('status_sync').equals('pending').toArray();
}

/**
 * Tandai kunjungan telah berhasil disinkronkan ke server
 */
export async function markKunjunganSynced(id: number) {
    return await db.draftKunjungan.update(id, { status_sync: 'synced' });
}
