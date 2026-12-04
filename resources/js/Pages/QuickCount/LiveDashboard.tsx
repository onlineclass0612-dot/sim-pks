import React, { useState, useEffect } from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import SearchableSelect from '@/Components/SearchableSelect';
import { Head, router } from '@inertiajs/react';
import {
    Activity,
    Vote,
    Users,
    CheckCircle2,
    Clock,
    RefreshCw,
    TrendingUp,
    Shield,
    PieChart,
    BarChart3
} from 'lucide-react';

interface Summary {
    total_tps: number;
    tps_masuk: number;
    tps_terverifikasi: number;
    persen_tps_masuk: number;
    total_dpt: number;
    total_suara_sah: number;
    total_suara_tidak_sah: number;
    total_pengguna_hak_pilih: number;
    partisipasi_pemilih: number;
}

interface PartaiStat {
    partai_id: number;
    nomor_urut: number;
    nama_partai: string;
    singkatan: string;
    warna_hex: string;
    is_pks: boolean;
    total_suara: number;
    persentase: number;
}

interface Dapil {
    id: number;
    nama: string;
    nomor_urut: number;
}

interface Kecamatan {
    id: string;
    nama: string;
    dapil_id?: number | null;
}

interface Props {
    summary: Summary;
    partaiStats: PartaiStat[];
    dapilList: Dapil[];
    kecamatanList: Kecamatan[];
    filters: {
        dapil_id?: string;
        kecamatan_id?: string;
    };
}

export default function LiveDashboard({
    summary: initialSummary,
    partaiStats: initialPartaiStats,
    dapilList,
    kecamatanList,
    filters,
}: Props) {
    const [summary, setSummary] = useState<Summary>(initialSummary);
    const [partaiStats, setPartaiStats] = useState<PartaiStat[]>(initialPartaiStats);
    const [autoRefresh, setAutoRefresh] = useState(true);
    const [lastUpdated, setLastUpdated] = useState<Date>(new Date());
    const [isRefreshing, setIsRefreshing] = useState(false);

    // Filter Change Handler
    const handleFilterChange = (key: string, value: string) => {
        const newFilters: Record<string, string | undefined> = {
            ...filters,
            [key]: value || undefined,
        };

        // Jika mengubah dapil, reset filter kecamatan agar tidak terjadi inkonsistensi wilayah
        if (key === 'dapil_id') {
            newFilters.kecamatan_id = undefined;
        }

        router.get(
            route('qc.live'),
            newFilters,
            { preserveState: true, preserveScroll: true, replace: true }
        );
    };

    // Filter daftar kecamatan sesuai dapil yang dipilih:
    // Jika dapil kosong ("Semua DAPIL"), filter kecamatan disabled dan daftar dikosongkan.
    // Jika dapil dipilih (misal Dapil 1), tampilkan HANYA kecamatan di dapil tersebut.
    const filteredKecamatans = React.useMemo(() => {
        if (!filters.dapil_id) {
            return [];
        }
        return kecamatanList.filter((k) => String(k.dapil_id) === String(filters.dapil_id));
    }, [kecamatanList, filters.dapil_id]);

    // Auto-fetch data interval
    const fetchLatestData = async () => {
        setIsRefreshing(true);
        try {
            const params = new URLSearchParams();
            if (filters.dapil_id) params.append('dapil_id', filters.dapil_id);
            if (filters.kecamatan_id) params.append('kecamatan_id', filters.kecamatan_id);

            const res = await fetch(`${route('api.qc.realtime')}?${params.toString()}`);
            if (res.ok) {
                const json = await res.json();
                setSummary(json.summary);
                setPartaiStats(json.partaiStats);
                setLastUpdated(new Date());
            }
        } catch (e) {
            console.error('Gagal mengambil data live quick count:', e);
        } finally {
            setIsRefreshing(false);
        }
    };

    useEffect(() => {
        setSummary(initialSummary);
        setPartaiStats(initialPartaiStats);
    }, [initialSummary, initialPartaiStats]);

    useEffect(() => {
        if (!autoRefresh) return;
        const interval = setInterval(fetchLatestData, 15000);
        return () => clearInterval(interval);
    }, [autoRefresh, filters]);

    // Cari posisi PKS
    const pksRank = partaiStats.findIndex((p) => p.is_pks) + 1;
    const pksStat = partaiStats.find((p) => p.is_pks);

    return (
        <AuthenticatedLayout
            header={
                <h2 className="text-xl font-bold leading-tight text-neutral-800 dark:text-neutral-100 flex items-center gap-2">
                    <Activity className="w-5 h-5 text-orange-600 animate-pulse" />
                    Live Quick Count Real-time Kabupaten Bondowoso
                </h2>
            }
        >
            <Head title="Live Quick Count - SIM PKS" />

            <div className="py-6 px-4 max-w-7xl mx-auto space-y-6">
                {/* FILTER DAPIL & KECAMATAN */}
                <div className="flex flex-col sm:flex-row flex-wrap sm:items-center gap-3 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-4 shadow-xs">
                    <span className="text-xs font-bold text-neutral-500 uppercase tracking-wider">Cakupan Wilayah:</span>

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
                            ...filteredKecamatans.map((k) => ({
                                value: String(k.id),
                                label: `Kec. ${k.nama}`,
                            })),
                        ]}
                    />

                    {(filters.dapil_id || filters.kecamatan_id) && (
                        <button
                            type="button"
                            onClick={() => router.get(route('qc.live'), {}, { preserveState: true, preserveScroll: true, replace: true })}
                            className="px-2.5 py-1 text-xs text-orange-600 hover:text-orange-700 hover:bg-orange-50 dark:hover:bg-orange-950/40 rounded-lg font-medium transition self-start sm:self-auto"
                        >
                            Reset Filter
                        </button>
                    )}

                    <div className="flex items-center gap-2 sm:ml-auto">
                        <button
                            onClick={() => setAutoRefresh(!autoRefresh)}
                            className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition ${
                                autoRefresh
                                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300 border border-emerald-300'
                                    : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400'
                            }`}
                        >
                            <span className={`w-2 h-2 rounded-full ${autoRefresh ? 'bg-emerald-500 animate-ping' : 'bg-neutral-400'}`} />
                            Auto Refresh (15d)
                        </button>

                        <button
                            onClick={fetchLatestData}
                            disabled={isRefreshing}
                            className="p-2 rounded-xl border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-600 dark:text-neutral-300 transition"
                            title="Segarkan Data Sekarang"
                        >
                            <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
                        </button>
                    </div>

                    <span className="text-[11px] text-neutral-400 w-full sm:w-auto text-right">
                        Terakhir update: {lastUpdated.toLocaleTimeString()}
                    </span>
                </div>

                {/* KPI UTAMA QUICK COUNT */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {/* Progres TPS Masuk */}
                    <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-5 shadow-sm space-y-2">
                        <div className="flex items-center justify-between text-neutral-500">
                            <span className="text-xs font-semibold">Progres TPS Masuk</span>
                            <Clock className="w-4 h-4 text-orange-500" />
                        </div>
                        <div className="flex items-baseline gap-2">
                            <span className="text-3xl font-black text-neutral-900 dark:text-white">
                                {summary.persen_tps_masuk}%
                            </span>
                            <span className="text-xs text-neutral-500 font-mono">
                                ({summary.tps_masuk} / {summary.total_tps} TPS)
                            </span>
                        </div>
                        <div className="w-full bg-neutral-100 dark:bg-neutral-800 rounded-full h-2 overflow-hidden">
                            <div
                                className="bg-orange-600 h-2 rounded-full transition-all duration-500"
                                style={{ width: `${Math.min(100, summary.persen_tps_masuk)}%` }}
                            />
                        </div>
                    </div>

                    {/* Partisipasi Pemilih */}
                    <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-5 shadow-sm space-y-2">
                        <div className="flex items-center justify-between text-neutral-500">
                            <span className="text-xs font-semibold">Partisipasi Pemilih</span>
                            <Users className="w-4 h-4 text-blue-500" />
                        </div>
                        <div className="flex items-baseline gap-2">
                            <span className="text-3xl font-black text-neutral-900 dark:text-white">
                                {summary.partisipasi_pemilih}%
                            </span>
                            <span className="text-xs text-neutral-500 font-mono">
                                ({summary.total_pengguna_hak_pilih.toLocaleString('id-ID')} Pemilih)
                            </span>
                        </div>
                        <div className="w-full bg-neutral-100 dark:bg-neutral-800 rounded-full h-2 overflow-hidden">
                            <div
                                className="bg-blue-600 h-2 rounded-full transition-all duration-500"
                                style={{ width: `${Math.min(100, summary.partisipasi_pemilih)}%` }}
                            />
                        </div>
                    </div>

                    {/* Total Suara Sah */}
                    <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-5 shadow-sm space-y-2">
                        <div className="flex items-center justify-between text-neutral-500">
                            <span className="text-xs font-semibold">Total Suara Sah</span>
                            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                        </div>
                        <div className="flex items-baseline gap-2">
                            <span className="text-3xl font-black text-emerald-600">
                                {summary.total_suara_sah.toLocaleString('id-ID')}
                            </span>
                            <span className="text-xs text-neutral-400">suara</span>
                        </div>
                        <p className="text-[11px] text-neutral-500">
                            TPS Terverifikasi: <span className="font-semibold text-neutral-800 dark:text-neutral-200">{summary.tps_terverifikasi} TPS</span>
                        </p>
                    </div>

                    {/* Performa PKS Bondowoso */}
                    <div className="bg-orange-50/60 dark:bg-orange-950/20 border border-orange-300 dark:border-orange-800 rounded-2xl p-5 shadow-sm space-y-2">
                        <div className="flex items-center justify-between text-orange-600 dark:text-orange-400">
                            <span className="text-xs font-bold uppercase tracking-wider">Perolehan Suara PKS</span>
                            <TrendingUp className="w-4 h-4" />
                        </div>
                        <div className="flex items-baseline gap-2">
                            <span className="text-3xl font-black text-orange-600 dark:text-orange-400">
                                {pksStat ? pksStat.total_suara.toLocaleString('id-ID') : 0}
                            </span>
                            <span className="text-sm font-bold text-orange-700 dark:text-orange-300">
                                ({pksStat ? pksStat.persentase : 0}%)
                            </span>
                        </div>
                        <p className="text-[11px] text-orange-800 dark:text-orange-300">
                            Peringkat ke-{pksRank || '-'} dari seluruh peserta pemilu
                        </p>
                    </div>
                </div>

                {/* KLASEMEN PEROLEHAN SUARA PARTAI */}
                <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6 shadow-sm space-y-4">
                    <div className="flex items-center justify-between border-b border-neutral-100 dark:border-neutral-800 pb-4">
                        <div>
                            <h3 className="font-bold text-base text-neutral-900 dark:text-white flex items-center gap-2">
                                <BarChart3 className="w-5 h-5 text-orange-600" />
                                Klasemen Perolehan Suara Partai Politik
                            </h3>
                            <p className="text-xs text-neutral-500">
                                Diurutkan berdasarkan perolehan suara sah terbanyak di Kabupaten Bondowoso
                            </p>
                        </div>
                    </div>

                    <div className="space-y-3">
                        {partaiStats.map((partai, index) => {
                            const isPks = partai.is_pks;

                            return (
                                <div
                                    key={partai.partai_id}
                                    className={`p-4 rounded-2xl border transition-all ${
                                        isPks
                                            ? 'bg-orange-50/70 dark:bg-orange-950/30 border-orange-400 dark:border-orange-700 ring-2 ring-orange-500/20'
                                            : 'bg-white dark:bg-neutral-800/40 border-neutral-200 dark:border-neutral-800 hover:border-neutral-300'
                                    }`}
                                >
                                    <div className="flex items-center justify-between gap-4 mb-2">
                                        <div className="flex items-center gap-3 min-w-0">
                                            {/* Badge Posisi / Ranking */}
                                            <div
                                                className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-black ${
                                                    index === 0
                                                        ? 'bg-amber-400 text-amber-950'
                                                        : index === 1
                                                        ? 'bg-neutral-300 text-neutral-800'
                                                        : index === 2
                                                        ? 'bg-amber-700 text-white'
                                                        : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-500'
                                                }`}
                                            >
                                                #{index + 1}
                                            </div>

                                            {/* Logo / Badge Warna Partai */}
                                            <div
                                                className="w-8 h-8 rounded-xl flex items-center justify-center text-xs font-bold text-white shadow-xs flex-shrink-0"
                                                style={{ backgroundColor: partai.warna_hex || '#4b5563' }}
                                            >
                                                {partai.nomor_urut}
                                            </div>

                                            {/* Nama Partai */}
                                            <div className="truncate">
                                                <div className="flex items-center gap-2">
                                                    <span className="font-bold text-sm text-neutral-900 dark:text-white">
                                                        {partai.singkatan || partai.nama_partai}
                                                    </span>
                                                </div>
                                                <span className="text-[11px] text-neutral-500 truncate block">
                                                    {partai.nama_partai}
                                                </span>
                                            </div>
                                        </div>

                                        {/* Angka Perolehan & Persentase */}
                                        <div className="text-right flex-shrink-0">
                                            <span className="text-base font-black font-mono text-neutral-900 dark:text-white">
                                                {partai.total_suara.toLocaleString('id-ID')}
                                            </span>
                                            <span className="text-xs text-neutral-500 ml-1">suara</span>
                                            <div className="text-xs font-bold text-orange-600 dark:text-orange-400 font-mono">
                                                {partai.persentase}%
                                            </div>
                                        </div>
                                    </div>

                                    {/* Bar Progress Visualisasi */}
                                    <div className="w-full bg-neutral-100 dark:bg-neutral-800 rounded-full h-2.5 overflow-hidden">
                                        <div
                                            className="h-2.5 rounded-full transition-all duration-700"
                                            style={{
                                                width: `${Math.max(partai.persentase, 1)}%`,
                                                backgroundColor: partai.warna_hex || '#ea580c',
                                            }}
                                        />
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
