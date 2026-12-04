import React, { useState, useMemo, useEffect, useCallback } from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import AppButton from '@/Components/AppButton';
import SegmentedTabs from '@/Components/SegmentedTabs';
import { Head, router, useForm } from '@inertiajs/react';
import {
    Vote,
    Camera,
    MapPin,
    CheckCircle2,
    AlertCircle,
    Save,
    Send,
    FileText,
    Calculator,
    AlertTriangle,
    Eye,
    ShieldCheck,
    Navigation,
    Link as LinkIcon,
    WifiOff,
    RefreshCw,
    CloudOff,
} from 'lucide-react';
import {
    PendingCheckin,
    PendingC1,
    saveOfflineCheckin,
    saveOfflineC1,
    getOfflineQueueForTps,
    deleteOfflineCheckin,
    deleteOfflineC1,
} from '@/lib/offlineQueue';

interface Partai {
    id: number;
    nomor_urut: number;
    nama_partai: string;
    singkatan: string;
    warna_hex: string;
    is_pks: boolean;
}

interface Tps {
    id: number;
    nomor_tps: number;
    total_dpt: number;
    desa?: {
        nama: string;
        parent?: {
            nama: string;
        };
    };
}

interface Checkin {
    id: number;
    metode_checkin: string;
    latitude: number | null;
    longitude: number | null;
    waktu_checkin: string;
}

interface HasilTps {
    id: number;
    suara_sah: number;
    suara_tidak_sah: number;
    total_pengguna_hak_pilih: number;
    dpt_hadir: number;
    dptb_hadir: number;
    dpk_hadir: number;
    foto_c1_url: string | null;
    status: 'draft' | 'dikirim' | 'terverifikasi' | 'ditolak';
    catatan_verifikasi: string | null;
}

interface Props {
    hasTps: boolean;
    tps?: Tps;
    partaiList?: Partai[];
    checkin?: Checkin | null;
    hasilTps?: HasilTps | null;
    suaraPartaiMap?: Record<number, number>;
    message?: string;
}

export default function InputC1({
    hasTps,
    tps,
    partaiList = [],
    checkin,
    hasilTps,
    suaraPartaiMap = {},
    message,
}: Props) {
    // State Check-in Saksi & Antrean Offline (Dexie IndexedDB)
    const [checkinMethod, setCheckinMethod] = useState<'gps' | 'gmaps_link' | 'darurat_alasan'>('gps');
    const [gpsLoading, setGpsLoading] = useState(false);
    const [gpsError, setGpsError] = useState<string | null>(null);
    const [previewImage, setPreviewImage] = useState<string | null>(hasilTps?.foto_c1_url || null);
    const [showMathWarningModal, setShowMathWarningModal] = useState<boolean>(false);

    const [isOnline, setIsOnline] = useState<boolean>(() =>
        typeof navigator !== 'undefined' ? navigator.onLine : true
    );
    const [pendingCheckin, setPendingCheckin] = useState<PendingCheckin | null>(null);
    const [pendingC1, setPendingC1] = useState<PendingC1 | null>(null);
    const [isSyncing, setIsSyncing] = useState<boolean>(false);
    const [checkinBusy, setCheckinBusy] = useState<boolean>(false);
    const [c1Busy, setC1Busy] = useState<boolean>(false);
    const [offlineNotice, setOfflineNotice] = useState<{ type: 'info' | 'success' | 'error'; text: string } | null>(null);

    const checkinForm = useForm({
        tps_id: tps?.id || 0,
        metode_checkin: 'gps' as 'gps' | 'gmaps_link' | 'darurat_alasan',
        latitude: '',
        longitude: '',
        gmaps_url: '',
        alasan_darurat: '',
    });

    // Form Utama Input C1
    const { data, setData, processing, errors, setError, clearErrors } = useForm({
        tps_id: tps?.id || 0,
        suara_sah: hasilTps?.suara_sah ?? '',
        suara_tidak_sah: hasilTps?.suara_tidak_sah ?? '',
        total_pengguna_hak_pilih: hasilTps?.total_pengguna_hak_pilih ?? '',
        dpt_hadir: hasilTps?.dpt_hadir ?? '',
        dptb_hadir: hasilTps?.dptb_hadir ?? '',
        dpk_hadir: hasilTps?.dpk_hadir ?? '',
        suara_partai: partaiList.map((p) => ({
            partai_id: p.id,
            jumlah_suara: suaraPartaiMap[p.id] ?? 0,
        })),
        foto_c1: null as File | null,
        action: 'submit' as 'draft' | 'submit',
    });

    // Helper bangun FormData untuk kirim / sinkronisasi C1 beserta foto
    const buildC1FormData = (payload: {
        tps_id: number;
        suara_sah: string | number;
        suara_tidak_sah: string | number;
        total_pengguna_hak_pilih: string | number;
        dpt_hadir: string | number;
        dptb_hadir: string | number;
        dpk_hadir: string | number;
        suara_partai: Array<{ partai_id: number; jumlah_suara: number }>;
        foto_c1?: Blob | File | null;
        foto_c1_name?: string | null;
        action: 'draft' | 'submit';
    }): FormData => {
        const fd = new FormData();
        fd.append('tps_id', String(payload.tps_id));
        fd.append('suara_sah', String(payload.suara_sah === '' ? 0 : payload.suara_sah));
        fd.append('suara_tidak_sah', String(payload.suara_tidak_sah === '' ? 0 : payload.suara_tidak_sah));
        fd.append(
            'total_pengguna_hak_pilih',
            String(payload.total_pengguna_hak_pilih === '' ? 0 : payload.total_pengguna_hak_pilih)
        );
        fd.append('dpt_hadir', String(payload.dpt_hadir === '' ? 0 : payload.dpt_hadir));
        fd.append('dptb_hadir', String(payload.dptb_hadir === '' ? 0 : payload.dptb_hadir));
        fd.append('dpk_hadir', String(payload.dpk_hadir === '' ? 0 : payload.dpk_hadir));
        fd.append('action', payload.action);
        payload.suara_partai.forEach((sp, idx) => {
            fd.append(`suara_partai[${idx}][partai_id]`, String(sp.partai_id));
            fd.append(`suara_partai[${idx}][jumlah_suara]`, String(sp.jumlah_suara));
        });
        if (payload.foto_c1) {
            fd.append('foto_c1', payload.foto_c1, payload.foto_c1_name || 'foto_c1.jpg');
        }
        return fd;
    };

    // Sinkronkan seluruh antrean offline (Check-in & C1) ke server saat sinyal kembali
    const syncOfflineQueue = useCallback(
        async (silent = false) => {
            if (!tps?.id || !navigator.onLine || isSyncing) return;

            const queue = await getOfflineQueueForTps(tps.id);
            if (!queue.pendingCheckin && !queue.pendingC1) return;

            setIsSyncing(true);
            let syncedCount = 0;
            const failedMsgs: string[] = [];

            try {
                if (queue.pendingCheckin) {
                    try {
                        await window.axios.post(
                            route('qc.checkin'),
                            {
                                tps_id: queue.pendingCheckin.tps_id,
                                metode_checkin: queue.pendingCheckin.metode_checkin,
                                latitude: queue.pendingCheckin.latitude || null,
                                longitude: queue.pendingCheckin.longitude || null,
                                gmaps_url: queue.pendingCheckin.gmaps_url || null,
                                alasan_darurat: queue.pendingCheckin.alasan_darurat || null,
                                waktu_checkin_lokal: queue.pendingCheckin.waktu_checkin_lokal,
                            },
                            { headers: { Accept: 'application/json' } }
                        );
                        await deleteOfflineCheckin(tps.id);
                        setPendingCheckin(null);
                        syncedCount++;
                    } catch (err: any) {
                        if (err?.response?.status === 422) {
                            const firstErr = Object.values(err.response.data?.errors || {}).flat()[0];
                            failedMsgs.push(`Check-in: ${String(firstErr || 'Data tidak valid')}`);
                        } else {
                            failedMsgs.push('Check-in gagal disinkronkan (sinyal tidak stabil).');
                        }
                    }
                }

                if (queue.pendingC1) {
                    try {
                        const fd = buildC1FormData(queue.pendingC1);
                        await window.axios.post(route('qc.store'), fd, {
                            headers: { Accept: 'application/json' },
                        });
                        await deleteOfflineC1(tps.id);
                        setPendingC1(null);
                        syncedCount++;
                    } catch (err: any) {
                        if (err?.response?.status === 422) {
                            const firstErr = Object.values(err.response.data?.errors || {}).flat()[0];
                            failedMsgs.push(`Form C1: ${String(firstErr || 'Data tidak valid')}`);
                        } else {
                            failedMsgs.push('Form C1 gagal disinkronkan (sinyal tidak stabil).');
                        }
                    }
                }

                if (syncedCount > 0) {
                    setOfflineNotice({
                        type: 'success',
                        text: `${syncedCount} data offline berhasil disinkronkan otomatis ke server!`,
                    });
                    router.reload({ only: ['checkin', 'hasilTps', 'suaraPartaiMap'] });
                } else if (failedMsgs.length > 0 && !silent) {
                    setOfflineNotice({
                        type: 'error',
                        text: failedMsgs.join(' • '),
                    });
                }
            } finally {
                setIsSyncing(false);
            }
        },
        [tps?.id, isSyncing]
    );

    // Muat antrean offline dari IndexedDB & pantau perubahan status sinyal online/offline
    useEffect(() => {
        if (!tps?.id) return;
        let active = true;

        getOfflineQueueForTps(tps.id)
            .then((q) => {
                if (!active) return;
                setPendingCheckin(q.pendingCheckin);
                setPendingC1(q.pendingC1);
                if (navigator.onLine && (q.pendingCheckin || q.pendingC1)) {
                    syncOfflineQueue(true);
                }
            })
            .catch(() => {});

        const handleOnline = () => {
            setIsOnline(true);
            syncOfflineQueue(false);
        };
        const handleOffline = () => {
            setIsOnline(false);
        };

        window.addEventListener('online', handleOnline);
        window.addEventListener('offline', handleOffline);
        return () => {
            active = false;
            window.removeEventListener('online', handleOnline);
            window.removeEventListener('offline', handleOffline);
        };
    }, [tps?.id, syncOfflineQueue]);

    // Kalkulasi Real-time Matematika C1
    const numSah = Number(data.suara_sah) || 0;
    const numTidakSah = Number(data.suara_tidak_sah) || 0;
    const numTotalPengguna = Number(data.total_pengguna_hak_pilih) || 0;
    const sumPartai = useMemo(() => {
        return data.suara_partai.reduce((acc, curr) => acc + (Number(curr.jumlah_suara) || 0), 0);
    }, [data.suara_partai]);

    const hitungSahTidakSah = numSah + numTidakSah;
    const isMathPenggunaCocok = numTotalPengguna > 0 && hitungSahTidakSah === numTotalPengguna;
    const isPartaiCocok = numSah > 0 && sumPartai === numSah;
    const isDptValid = tps && tps.total_dpt ? numTotalPengguna <= tps.total_dpt : true;
    const allMathValid = isMathPenggunaCocok && isPartaiCocok && isDptValid;

    // Handler Ambil Lokasi GPS (tetap bekerja via satelit GPS HP meski tanpa sinyal seluler)
    const handleAmbilGps = () => {
        setGpsError(null);
        if (!navigator.geolocation) {
            setGpsError('Browser Anda tidak mendukung deteksi lokasi GPS.');
            return;
        }

        setGpsLoading(true);
        navigator.geolocation.getCurrentPosition(
            (pos) => {
                setGpsLoading(false);
                setGpsError(null);
                checkinForm.setData((prev) => ({
                    ...prev,
                    latitude: pos.coords.latitude.toFixed(7),
                    longitude: pos.coords.longitude.toFixed(7),
                }));
            },
            (err) => {
                setGpsLoading(false);
                setGpsError(`Gagal mendeteksi lokasi GPS: ${err.message}. Silakan gunakan metode Link Google Maps atau Alasan Darurat.`);
            },
            { enableHighAccuracy: true, timeout: 10000 }
        );
    };

    const submitCheckin = async (e: React.FormEvent) => {
        e.preventDefault();
        checkinForm.clearErrors();
        setOfflineNotice(null);

        // Validasi ringan di sisi klien sebelum simpan offline / kirim ke server
        if (checkinMethod === 'gps' && (!checkinForm.data.latitude || !checkinForm.data.longitude)) {
            checkinForm.setError('latitude', 'Tekan "Kunci Titik GPS" terlebih dahulu sebelum menyimpan check-in.');
            return;
        }
        if (checkinMethod === 'gmaps_link' && !checkinForm.data.gmaps_url.trim()) {
            checkinForm.setError('gmaps_url', 'Tautan Google Maps wajib diisi.');
            return;
        }
        if (checkinMethod === 'darurat_alasan' && checkinForm.data.alasan_darurat.trim().length < 10) {
            checkinForm.setError('alasan_darurat', 'Alasan darurat wajib diisi minimal 10 karakter.');
            return;
        }

        const localTimestamp = new Date().toISOString();
        const payload = {
            tps_id: checkinForm.data.tps_id,
            metode_checkin: checkinMethod,
            latitude: checkinForm.data.latitude,
            longitude: checkinForm.data.longitude,
            gmaps_url: checkinForm.data.gmaps_url,
            alasan_darurat: checkinForm.data.alasan_darurat,
            waktu_checkin_lokal: localTimestamp,
        };

        const queueLocally = async () => {
            const saved = await saveOfflineCheckin(payload);
            setPendingCheckin(saved);
            setOfflineNotice({
                type: 'info',
                text: 'Check-in tersimpan aman di memori HP (Offline) beserta waktu asli. Akan otomatis terkirim saat sinyal kembali.',
            });
        };

        if (!navigator.onLine) {
            await queueLocally();
            return;
        }

        setCheckinBusy(true);
        try {
            await window.axios.post(
                route('qc.checkin'),
                {
                    ...payload,
                    latitude: payload.latitude || null,
                    longitude: payload.longitude || null,
                    gmaps_url: payload.gmaps_url || null,
                    alasan_darurat: payload.alasan_darurat || null,
                },
                { headers: { Accept: 'application/json' } }
            );
            if (tps?.id) await deleteOfflineCheckin(tps.id);
            setPendingCheckin(null);
            setOfflineNotice({
                type: 'success',
                text: 'Check-in kehadiran Saksi berhasil dicatat di server.',
            });
            router.reload({ only: ['checkin'] });
        } catch (err: any) {
            if (err?.response?.status === 422 && err.response.data?.errors) {
                const errs = err.response.data.errors as Record<string, string[]>;
                Object.entries(errs).forEach(([field, msgs]) => {
                    checkinForm.setError(field as any, msgs[0]);
                });
            } else if (!err?.response) {
                // Koneksi terputus di tengah jalan -> otomatis simpan ke antrean offline
                await queueLocally();
            } else {
                setOfflineNotice({
                    type: 'error',
                    text: err.response.data?.message || 'Gagal mencatat check-in. Silakan coba lagi.',
                });
            }
        } finally {
            setCheckinBusy(false);
        }
    };

    const handleSuaraPartaiChange = (partaiId: number, val: string) => {
        const parsed = parseInt(val) || 0;
        setData(
            'suara_partai',
            data.suara_partai.map((item) =>
                item.partai_id === partaiId ? { ...item, jumlah_suara: Math.max(0, parsed) } : item
            )
        );
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const file = e.target.files[0];
            setData('foto_c1', file);
            setPreviewImage(URL.createObjectURL(file));
        }
    };

    const executeSubmitC1 = async (mode: 'draft' | 'submit') => {
        setData('action', mode);
        clearErrors();
        setOfflineNotice(null);

        const c1Payload = {
            tps_id: data.tps_id,
            suara_sah: data.suara_sah,
            suara_tidak_sah: data.suara_tidak_sah,
            total_pengguna_hak_pilih: data.total_pengguna_hak_pilih,
            dpt_hadir: data.dpt_hadir,
            dptb_hadir: data.dptb_hadir,
            dpk_hadir: data.dpk_hadir,
            suara_partai: data.suara_partai,
            foto_c1: data.foto_c1,
            foto_c1_name: data.foto_c1?.name ?? null,
            action: mode,
        };

        const queueC1Locally = async () => {
            const saved = await saveOfflineC1(c1Payload);
            setPendingC1(saved);
            setShowMathWarningModal(false);
            setOfflineNotice({
                type: 'info',
                text: `${mode === 'submit' ? 'Formulir C1' : 'Draf C1'} (beserta foto jika ada) tersimpan aman di memori HP. Akan otomatis terkirim saat sinyal kembali.`,
            });
        };

        if (!navigator.onLine) {
            await queueC1Locally();
            return;
        }

        setC1Busy(true);
        try {
            const fd = buildC1FormData(c1Payload);
            const res = await window.axios.post(route('qc.store'), fd, {
                headers: { Accept: 'application/json' },
            });
            if (tps?.id) await deleteOfflineC1(tps.id);
            setPendingC1(null);
            setShowMathWarningModal(false);
            setOfflineNotice({
                type: 'success',
                text: res.data?.message || 'Data formulir C1 Plano berhasil disimpan di server.',
            });
            router.reload({ only: ['hasilTps', 'suaraPartaiMap'] });
        } catch (err: any) {
            setShowMathWarningModal(false);
            if (err?.response?.status === 422 && err.response.data?.errors) {
                const errs = err.response.data.errors as Record<string, string[]>;
                Object.entries(errs).forEach(([field, msgs]) => {
                    setError(field as any, msgs[0]);
                });
                const firstErr = Object.values(errs).flat()[0];
                setOfflineNotice({
                    type: 'error',
                    text: String(firstErr || 'Periksa kembali isian formulir C1 Anda.'),
                });
            } else if (!err?.response) {
                // Koneksi drop saat upload -> simpan lokal di IndexedDB agar data tidak hilang!
                await queueC1Locally();
            } else {
                setOfflineNotice({
                    type: 'error',
                    text: err.response.data?.message || 'Gagal mengirim formulir C1. Silakan coba lagi.',
                });
            }
        } finally {
            setC1Busy(false);
        }
    };

    const handleSubmitC1 = (mode: 'draft' | 'submit') => {
        if (mode === 'submit' && !allMathValid) {
            setShowMathWarningModal(true);
            return;
        }
        executeSubmitC1(mode);
    };

    const isSubmittingC1 = processing || c1Busy;

    if (!hasTps) {
        return (
            <AuthenticatedLayout
                header={
                    <h2 className="text-xl font-bold leading-tight text-neutral-800 dark:text-neutral-100 flex items-center gap-2">
                        <Vote className="w-5 h-5 text-orange-600" />
                        Input Hasil C1 Plano TPS
                    </h2>
                }
            >
                <Head title="Input C1 TPS" />
                <div className="py-12 px-4 max-w-xl mx-auto text-center">
                    <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-3xl p-8 shadow-sm">
                        <div className="w-16 h-16 bg-amber-100 dark:bg-amber-950/40 text-amber-600 rounded-2xl mx-auto flex items-center justify-center mb-4">
                            <AlertTriangle className="w-8 h-8" />
                        </div>
                        <h3 className="text-lg font-bold text-neutral-900 dark:text-white mb-2">TPS Belum Ditugaskan</h3>
                        <p className="text-sm text-neutral-500 dark:text-neutral-400 mb-6">
                            {message || 'Akun Anda belum memiliki penugasan TPS di Kabupaten Bondowoso. Silakan hubungi Koordinator Saksi atau Admin Kabupaten.'}
                        </p>
                    </div>
                </div>
            </AuthenticatedLayout>
        );
    }

    return (
        <AuthenticatedLayout
            header={
                <h2 className="text-xl font-bold leading-tight text-neutral-800 dark:text-neutral-100 flex items-center gap-2">
                    <Vote className="w-5 h-5 text-orange-600" />
                    Input Hasil C1 Plano TPS {tps?.nomor_tps}
                </h2>
            }
        >
            <Head title={`Input C1 TPS ${tps?.nomor_tps} - SIM PKS`} />

            <div className="py-5 px-3 sm:px-4 max-w-4xl mx-auto space-y-5 pb-8">
                {/* Informasi Wilayah & Status TPS */}
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 p-4 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl shadow-xs">
                    <div>
                        <p className="text-xs text-neutral-500 dark:text-neutral-400">
                            Desa {tps?.desa?.nama}, Kec. {tps?.desa?.parent?.nama} &bull; Total DPT: <span className="font-semibold text-neutral-900 dark:text-white">{tps?.total_dpt} Pemilih</span>
                        </p>
                    </div>

                    {hasilTps && (
                        <div className="flex items-center gap-2">
                            <span className="text-xs text-neutral-500">Status Form:</span>
                            <span
                                className={`text-xs font-bold px-2.5 py-1 rounded-full uppercase tracking-wider ${
                                    hasilTps.status === 'terverifikasi'
                                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400 border border-emerald-300'
                                        : hasilTps.status === 'dikirim'
                                        ? 'bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:text-blue-400 border border-blue-300'
                                        : hasilTps.status === 'ditolak'
                                        ? 'bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-400 border border-red-300'
                                        : 'bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400 border border-amber-300'
                                }`}
                            >
                                {hasilTps.status}
                            </span>
                        </div>
                    )}
                </div>
                {/* BANNER STATUS OFFLINE & ANTREAN SINKRONISASI */}
                {(!isOnline || pendingCheckin || pendingC1) && (
                    <div
                        className={`p-3.5 sm:p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                            !isOnline
                                ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-300 dark:border-amber-800/60 text-amber-900 dark:text-amber-200'
                                : 'bg-blue-50 dark:bg-blue-950/30 border-blue-300 dark:border-blue-800/60 text-blue-900 dark:text-blue-200'
                        }`}
                    >
                        <div className="flex items-start gap-2.5 text-xs">
                            {!isOnline ? (
                                <WifiOff className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                            ) : (
                                <CloudOff className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
                            )}
                            <div className="space-y-0.5">
                                <p className="font-bold">
                                    {!isOnline
                                        ? 'Mode Offline (Tanpa Sinyal Internet)'
                                        : 'Ada Data Offline Menunggu Sinkronisasi ke Server'}
                                </p>
                                <p className="text-[11px] opacity-90 leading-relaxed">
                                    {!isOnline
                                        ? 'GPS satelit tetap bisa digunakan. Check-in, angka C1, dan foto akan disimpan aman di HP lalu otomatis terkirim begitu sinyal kembali.'
                                        : [
                                              pendingCheckin
                                                  ? `Check-in (${new Date(pendingCheckin.waktu_checkin_lokal).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})`
                                                  : null,
                                              pendingC1
                                                  ? `Form C1 (${pendingC1.action === 'submit' ? 'Kirim' : 'Draf'})`
                                                  : null,
                                          ]
                                              .filter(Boolean)
                                              .join(' & ') + ' siap dikirim ke server.'}
                                </p>
                            </div>
                        </div>

                        {(pendingCheckin || pendingC1) && (
                            <button
                                type="button"
                                onClick={() => syncOfflineQueue(false)}
                                disabled={!isOnline || isSyncing}
                                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-bold shrink-0 cursor-pointer transition"
                            >
                                <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                                <span>{isSyncing ? 'Menyinkronkan...' : 'Sinkronkan Sekarang'}</span>
                            </button>
                        )}
                    </div>
                )}

                {offlineNotice && (
                    <div
                        className={`p-3.5 rounded-2xl border text-xs flex items-center justify-between gap-2 ${
                            offlineNotice.type === 'success'
                                ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/60 text-emerald-800 dark:text-emerald-300'
                                : offlineNotice.type === 'error'
                                ? 'bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-800/60 text-red-800 dark:text-red-300'
                                : 'bg-blue-50 dark:bg-blue-950/30 border-blue-200 dark:border-blue-800/60 text-blue-800 dark:text-blue-300'
                        }`}
                    >
                        <span className="font-medium">{offlineNotice.text}</span>
                        <button
                            type="button"
                            onClick={() => setOfflineNotice(null)}
                            className="text-[11px] font-bold opacity-70 hover:opacity-100 shrink-0 cursor-pointer"
                        >
                            Tutup
                        </button>
                    </div>
                )}

                {/* Status Ditolak / Catatan Verifikasi */}
                {hasilTps?.status === 'ditolak' && (
                    <div className="p-4 rounded-2xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/40 text-red-800 dark:text-red-300 flex items-start gap-3">
                        <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5 text-red-600" />
                        <div>
                            <h4 className="font-bold text-sm">Formulir C1 Plano Perlu Perbaikan (Ditolak Verifikator)</h4>
                            <p className="text-xs mt-1">{hasilTps.catatan_verifikasi || 'Periksa kembali kesesuaian angka atau kejelasan foto C1 plano Anda.'}</p>
                        </div>
                    </div>
                )}

                {/* MODUL 1: CHECK-IN SAKSI DI TPS */}
                <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-4 sm:p-6 shadow-xs">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
                        <div className="flex items-center gap-3 text-orange-600 dark:text-orange-500">
                            <MapPin className="w-6 h-6 flex-shrink-0" />
                            <div>
                                <h3 className="font-bold text-base text-neutral-900 dark:text-white">Check-in Kehadiran Saksi</h3>
                                <p className="text-xs text-neutral-500">Bukti otentik saksi di TPS {tps?.nomor_tps}</p>
                            </div>
                        </div>

                        {checkin ? (
                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300 border border-emerald-300 self-start sm:self-auto">
                                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                                Terverifikasi Lokasi ({new Date(checkin.waktu_checkin).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})
                            </span>
                        ) : pendingCheckin ? (
                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full bg-blue-100 text-blue-800 dark:bg-blue-950/40 dark:text-blue-300 border border-blue-300 self-start sm:self-auto">
                                <CloudOff className="w-3.5 h-3.5 text-blue-600" />
                                Tersimpan di HP ({new Date(pendingCheckin.waktu_checkin_lokal).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})
                            </span>
                        ) : (
                            <span className="inline-flex items-center text-xs font-semibold px-3 py-1.5 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300 border border-amber-300 self-start sm:self-auto">
                                Belum Check-in
                            </span>
                        )}
                    </div>

                    {!checkin && (
                        <form onSubmit={submitCheckin} className="space-y-4 pt-3 border-t border-neutral-100 dark:border-neutral-800">
                            {/* Segmented Control untuk Metode Check-in */}
                            <SegmentedTabs
                                fullWidth
                                size="md"
                                value={checkinMethod}
                                onChange={(method) => {
                                    setCheckinMethod(method);
                                    checkinForm.setData('metode_checkin', method);
                                }}
                                items={[
                                    {
                                        value: 'gps',
                                        label: 'GPS',
                                        icon: <Navigation className="w-3.5 h-3.5" />,
                                        activeTone: 'card',
                                    },
                                    {
                                        value: 'gmaps_link',
                                        label: 'Maps Link',
                                        icon: <LinkIcon className="w-3.5 h-3.5" />,
                                        activeTone: 'card',
                                    },
                                    {
                                        value: 'darurat_alasan',
                                        label: 'Darurat',
                                        icon: <AlertTriangle className="w-3.5 h-3.5" />,
                                        activeTone: 'card',
                                    },
                                ]}
                            />

                            {checkinMethod === 'gps' && (
                                <div className="space-y-3">
                                    {checkinForm.data.latitude && (
                                        <div className="p-2.5 rounded-xl bg-neutral-50 dark:bg-neutral-800/60 border border-neutral-200 dark:border-neutral-700/60 text-xs text-neutral-700 dark:text-neutral-300 font-mono">
                                            Koordinat Terkunci: {checkinForm.data.latitude}, {checkinForm.data.longitude}
                                        </div>
                                    )}
                                    {checkinForm.errors.latitude && (
                                        <p className="text-xs text-red-500">{checkinForm.errors.latitude}</p>
                                    )}
                                    {gpsError && (
                                        <p className="text-xs text-rose-500 font-medium">{gpsError}</p>
                                    )}
                                </div>
                            )}

                            {checkinMethod === 'gmaps_link' && (
                                <div className="space-y-2">
                                    <input
                                        type="url"
                                        value={checkinForm.data.gmaps_url}
                                        onChange={(e) => checkinForm.setData('gmaps_url', e.target.value)}
                                        placeholder="Tempel tautan Google Maps (https://maps.app.goo.gl/...)"
                                        className="w-full min-h-[44px] px-4 py-2.5 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-sm focus:ring-2 focus:ring-orange-500"
                                    />
                                    {checkinForm.errors.gmaps_url && (
                                        <p className="text-xs text-red-500">{checkinForm.errors.gmaps_url}</p>
                                    )}
                                </div>
                            )}

                            {checkinMethod === 'darurat_alasan' && (
                                <div className="space-y-2">
                                    <textarea
                                        value={checkinForm.data.alasan_darurat}
                                        onChange={(e) => checkinForm.setData('alasan_darurat', e.target.value)}
                                        rows={2}
                                        placeholder="Tuliskan kendala teknis (misal: Sinyal blankspot di pegunungan, check-in dilakukan saat di balai desa)"
                                        className="w-full px-4 py-2.5 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-sm focus:ring-2 focus:ring-orange-500"
                                    />
                                    {checkinForm.errors.alasan_darurat && (
                                        <p className="text-xs text-red-500">{checkinForm.errors.alasan_darurat}</p>
                                    )}
                                </div>
                            )}

                            {/* Baris Tombol Sejajar: Kunci GPS di Ujung Kiri & Simpan Check-in di Ujung Kanan */}
                            <div
                                className={`flex items-center gap-2.5 pt-1 ${
                                    checkinMethod === 'gps' ? 'justify-between' : 'justify-end'
                                }`}
                            >
                                {checkinMethod === 'gps' && (
                                    <AppButton
                                        variant="primary"
                                        size="md"
                                        onClick={handleAmbilGps}
                                        disabled={gpsLoading}
                                        icon={<Navigation className={`w-4 h-4 shrink-0 ${gpsLoading ? 'animate-spin' : ''}`} />}
                                    >
                                        <span>{gpsLoading ? 'Mendeteksi GPS...' : 'Kunci Titik GPS'}</span>
                                    </AppButton>
                                )}

                                <AppButton
                                    type="submit"
                                    variant="dark"
                                    size="md"
                                    loading={checkinForm.processing || checkinBusy}
                                    loadingText="Menyimpan..."
                                >
                                    <span>{!isOnline ? 'Simpan Check-in (Offline)' : 'Simpan Check-in'}</span>
                                </AppButton>
                            </div>
                        </form>
                    )}
                </div>

                {/* MODUL 2: REKAPITULASI SUARA (PENGGUNA HAK PILIH & MATEMATIKA C1) */}
                <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-4 sm:p-6 shadow-xs space-y-5">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-neutral-100 dark:border-neutral-800 pb-4">
                        <div className="flex items-center gap-3 text-orange-600 dark:text-orange-500">
                            <Calculator className="w-6 h-6 flex-shrink-0" />
                            <div>
                                <h3 className="font-bold text-base text-neutral-900 dark:text-white">Rekapitulasi Suara & Validasi KPU</h3>
                                <p className="text-xs text-neutral-500">Pencocokan otomatis rumus Plano KPU RI</p>
                            </div>
                        </div>

                        {/* Indikator Validasi Live */}
                        <div className="flex items-center gap-2 self-start sm:self-auto">
                            {allMathValid ? (
                                <span className="flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300 border border-emerald-300">
                                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                                    Matematika Konsisten
                                </span>
                            ) : (
                                <span className="flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300 border border-amber-300">
                                    <AlertTriangle className="w-4 h-4 text-amber-600" />
                                    Periksa Selisih Angka
                                </span>
                            )}
                        </div>
                    </div>

                    {/* Form Input Angka Plano dengan font-size 16px (text-base) mencegah auto-zoom di HP */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                        <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                                Total Suara Sah <span className="text-red-500">*</span>
                            </label>
                            <input
                                type="number"
                                inputMode="numeric"
                                min="0"
                                value={data.suara_sah}
                                onChange={(e) => setData('suara_sah', e.target.value)}
                                placeholder="0"
                                className="w-full min-h-[44px] px-4 py-2.5 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-base font-mono font-bold focus:ring-2 focus:ring-orange-500"
                            />
                            {errors.suara_sah && <p className="text-xs text-red-500">{errors.suara_sah}</p>}
                        </div>

                        <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                                Suara Tidak Sah <span className="text-red-500">*</span>
                            </label>
                            <input
                                type="number"
                                inputMode="numeric"
                                min="0"
                                value={data.suara_tidak_sah}
                                onChange={(e) => setData('suara_tidak_sah', e.target.value)}
                                placeholder="0"
                                className="w-full min-h-[44px] px-4 py-2.5 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-base font-mono font-bold focus:ring-2 focus:ring-orange-500"
                            />
                            {errors.suara_tidak_sah && <p className="text-xs text-red-500">{errors.suara_tidak_sah}</p>}
                        </div>

                        <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                                Total Pengguna Hak Pilih <span className="text-red-500">*</span>
                            </label>
                            <input
                                type="number"
                                inputMode="numeric"
                                min="0"
                                value={data.total_pengguna_hak_pilih}
                                onChange={(e) => setData('total_pengguna_hak_pilih', e.target.value)}
                                placeholder="0"
                                className="w-full min-h-[44px] px-4 py-2.5 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-base font-mono font-bold focus:ring-2 focus:ring-orange-500"
                            />
                            {errors.total_pengguna_hak_pilih && (
                                <p className="text-xs text-red-500">{errors.total_pengguna_hak_pilih}</p>
                            )}
                        </div>
                    </div>

                    {/* Status Validasi Matematika Card */}
                    <div className="p-3.5 sm:p-4 rounded-xl bg-neutral-50 dark:bg-neutral-800/60 border border-neutral-200 dark:border-neutral-700/60 text-xs space-y-2">
                        <div className="flex items-center justify-between">
                            <span className="text-neutral-500 dark:text-neutral-400">Rumus: Sah + Tdk Sah</span>
                            <span className="font-mono font-bold text-neutral-900 dark:text-white">
                                {numSah} + {numTidakSah} = {hitungSahTidakSah}
                            </span>
                        </div>
                        <div className="flex items-center justify-between">
                            <span className="text-neutral-500 dark:text-neutral-400">Kesesuaian Pengguna</span>
                            <span
                                className={`font-semibold ${
                                    isMathPenggunaCocok ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'
                                }`}
                            >
                                {isMathPenggunaCocok
                                    ? 'Sesuai (= Pengguna)'
                                    : `Selisih ${Math.abs(hitungSahTidakSah - numTotalPengguna)} suara`}
                            </span>
                        </div>
                        <div className="flex items-center justify-between">
                            <span className="text-neutral-500 dark:text-neutral-400">Batas DPT TPS ({tps?.total_dpt})</span>
                            <span
                                className={`font-semibold ${
                                    isDptValid ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'
                                }`}
                            >
                                {isDptValid ? 'Valid (<= DPT)' : 'Tidak Valid (Melampaui DPT)'}
                            </span>
                        </div>
                    </div>

                    {/* Rincian Tambahan DPT/DPTb/DPK Hadir (Opsional) */}
                    <div className="pt-2">
                        <h4 className="text-xs font-bold text-neutral-500 uppercase tracking-wider mb-2.5">
                            Rincian Pengguna Hak Pilih (Opsional)
                        </h4>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                            <input
                                type="number"
                                inputMode="numeric"
                                min="0"
                                value={data.dpt_hadir}
                                onChange={(e) => setData('dpt_hadir', e.target.value)}
                                placeholder="DPT Hadir"
                                className="min-h-[42px] px-3.5 py-2 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-sm"
                            />
                            <input
                                type="number"
                                inputMode="numeric"
                                min="0"
                                value={data.dptb_hadir}
                                onChange={(e) => setData('dptb_hadir', e.target.value)}
                                placeholder="DPTb Hadir (Pindahan)"
                                className="min-h-[42px] px-3.5 py-2 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-sm"
                            />
                            <input
                                type="number"
                                inputMode="numeric"
                                min="0"
                                value={data.dpk_hadir}
                                onChange={(e) => setData('dpk_hadir', e.target.value)}
                                placeholder="DPK Hadir (KTP-el)"
                                className="min-h-[42px] px-3.5 py-2 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-sm"
                            />
                        </div>
                    </div>
                </div>

                {/* MODUL 3: PEROLEHAN SUARA PER PARTAI */}
                <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-4 sm:p-6 shadow-xs space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-neutral-100 dark:border-neutral-800 pb-3">
                        <div>
                            <h3 className="font-bold text-base text-neutral-900 dark:text-white">Perolehan Suara Seluruh Partai</h3>
                            <p className="text-xs text-neutral-500">Jumlah total suara partai wajib persis sama dengan Total Suara Sah</p>
                        </div>

                        <div className="flex items-center justify-between sm:justify-end gap-2 pt-1 sm:pt-0">
                            <span className="text-xs text-neutral-500">Akumulasi:</span>
                            <span className="text-sm font-bold font-mono text-neutral-900 dark:text-white">
                                {sumPartai} / {numSah}
                            </span>
                            <span
                                className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                                    isPartaiCocok
                                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
                                        : 'bg-red-100 text-red-800 dark:bg-red-950/40 dark:text-red-300'
                                }`}
                            >
                                {isPartaiCocok ? 'Cocok' : `Selisih ${Math.abs(sumPartai - numSah)}`}
                            </span>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                        {partaiList.map((partai) => {
                            const entry = data.suara_partai.find((sp) => sp.partai_id === partai.id);
                            const val = entry ? entry.jumlah_suara : 0;

                            return (
                                <div
                                    key={partai.id}
                                    className={`p-3 rounded-xl border transition flex items-center justify-between gap-2.5 ${
                                        partai.is_pks
                                            ? 'bg-orange-50/70 dark:bg-orange-950/30 border-orange-400 dark:border-orange-800 ring-1 ring-orange-400/30'
                                            : 'bg-white dark:bg-neutral-800/40 border-neutral-200 dark:border-neutral-700/80 hover:border-neutral-300'
                                    }`}
                                >
                                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                        <div
                                            className="w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold text-white shadow-xs flex-shrink-0"
                                            style={{ backgroundColor: partai.warna_hex || '#4b5563' }}
                                        >
                                            {partai.nomor_urut}
                                        </div>
                                        <div className="truncate">
                                            <p className="text-xs font-bold text-neutral-900 dark:text-white truncate">
                                                {partai.singkatan || partai.nama_partai}
                                            </p>
                                            {partai.is_pks ? (
                                                <span className="text-[10px] text-orange-600 dark:text-orange-400 font-bold uppercase tracking-wider block">
                                                    PKS &bull; Utama
                                                </span>
                                            ) : (
                                                <span className="text-[10px] text-neutral-400 truncate block">
                                                    {partai.nama_partai}
                                                </span>
                                            )}
                                        </div>
                                    </div>

                                    <div className="flex-shrink-0">
                                        <input
                                            type="number"
                                            inputMode="numeric"
                                            min="0"
                                            value={val === 0 ? '' : val}
                                            onChange={(e) => handleSuaraPartaiChange(partai.id, e.target.value)}
                                            placeholder="0"
                                            className="w-20 sm:w-24 min-h-[44px] px-2.5 py-2 rounded-xl border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-800 text-base font-mono font-bold text-right focus:ring-2 focus:ring-orange-500"
                                        />
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* MODUL 4: FOTO FORMULIR C1 PLANO */}
                <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-4 sm:p-6 shadow-xs space-y-4">
                    <div className="flex items-center gap-3 text-orange-600 dark:text-orange-500">
                        <Camera className="w-6 h-6 flex-shrink-0" />
                        <div>
                            <h3 className="font-bold text-base text-neutral-900 dark:text-white">Foto Bukti Formulir C1 Plano</h3>
                            <p className="text-xs text-neutral-500">Foto C1 plano bertanda tangan KPPS & saksi</p>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
                        <div className="space-y-3">
                            <label className="block p-5 sm:p-6 rounded-2xl border-2 border-dashed border-neutral-300 dark:border-neutral-700 hover:border-orange-500 dark:hover:border-orange-500 cursor-pointer text-center transition bg-neutral-50/50 dark:bg-neutral-800/30 active:scale-[0.99]">
                                <Camera className="w-8 h-8 text-neutral-400 mx-auto mb-2" />
                                <span className="text-xs font-bold text-neutral-800 dark:text-neutral-200 block">
                                    Ambil Foto Kamera / Unggah Dokumen
                                </span>
                                <span className="text-[11px] text-neutral-400 block mt-1">
                                    JPG, PNG maks 10MB. Foto tegak & tulisan jelas.
                                </span>
                                <input
                                    type="file"
                                    accept="image/*"
                                    capture="environment"
                                    onChange={handleFileChange}
                                    className="hidden"
                                />
                            </label>
                            {errors.foto_c1 && <p className="text-xs text-red-500">{errors.foto_c1}</p>}
                        </div>

                        {previewImage ? (
                            <div className="relative rounded-2xl overflow-hidden border border-neutral-200 dark:border-neutral-700 aspect-video bg-neutral-900 flex items-center justify-center">
                                <img
                                    src={previewImage}
                                    alt="Preview Dokumen C1 Plano"
                                    className="max-h-full max-w-full object-contain"
                                />
                                <span className="absolute bottom-2 left-2 px-2.5 py-1 rounded-md bg-black/70 text-white text-[10px] font-medium backdrop-blur-xs">
                                    Foto C1 Terpilih
                                </span>
                            </div>
                        ) : (
                            <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-neutral-100 dark:bg-neutral-800/40 aspect-video flex flex-col items-center justify-center text-neutral-400 text-xs">
                                <FileText className="w-8 h-8 mb-2 opacity-50" />
                                <span>Belum ada foto C1 Plano</span>
                            </div>
                        )}
                    </div>
                </div>

                {/* MODUL 5: RINGKASAN VALIDASI & TOMBOL AKSI FORM (NON-STICKY) */}
                <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-4 sm:p-5 shadow-xs">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        {/* Real-time Math Feedback Status */}
                        <div className="flex items-center justify-between sm:justify-start gap-2.5 text-xs">
                            <div className="flex items-center gap-1.5 min-w-0">
                                <span className="font-semibold text-neutral-600 dark:text-neutral-300">C1:</span>
                                <span className="font-mono font-bold text-neutral-900 dark:text-white">
                                    {hitungSahTidakSah}/{numTotalPengguna || 0}
                                </span>
                                <span className="text-neutral-400">&bull;</span>
                                <span className="font-semibold text-neutral-600 dark:text-neutral-300">Partai:</span>
                                <span className="font-mono font-bold text-neutral-900 dark:text-white">
                                    {sumPartai}/{numSah || 0}
                                </span>
                            </div>

                            <span
                                className={`text-[11px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1 flex-shrink-0 ${
                                    allMathValid
                                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800'
                                        : 'bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300 border border-amber-300 dark:border-amber-800'
                                }`}
                            >
                                {allMathValid ? (
                                    <>
                                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                        <span>Cocok</span>
                                    </>
                                ) : (
                                    <>
                                        <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                                        <span>Cek Selisih</span>
                                    </>
                                )}
                            </span>
                        </div>

                        {/* Action Buttons */}
                        <div className="grid grid-cols-2 sm:flex sm:items-center gap-2">
                            <AppButton
                                variant="secondary"
                                size="md"
                                onClick={() => handleSubmitC1('draft')}
                                disabled={isSubmittingC1}
                                icon={<Save className="w-4 h-4" />}
                            >
                                <span>{!isOnline ? 'Simpan Draf (Offline)' : 'Simpan Draf'}</span>
                            </AppButton>

                            <AppButton
                                variant={allMathValid ? 'primary' : 'dark'}
                                size="md"
                                onClick={() => handleSubmitC1('submit')}
                                loading={isSubmittingC1}
                                loadingText="Mengirim..."
                                icon={<Send className="w-4 h-4" />}
                            >
                                <span>{!isOnline ? 'Simpan C1 (Offline)' : 'Kirim C1'}</span>
                            </AppButton>
                        </div>
                    </div>
                </div>
            </div>
            {/* MODAL KONFIRMASI INKONSISTENSI ANGKA C1 */}
            {showMathWarningModal && (
                <div className="fixed inset-0 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 z-50">
                    <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl">
                        <div className="flex items-center gap-2.5 text-amber-600">
                            <div className="w-9 h-9 rounded-xl bg-amber-100 dark:bg-amber-950/50 flex items-center justify-center">
                                <AlertTriangle className="w-5 h-5 text-amber-600" />
                            </div>
                            <div>
                                <h3 className="font-bold text-base text-neutral-900 dark:text-white">
                                    Peringatan Selisih Angka C1
                                </h3>
                                <p className="text-[11px] text-neutral-500">Inkonsistensi Matematika Formulir C1 Plano</p>
                            </div>
                        </div>

                        <p className="text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed">
                            Sistem mendeteksi adanya angka perolehan suara atau pengguna hak pilih yang belum cocok dengan rincian partai/DPT.
                        </p>

                        <div className="p-3 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/40 rounded-xl text-xs space-y-1.5 text-amber-800 dark:text-amber-300">
                            <div className="flex justify-between">
                                <span>Suara Sah + Tidak Sah:</span>
                                <span className="font-mono font-bold">{hitungSahTidakSah}</span>
                            </div>
                            <div className="flex justify-between">
                                <span>Total Pengguna Hak Pilih:</span>
                                <span className="font-mono font-bold">{numTotalPengguna}</span>
                            </div>
                            <div className="flex justify-between border-t border-amber-200 dark:border-amber-800/40 pt-1">
                                <span>Total Rincian Suara Partai:</span>
                                <span className="font-mono font-bold">{sumPartai} (Sah: {numSah})</span>
                            </div>
                        </div>

                        <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                            Jika Anda tetap mengirim, berkas C1 Anda akan ditandai memiliki selisih dan verifikator berhak meminta perbaikan.
                        </p>

                        <div className="flex items-center justify-end gap-2 pt-2">
                            <button
                                type="button"
                                onClick={() => setShowMathWarningModal(false)}
                                className="px-4 py-2 rounded-xl text-xs font-semibold text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition"
                            >
                                Periksa Kembali Angka
                            </button>
                            <button
                                type="button"
                                onClick={() => executeSubmitC1('submit')}
                                disabled={processing}
                                className="px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold shadow-xs transition"
                            >
                                {processing ? 'Mengirim...' : 'Tetap Kirim ke Verifikator'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </AuthenticatedLayout>
    );
}
