import React, { useState } from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import Pagination from '@/Components/Pagination';
import StatCard from '@/Components/StatCard';
import EmptyState from '@/Components/EmptyState';
import SearchBar from '@/Components/SearchBar';
import SearchableSelect from '@/Components/SearchableSelect';
import AppButton from '@/Components/AppButton';
import PhotoPreviewModal from '@/Components/PhotoPreviewModal';
import { Head, router, Link } from '@inertiajs/react';
import {
    ClipboardCheck,
    Clock,
    CheckCircle2,
    AlertCircle,
    XCircle,
    MapPin,
    Phone,
    MessageSquare,
    Eye,
    X,
    Vote,
    Users,
    Search,
    RotateCcw,
    AlertTriangle,
    ShieldAlert,
    ExternalLink,
    Camera
} from 'lucide-react';

interface SaksiUser {
    id: number;
    name: string;
    phone_number: string;
    is_active: boolean;
}

interface CheckinData {
    id: number;
    waktu_checkin: string;
    metode_checkin: 'gps' | 'gmaps_link' | 'darurat_alasan';
    latitude?: string | null;
    longitude?: string | null;
    gmaps_url?: string | null;
    alasan_darurat?: string | null;
}

interface HasilData {
    id: number;
    status: 'draft' | 'dikirim' | 'terverifikasi' | 'ditolak';
    suara_sah: number;
    suara_tidak_sah: number;
    total_pengguna_hak_pilih: number;
    foto_c1_url?: string | null;
    catatan_verifikasi?: string | null;
    updated_at: string;
}

interface TpsItem {
    id: number;
    nomor_tps: number;
    desa_id: string;
    total_dpt: number;
    desa: {
        id: string;
        nama: string;
        parent?: {
            id: string;
            nama: string;
        };
    };
    saksi_utama?: SaksiUser | null;
    latest_checkin?: CheckinData | null;
    hasil?: HasilData | null;
}

interface Stats {
    total_tps: number;
    total_dpt: number;
    saksi_terisi: number;
    saksi_kosong: number;
    total_hadir: number;
    total_belum_hadir: number;
    persen_hadir: number;
    c1_terverifikasi: number;
    c1_dikirim: number;
    c1_ditolak: number;
    c1_draft: number;
    c1_belum_kirim: number;
    persen_c1_terverifikasi: number;
}

interface Props {
    tpsList: {
        data: TpsItem[];
        links: any[];
        total: number;
        current_page: number;
        last_page: number;
    };
    dapilList: Array<{ id: number; nama: string; nomor_urut: number }>;
    kecamatanList: Array<{ id: string; nama: string; dapil_id?: number | null }>;
    desaList: Array<{ id: string; nama: string; parent_id: string; dapil_id?: number | null }>;
    activeTab: 'absensi' | 'c1';
    filters: {
        tab?: string;
        dapil_id?: string;
        kecamatan_id?: string;
        desa_id?: string;
        status_kehadiran?: string;
        status_c1?: string;
        search?: string;
    };
    stats: Stats;
    userRole: string;
}

export default function MonitoringSaksi({
    tpsList,
    dapilList,
    kecamatanList,
    desaList,
    activeTab,
    filters,
    stats,
    userRole,
}: Props) {
    const [searchQuery, setSearchQuery] = useState(filters.search || '');
    const [selectedPhoto, setSelectedPhoto] = useState<string | null>(null);

    const handleTabChange = (tab: 'absensi' | 'c1') => {
        router.get(
            route('monitoring.saksi'),
            { ...filters, tab },
            { preserveState: true, preserveScroll: true, replace: true }
        );
    };

    const handleFilterChange = (key: string, value: string) => {
        const newFilters: Record<string, string | undefined> = {
            ...filters,
            [key]: value || undefined,
        };

        if (key === 'dapil_id') {
            newFilters.kecamatan_id = undefined;
            newFilters.desa_id = undefined;
        }

        if (key === 'kecamatan_id') {
            newFilters.desa_id = undefined;
        }

        router.get(
            route('monitoring.saksi'),
            newFilters,
            { preserveState: true, preserveScroll: true, replace: true }
        );
    };

    const handleSearchSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        router.get(
            route('monitoring.saksi'),
            { ...filters, search: searchQuery || undefined },
            { preserveState: true, preserveScroll: true, replace: true }
        );
    };

    const handleResetFilter = () => {
        setSearchQuery('');
        router.get(
            route('monitoring.saksi'),
            { tab: activeTab },
            { preserveState: true, preserveScroll: true, replace: true }
        );
    };

    // Filter list kecamatan sesuai dapil yang dipilih:
    // Jika dapil kosong ("Semua DAPIL"), filter kecamatan disabled dan daftar dikosongkan.
    const filteredKecamatanList = React.useMemo(() => {
        if (!filters.dapil_id) return [];
        return kecamatanList.filter((k) => String(k.dapil_id) === String(filters.dapil_id));
    }, [kecamatanList, filters.dapil_id]);

    // Filter list desa sesuai dapil & kecamatan yang dipilih:
    // Jika Admin Kabupaten dan DAPIL belum dipilih, filter desa disabled dan daftar dikosongkan.
    const filteredDesaList = React.useMemo(() => {
        if (userRole === 'admin_dpk' && !filters.dapil_id) {
            return [];
        }
        if (filters.kecamatan_id) {
            return desaList.filter((d) => d.parent_id === filters.kecamatan_id);
        }
        if (filters.dapil_id) {
            return desaList.filter((d) => String(d.dapil_id) === String(filters.dapil_id));
        }
        return desaList;
    }, [desaList, filters.dapil_id, filters.kecamatan_id, userRole]);

    const formatWhatsAppUrl = (phone: string, tps: TpsItem, type: 'absensi' | 'c1') => {
        let cleanPhone = phone.replace(/[^0-9]/g, '');
        if (cleanPhone.startsWith('0')) {
            cleanPhone = '62' + cleanPhone.slice(1);
        }
        const text =
            type === 'absensi'
                ? `Assalamu'alaikum Akhi/Ukhti ${tps.saksi_utama?.name || 'Saksi'}, mohon konfirmasi kehadiran dan check-in GPS di TPS ${tps.nomor_tps} Desa ${tps.desa.nama}. Apakah sudah berada di lokasi TPS?`
                : `Assalamu'alaikum Akhi/Ukhti ${tps.saksi_utama?.name || 'Saksi'}, bagaimana perkembangan rekapitulasi C1 di TPS ${tps.nomor_tps} Desa ${tps.desa.nama}? Mohon segera kirimkan foto C1 Plano setelah penghitungan suara selesai.`;

        return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(text)}`;
    };

    const formatTime = (isoString?: string) => {
        if (!isoString) return '-';
        const d = new Date(isoString);
        return d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' WIB';
    };

    return (
        <AuthenticatedLayout
            header={
                <h2 className="text-xl font-bold leading-tight text-neutral-800 dark:text-neutral-100 flex items-center gap-2">
                    <ClipboardCheck className="w-5 h-5 text-orange-600" />
                    Pusat Kontrol Saksi Hari-H
                </h2>
            }
        >
            <Head title="Pusat Kontrol Saksi - SIM PKS" />

            <div className="py-6 px-3 sm:px-4 max-w-7xl mx-auto space-y-6 pb-28 md:pb-12">
                {/* TABS UTAMA: ABSENSI VS PENGUMPULAN C1 */}
                <div className="flex border-b border-neutral-200 dark:border-neutral-800 gap-2">
                    <button
                        type="button"
                        onClick={() => handleTabChange('absensi')}
                        className={`pb-3.5 px-4 text-xs sm:text-sm font-bold flex items-center gap-2 border-b-2 transition cursor-pointer ${activeTab === 'absensi'
                            ? 'border-orange-600 text-orange-600 dark:text-orange-400'
                            : 'border-transparent text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-300'
                            }`}
                    >
                        <Clock className="w-4 h-4" />
                        <span>Log Absensi & Kehadiran (Fase Pagi)</span>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 font-extrabold">
                            {stats.persen_hadir}% Hadir
                        </span>
                    </button>

                    <button
                        type="button"
                        onClick={() => handleTabChange('c1')}
                        className={`pb-3.5 px-4 text-xs sm:text-sm font-bold flex items-center gap-2 border-b-2 transition cursor-pointer ${activeTab === 'c1'
                            ? 'border-orange-600 text-orange-600 dark:text-orange-400'
                            : 'border-transparent text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-300'
                            }`}
                    >
                        <Vote className="w-4 h-4" />
                        <span>Log Pengumpulan C1 per TPS (Fase Sore)</span>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400 font-extrabold">
                            {stats.persen_c1_terverifikasi}% Selesai
                        </span>
                    </button>
                </div>

                {/* KPI METRICS BAR: MENYESUAIKAN TAB */}
                {activeTab === 'absensi' ? (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
                        <StatCard
                            title="Total TPS Target"
                            value={stats.total_tps}
                            subtitle={`${stats.total_dpt.toLocaleString('id-ID')} Total DPT`}
                            icon={Vote}
                            color="neutral"
                        />
                        <StatCard
                            title="Saksi Ditugaskan"
                            value={stats.saksi_terisi}
                            subtitle={`${stats.saksi_kosong} TPS Belum Ada Saksi`}
                            icon={Users}
                            color="blue"
                        />
                        <StatCard
                            title="Saksi Hadir (Check-in)"
                            value={stats.total_hadir}
                            subtitle={`${stats.persen_hadir}% Kesiapan TPS`}
                            icon={CheckCircle2}
                            color="emerald"
                        />
                        <StatCard
                            title="Belum Check-in / Absen"
                            value={stats.total_belum_hadir}
                            subtitle="Wajib Di-follow up"
                            icon={Clock}
                            color={stats.total_belum_hadir > 0 ? "rose" : "neutral"}
                        />
                    </div>
                ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                        <StatCard
                            title="Belum Kirim C1"
                            value={stats.c1_belum_kirim}
                            subtitle="Menunggu hitung"
                            icon={Clock}
                            color="neutral"
                        />
                        <StatCard
                            title="Draft Lapangan"
                            value={stats.c1_draft}
                            subtitle="Tersimpan di HP"
                            icon={ClipboardCheck}
                            color="amber"
                        />
                        <StatCard
                            title="Menunggu Verifikasi"
                            value={stats.c1_dikirim}
                            subtitle="Perlu diverifikasi"
                            icon={Clock}
                            color="blue"
                        />
                        <StatCard
                            title="Ditolak (Revisi)"
                            value={stats.c1_ditolak}
                            subtitle="Foto buram / selisih"
                            icon={AlertCircle}
                            color="rose"
                        />
                        <StatCard
                            title="C1 Terverifikasi"
                            value={stats.c1_terverifikasi}
                            subtitle={`${stats.persen_c1_terverifikasi}% Masuk QC`}
                            icon={CheckCircle2}
                            color="emerald"
                        />
                    </div>
                )}

                {/* FILTER CARD (TERITORI & SEARCH) */}
                <div className="p-4 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl shadow-xs space-y-3">
                    <div className="flex flex-col sm:flex-row flex-wrap sm:items-center gap-3">
                        <span className="text-xs font-bold text-neutral-500 uppercase tracking-wider">Cakupan Wilayah:</span>

                        {userRole === 'admin_dpk' && (
                            <>
                                <SearchableSelect
                                    value={String(filters.dapil_id || '')}
                                    onChange={(val) => handleFilterChange('dapil_id', val)}
                                    placeholder="Semua DAPIL"
                                    searchable={false}
                                    className="w-full sm:w-48"
                                    options={[
                                        { value: '', label: 'Semua DAPIL' },
                                        ...dapilList.map((d) => ({
                                            value: String(d.id),
                                            label: d.nama,
                                        })),
                                    ]}
                                />

                                <SearchableSelect
                                    value={String(filters.kecamatan_id || '')}
                                    onChange={(val) => handleFilterChange('kecamatan_id', val)}
                                    disabled={!filters.dapil_id}
                                    placeholder="Semua Kecamatan"
                                    searchPlaceholder="Cari kecamatan..."
                                    className="w-full sm:w-48"
                                    options={[
                                        { value: '', label: 'Semua Kecamatan' },
                                        ...filteredKecamatanList.map((k) => ({
                                            value: String(k.id),
                                            label: `Kec. ${k.nama}`,
                                        })),
                                    ]}
                                />
                            </>
                        )}

                        {userRole !== 'operator_dpra' && (
                            <SearchableSelect
                                value={String(filters.desa_id || '')}
                                onChange={(val) => handleFilterChange('desa_id', val)}
                                disabled={userRole === 'admin_dpk' && !filters.dapil_id}
                                placeholder="Semua Desa/Kelurahan"
                                searchPlaceholder="Cari desa / kelurahan..."
                                className="w-full sm:w-52"
                                options={[
                                    { value: '', label: 'Semua Desa/Kelurahan' },
                                    ...filteredDesaList.map((d) => ({
                                        value: String(d.id),
                                        label: d.nama,
                                    })),
                                ]}
                            />
                        )}

                        {/* Search Input Reusable */}
                        <SearchBar
                            value={searchQuery}
                            onChange={setSearchQuery}
                            onSubmit={handleSearchSubmit}
                            onClear={() => {
                                setSearchQuery('');
                                router.get(
                                    route('monitoring.saksi'),
                                    { ...filters, search: undefined },
                                    { preserveState: true, preserveScroll: true, replace: true }
                                );
                            }}
                            placeholder="Cari TPS (misal: 01), nama saksi, atau desa..."
                            showSubmitButton={true}
                            submitButtonText="Cari"
                            className="flex-1 min-w-[220px]"
                        />

                        {(filters.dapil_id || filters.kecamatan_id || filters.desa_id || filters.status_kehadiran || filters.status_c1 || filters.search) && (
                            <button
                                type="button"
                                onClick={handleResetFilter}
                                className="px-3 py-2 text-xs text-orange-600 hover:text-orange-700 hover:bg-orange-50 dark:hover:bg-orange-950/40 rounded-xl font-medium transition flex items-center gap-1 self-start sm:self-auto"
                            >
                                <RotateCcw className="w-3.5 h-3.5" />
                                Reset Filter
                            </button>
                        )}
                    </div>

                    {/* STATUS PILL FILTER */}
                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-neutral-100 dark:border-neutral-800 text-xs">
                        <span className="text-[11px] font-bold text-neutral-400 uppercase">Filter Cepat:</span>

                        {activeTab === 'absensi' ? (
                            <>
                                <button
                                    type="button"
                                    onClick={() => handleFilterChange('status_kehadiran', '')}
                                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition ${!filters.status_kehadiran
                                        ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900'
                                        : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400'
                                        }`}
                                >
                                    Semua ({stats.total_tps})
                                </button>
                                <button
                                    type="button"
                                    onClick={() => handleFilterChange('status_kehadiran', 'hadir')}
                                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition ${filters.status_kehadiran === 'hadir'
                                        ? 'bg-emerald-600 text-white'
                                        : 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400'
                                        }`}
                                >
                                    Hadir Check-in ({stats.total_hadir})
                                </button>
                                <button
                                    type="button"
                                    onClick={() => handleFilterChange('status_kehadiran', 'belum_hadir')}
                                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition ${filters.status_kehadiran === 'belum_hadir'
                                        ? 'bg-rose-600 text-white'
                                        : 'bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-400'
                                        }`}
                                >
                                    Belum Hadir ({stats.total_belum_hadir})
                                </button>
                                <button
                                    type="button"
                                    onClick={() => handleFilterChange('status_kehadiran', 'saksi_kosong')}
                                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition ${filters.status_kehadiran === 'saksi_kosong'
                                        ? 'bg-amber-600 text-white'
                                        : 'bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-400'
                                        }`}
                                >
                                    Tanpa Saksi ({stats.saksi_kosong})
                                </button>
                            </>
                        ) : (
                            <>
                                <button
                                    type="button"
                                    onClick={() => handleFilterChange('status_c1', '')}
                                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition ${!filters.status_c1
                                        ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900'
                                        : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400'
                                        }`}
                                >
                                    Semua ({stats.total_tps})
                                </button>
                                <button
                                    type="button"
                                    onClick={() => handleFilterChange('status_c1', 'belum_kirim')}
                                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition ${filters.status_c1 === 'belum_kirim'
                                        ? 'bg-neutral-700 text-white'
                                        : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400'
                                        }`}
                                >
                                    Belum Kirim ({stats.c1_belum_kirim})
                                </button>
                                <button
                                    type="button"
                                    onClick={() => handleFilterChange('status_c1', 'dikirim')}
                                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition ${filters.status_c1 === 'dikirim'
                                        ? 'bg-blue-600 text-white'
                                        : 'bg-blue-50 dark:bg-blue-950/30 text-blue-700 dark:text-blue-400'
                                        }`}
                                >
                                    Menunggu Verifikasi ({stats.c1_dikirim})
                                </button>
                                <button
                                    type="button"
                                    onClick={() => handleFilterChange('status_c1', 'ditolak')}
                                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition ${filters.status_c1 === 'ditolak'
                                        ? 'bg-rose-600 text-white'
                                        : 'bg-rose-50 dark:bg-rose-950/30 text-rose-700 dark:text-rose-400'
                                        }`}
                                >
                                    Ditolak/Revisi ({stats.c1_ditolak})
                                </button>
                                <button
                                    type="button"
                                    onClick={() => handleFilterChange('status_c1', 'terverifikasi')}
                                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition ${filters.status_c1 === 'terverifikasi'
                                        ? 'bg-emerald-600 text-white'
                                        : 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400'
                                        }`}
                                >
                                    Terverifikasi ({stats.c1_terverifikasi})
                                </button>
                            </>
                        )}
                    </div>
                </div>

                {/* DAFTAR TPS & KONTROL SAKSI */}
                <div className="space-y-3">
                    {tpsList.data.length === 0 ? (
                        <EmptyState
                            icon={ClipboardCheck}
                            title="Tidak ada TPS yang sesuai filter"
                            description="Coba ubah kata kunci pencarian atau reset filter wilayah di atas."
                            action={
                                (filters.dapil_id || filters.kecamatan_id || filters.desa_id || filters.status_kehadiran || filters.status_c1 || filters.search) ? (
                                    <button
                                        type="button"
                                        onClick={handleResetFilter}
                                        className="px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-500 text-white text-xs font-bold transition shadow-xs cursor-pointer flex items-center gap-1.5"
                                    >
                                        <RotateCcw className="w-3.5 h-3.5" />
                                        <span>Reset Filter Wilayah</span>
                                    </button>
                                ) : undefined
                            }
                        />
                    ) : (
                        tpsList.data.map((tps) => {
                            const hasCheckin = Boolean(tps.latest_checkin);
                            const hasSaksi = Boolean(tps.saksi_utama);
                            const c1Status = tps.hasil?.status || 'belum_kirim';

                            return (
                                <div
                                    key={tps.id}
                                    className="p-4 sm:p-5 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl shadow-xs transition hover:border-neutral-300 dark:hover:border-neutral-700 space-y-3"
                                >
                                    {/* Baris 1: Header TPS & Status */}
                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-neutral-100 dark:border-neutral-800 pb-3">
                                        <div className="flex items-center gap-2.5">
                                            <div className="w-8 h-8 rounded-xl bg-orange-600/10 text-orange-600 dark:text-orange-500 flex items-center justify-center font-black text-xs">
                                                {tps.nomor_tps}
                                            </div>
                                            <div>
                                                <h4 className="font-bold text-sm text-neutral-900 dark:text-white">
                                                    TPS {String(tps.nomor_tps).padStart(3, '0')} — Desa {tps.desa.nama}
                                                </h4>
                                                <span className="text-[11px] text-neutral-500 flex items-center gap-1">
                                                    <MapPin className="w-3 h-3 text-neutral-400" />
                                                    Kec. {tps.desa.parent?.nama || '-'} &bull; DPT: {tps.total_dpt} Pemilih
                                                </span>
                                            </div>
                                        </div>

                                        {/* Status Badge Sesuai Tab */}
                                        <div>
                                            {activeTab === 'absensi' ? (
                                                hasCheckin ? (
                                                    <div className="flex items-center gap-2">
                                                        <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 flex items-center gap-1.5">
                                                            <CheckCircle2 className="w-3.5 h-3.5" />
                                                            Hadir ({formatTime(tps.latest_checkin?.waktu_checkin)})
                                                        </span>
                                                    </div>
                                                ) : (
                                                    <div className="flex items-center gap-2">
                                                        <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-400 border border-rose-200 dark:border-rose-800 flex items-center gap-1.5 animate-pulse">
                                                            <AlertTriangle className="w-3.5 h-3.5" />
                                                            Belum Check-in
                                                        </span>
                                                    </div>
                                                )
                                            ) : (
                                                <div>
                                                    {c1Status === 'terverifikasi' && (
                                                        <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 flex items-center gap-1.5">
                                                            <CheckCircle2 className="w-3.5 h-3.5" />
                                                            Terverifikasi
                                                        </span>
                                                    )}
                                                    {c1Status === 'dikirim' && (
                                                        <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400 border border-blue-200 dark:border-blue-800 flex items-center gap-1.5">
                                                            <Clock className="w-3.5 h-3.5" />
                                                            Menunggu Verifikasi
                                                        </span>
                                                    )}
                                                    {c1Status === 'ditolak' && (
                                                        <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-400 border border-rose-200 dark:border-rose-800 flex items-center gap-1.5">
                                                            <XCircle className="w-3.5 h-3.5" />
                                                            Ditolak (Perlu Revisi)
                                                        </span>
                                                    )}
                                                    {c1Status === 'draft' && (
                                                        <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-800">
                                                            Draft Lapangan
                                                        </span>
                                                    )}
                                                    {c1Status === 'belum_kirim' && (
                                                        <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 border border-neutral-200 dark:border-neutral-700">
                                                            Belum Kirim C1
                                                        </span>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    {/* Baris 2: Konten Detail (Absensi vs C1) */}
                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                                        {/* Kolom Saksi */}
                                        <div className="p-3 rounded-xl bg-neutral-50 dark:bg-neutral-950/40 border border-neutral-100 dark:border-neutral-800 space-y-1">
                                            <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider block">Saksi Bertugas</span>
                                            {hasSaksi ? (
                                                <div>
                                                    <span className="font-bold text-neutral-900 dark:text-white block">
                                                        {tps.saksi_utama?.name}
                                                    </span>
                                                    <span className="text-neutral-500 font-mono text-[11px] block">
                                                        {tps.saksi_utama?.phone_number || '-'}
                                                    </span>
                                                </div>
                                            ) : (
                                                <div className="text-rose-600 dark:text-rose-400 font-bold flex items-center gap-1.5 py-1">
                                                    <ShieldAlert className="w-4 h-4 shrink-0" />
                                                    <span>TPS Belum Memiliki Saksi!</span>
                                                </div>
                                            )}
                                        </div>

                                        {/* Kolom Konten Berdasarkan Tab */}
                                        {activeTab === 'absensi' ? (
                                            <div className="p-3 rounded-xl bg-neutral-50 dark:bg-neutral-950/40 border border-neutral-100 dark:border-neutral-800 space-y-1">
                                                <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider block">Detail Check-in</span>
                                                {hasCheckin ? (
                                                    <div className="space-y-0.5 text-neutral-700 dark:text-neutral-300">
                                                        <div>
                                                            <span className="text-neutral-500">Metode: </span>
                                                            <span className="font-semibold uppercase font-mono text-[11px]">
                                                                {tps.latest_checkin?.metode_checkin}
                                                            </span>
                                                        </div>
                                                        {tps.latest_checkin?.latitude && (
                                                            <div className="text-[11px] font-mono text-neutral-500">
                                                                GPS: {Number(tps.latest_checkin.latitude).toFixed(5)}, {Number(tps.latest_checkin.longitude).toFixed(5)}
                                                            </div>
                                                        )}
                                                        {tps.latest_checkin?.alasan_darurat && (
                                                            <div className="text-[11px] text-amber-600 dark:text-amber-400 italic">
                                                                "{tps.latest_checkin.alasan_darurat}"
                                                            </div>
                                                        )}
                                                    </div>
                                                ) : (
                                                    <span className="text-neutral-400 italic block py-1">
                                                        Belum ada rekam jejak check-in kehadiran di TPS.
                                                    </span>
                                                )}
                                            </div>
                                        ) : (
                                            <div className="p-3 rounded-xl bg-neutral-50 dark:bg-neutral-950/40 border border-neutral-100 dark:border-neutral-800 space-y-1">
                                                <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider block">Rekapitulasi Suara</span>
                                                {tps.hasil ? (
                                                    <div className="grid grid-cols-2 gap-2 text-[11px]">
                                                        <div>
                                                            <span className="text-neutral-500 block">Suara Sah:</span>
                                                            <span className="font-bold text-emerald-600 dark:text-emerald-400 font-mono text-xs">
                                                                {tps.hasil.suara_sah.toLocaleString('id-ID')}
                                                            </span>
                                                        </div>
                                                        <div>
                                                            <span className="text-neutral-500 block">Suara Tidak Sah:</span>
                                                            <span className="font-bold text-rose-600 dark:text-rose-400 font-mono text-xs">
                                                                {tps.hasil.suara_tidak_sah.toLocaleString('id-ID')}
                                                            </span>
                                                        </div>
                                                    </div>
                                                ) : (
                                                    <span className="text-neutral-400 italic block py-1">
                                                        Belum ada angka suara yang diinput saksi.
                                                    </span>
                                                )}
                                            </div>
                                        )}

                                        {/* Kolom Aksi & WhatsApp */}
                                        <div className="p-3 rounded-xl bg-neutral-50 dark:bg-neutral-950/40 border border-neutral-100 dark:border-neutral-800 flex flex-col justify-between gap-2">
                                            <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider block">Aksi Tindak Lanjut</span>

                                            <div className="flex flex-wrap items-center gap-2">
                                                {hasSaksi && tps.saksi_utama?.phone_number && (
                                                    <a
                                                        href={formatWhatsAppUrl(tps.saksi_utama.phone_number, tps, activeTab)}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition active:scale-[0.98] bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 dark:hover:text-emerald-200"
                                                    >
                                                        <MessageSquare className="w-3.5 h-3.5" />
                                                        <span>Hubungi WA</span>
                                                    </a>
                                                )}

                                                {/* Foto C1 Preview Button (Tab C1) */}
                                                {activeTab === 'c1' && tps.hasil?.foto_c1_url && (
                                                    <AppButton
                                                        variant="secondary"
                                                        size="sm"
                                                        onClick={() => setSelectedPhoto(tps.hasil?.foto_c1_url || null)}
                                                        icon={<Camera className="w-3.5 h-3.5 text-orange-600" />}
                                                    >
                                                        <span>Lihat Foto C1</span>
                                                    </AppButton>
                                                )}

                                                {/* Verifikasi Link Button jika berstatus dikirim */}
                                                {activeTab === 'c1' && c1Status === 'dikirim' && (
                                                    <Link
                                                        href={route('qc.verifikasi')}
                                                        className="px-3 py-1.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold flex items-center gap-1 transition"
                                                    >
                                                        <span>Buka Verifikasi</span>
                                                        <ExternalLink className="w-3 h-3" />
                                                    </Link>
                                                )}
                                            </div>

                                            {/* Catatan Verifikator jika Ditolak */}
                                            {activeTab === 'c1' && tps.hasil?.catatan_verifikasi && c1Status === 'ditolak' && (
                                                <div className="p-2 rounded-lg bg-rose-100/70 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-[11px] text-rose-700 dark:text-rose-300">
                                                    <span className="font-bold">Catatan Penolakan: </span>
                                                    <span>{tps.hasil.catatan_verifikasi}</span>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            );
                        })
                    )}
                </div>

                {/* PAGINATION */}
                {tpsList.links && tpsList.links.length > 3 && (
                    <div className="mt-6">
                        <Pagination links={tpsList.links} />
                    </div>
                )}
            </div>

            {/* MODAL PRATINJAU FOTO C1 PLANO */}
            <PhotoPreviewModal
                isOpen={Boolean(selectedPhoto)}
                onClose={() => setSelectedPhoto(null)}
                imageUrl={selectedPhoto}
                title="Foto Formulir Model C.Hasil-DPRD Asli"
                subtitle="Dokumen Fisik Plano Hasil Hitung TPS dari Saksi Lapangan"
            />
        </AuthenticatedLayout>
    );
}
