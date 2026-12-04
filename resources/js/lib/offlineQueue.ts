import Dexie, { type Table } from 'dexie';

export interface PendingCheckin {
    id?: number;
    tps_id: number;
    metode_checkin: 'gps' | 'gmaps_link' | 'darurat_alasan';
    latitude: string;
    longitude: string;
    gmaps_url: string;
    alasan_darurat: string;
    waktu_checkin_lokal: string;
    created_at: number;
}

export interface PendingC1 {
    id?: number;
    tps_id: number;
    suara_sah: string | number;
    suara_tidak_sah: string | number;
    total_pengguna_hak_pilih: string | number;
    dpt_hadir: string | number;
    dptb_hadir: string | number;
    dpk_hadir: string | number;
    suara_partai: Array<{ partai_id: number; jumlah_suara: number }>;
    foto_c1?: Blob | null;
    foto_c1_name?: string | null;
    action: 'draft' | 'submit';
    created_at: number;
}

class SimPksOfflineDB extends Dexie {
    pendingCheckins!: Table<PendingCheckin, number>;
    pendingC1!: Table<PendingC1, number>;

    constructor() {
        super('SimPksOfflineDB');
        this.version(1).stores({
            pendingCheckins: '++id, tps_id, created_at',
            pendingC1: '++id, tps_id, created_at',
        });
    }
}

export const offlineDb = new SimPksOfflineDB();

export async function saveOfflineCheckin(item: Omit<PendingCheckin, 'id' | 'created_at'>): Promise<PendingCheckin> {
    await offlineDb.pendingCheckins.where('tps_id').equals(item.tps_id).delete();
    const record: PendingCheckin = {
        ...item,
        created_at: Date.now(),
    };
    const id = await offlineDb.pendingCheckins.add(record);
    return { ...record, id };
}

export async function saveOfflineC1(item: Omit<PendingC1, 'id' | 'created_at'>): Promise<PendingC1> {
    await offlineDb.pendingC1.where('tps_id').equals(item.tps_id).delete();
    const record: PendingC1 = {
        ...item,
        created_at: Date.now(),
    };
    const id = await offlineDb.pendingC1.add(record);
    return { ...record, id };
}

export async function getOfflineQueueForTps(tpsId: number): Promise<{
    pendingCheckin: PendingCheckin | null;
    pendingC1: PendingC1 | null;
}> {
    if (!tpsId) {
        return { pendingCheckin: null, pendingC1: null };
    }
    const [pendingCheckin, pendingC1] = await Promise.all([
        offlineDb.pendingCheckins.where('tps_id').equals(tpsId).first(),
        offlineDb.pendingC1.where('tps_id').equals(tpsId).first(),
    ]);
    return {
        pendingCheckin: pendingCheckin ?? null,
        pendingC1: pendingC1 ?? null,
    };
}

export async function deleteOfflineCheckin(tpsId: number): Promise<void> {
    await offlineDb.pendingCheckins.where('tps_id').equals(tpsId).delete();
}

export async function deleteOfflineC1(tpsId: number): Promise<void> {
    await offlineDb.pendingC1.where('tps_id').equals(tpsId).delete();
}
