import React, { useState, useEffect, useMemo } from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import Pagination from '@/Components/Pagination';
import SearchableSelect from '@/Components/SearchableSelect';
import { Head, useForm, router } from '@inertiajs/react';
import { Users, UserPlus, MapPin, CheckCircle2, AlertCircle, Plus, Trash2, Home, Check, Compass, Layers, X, Edit, Filter, Search, RotateCcw, Clock, XCircle } from 'lucide-react';

interface PemilihItem {
    id: number;
    nik_sementara: string;
    nama: string;
    jenis_kelamin: 'L' | 'P';
    hubungan_keluarga: string;
    status_dukungan: 'pasti' | 'potensial' | 'ragu' | 'menolak' | 'belum_terpetakan';
}

interface HouseholdItem {
    id: number;
    kk_sementara: string;
    desa_id: string;
    rt: string | null;
    rw: string | null;
    alamat_patokan: string | null;
    kepala_keluarga_alias: string | null;
    latitude: string;
    longitude: string;
    desa?: {
        id?: string;
        nama: string;
        parent?: { id?: string; nama: string };
    };
    relawan?: {
        id: number;
        name: string;
        role?: string;
        wilayah?: { nama: string };
    };
    pemilih: PemilihItem[];
    pasti_count?: number;
    potensial_count?: number;
    ragu_count?: number;
    menolak_count?: number;
}

interface DapilOption {
    id: number;
    nama: string;
    nomor_urut: number;
}

interface KecamatanOption {
    id: string;
    nama: string;
    dapil_id: number;
}

interface DesaOption {
    id: string;
    parent_id?: string;
    nama: string;
    dapil_id?: number;
}

interface Props {
    households: {
        data: HouseholdItem[];
        current_page: number;
        last_page: number;
        total: number;
        links?: Array<{ url: string | null; label: string; active: boolean }>;
    };
    dapilList?: DapilOption[];
    kecamatanList?: KecamatanOption[];
    desaList: DesaOption[];
    userRole?: string;
    filters: {
        dapil_id?: string;
        kecamatan_id?: string;
        desa_id?: string;
        search?: string;
    };
    stats: {
        total_keluarga: number;
        total_pemilih: number;
        total_pasti: number;
        total_potensial: number;
        total_ragu: number;
        total_menolak: number;
    };
    flash?: {
        success?: string;
        error?: string;
    };
}

export default function KunjunganIndex({
    households,
    dapilList = [],
    kecamatanList = [],
    desaList,
    userRole,
    filters,
    stats,
    flash,
}: Props) {
    const [showAddModal, setShowAddModal] = useState<boolean>(false);
    const [isLocating, setIsLocating] = useState<boolean>(false);
    const [geoError, setGeoError] = useState<string | null>(null);

    // State Filter Wilayah Bertingkat (Dapil -> Kecamatan -> Desa) & Pencarian
    const [filterDapil, setFilterDapil] = useState<string>(String(filters.dapil_id || ''));
    const [filterKecamatan, setFilterKecamatan] = useState<string>(filters.kecamatan_id || '');
    const [filterDesa, setFilterDesa] = useState<string>(filters.desa_id || '');
    const [searchQuery, setSearchQuery] = useState<string>(filters.search || '');

    // Sinkronisasi state filter jika URL / props berubah (misal tombol Back browser)
    useEffect(() => {
        setFilterDapil(String(filters.dapil_id || ''));
        setFilterKecamatan(filters.kecamatan_id || '');
        setFilterDesa(filters.desa_id || '');
        setSearchQuery(filters.search || '');
    }, [filters.dapil_id, filters.kecamatan_id, filters.desa_id, filters.search]);

    const isDapilLocked = userRole === 'admin_dpc' || userRole === 'operator_dpra' || userRole === 'relawan';
    const isKecamatanLocked = userRole === 'admin_dpc' || userRole === 'operator_dpra' || userRole === 'relawan';
    const isDesaLocked = userRole === 'operator_dpra' || (userRole === 'relawan' && desaList.length <= 1);

    const filteredKecamatanOptions = useMemo(() => {
        if (!filterDapil) return kecamatanList;
        return kecamatanList.filter((k) => String(k.dapil_id) === String(filterDapil));
    }, [filterDapil, kecamatanList]);

    const filteredDesaOptions = useMemo(() => {
        if (filterKecamatan) {
            return desaList.filter((d) => d.parent_id === filterKecamatan);
        }
        if (filterDapil) {
            return desaList.filter((d) => String(d.dapil_id) === String(filterDapil));
        }
        return desaList;
    }, [filterDapil, filterKecamatan, desaList]);

    const applyFilters = (next: {
        dapil_id?: string;
        kecamatan_id?: string;
        desa_id?: string;
        search?: string;
    }) => {
        const params: Record<string, string> = {};
        if (next.dapil_id) params.dapil_id = next.dapil_id;
        if (next.kecamatan_id) params.kecamatan_id = next.kecamatan_id;
        if (next.desa_id) params.desa_id = next.desa_id;
        if (next.search && next.search.trim()) params.search = next.search.trim();

        router.get(route('kunjungan.index'), params, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
        });
    };

    const hasActiveFilters = Boolean(filterDapil || filterKecamatan || filterDesa || searchQuery.trim());

    const handleResetFilters = () => {
        setFilterDapil('');
        setFilterKecamatan('');
        setFilterDesa('');
        setSearchQuery('');
        router.get(route('kunjungan.index'), {}, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
        });
    };

    // Form Kunjungan Baru
    const { data, setData, post, processing, errors, reset } = useForm({
        desa_id: desaList[0]?.id || '',
        latitude: '-7.913000',
        longitude: '113.821000',
        kepala_keluarga_alias: '',
        rt: '',
        rw: '',
        alamat_patokan: '',
        catatan: '',
        anggota: [
            {
                nama: '',
                jenis_kelamin: 'L',
                hubungan_keluarga: 'kepala_keluarga',
                status_dukungan: 'pasti',
            },
        ],
    });

    useEffect(() => {
        if (desaList.length > 0 && (!data.desa_id || !desaList.some((d) => d.id === data.desa_id))) {
            setData('desa_id', desaList[0].id);
        }
    }, [desaList]);

    const handleAddAnggota = () => {
        setData('anggota', [
            ...data.anggota,
            {
                nama: '',
                jenis_kelamin: 'P',
                hubungan_keluarga: 'istri',
                status_dukungan: 'pasti',
            },
        ]);
    };

    const handleRemoveAnggota = (idx: number) => {
        if (data.anggota.length > 1) {
            setData(
                'anggota',
                data.anggota.filter((_, i) => i !== idx)
            );
        }
    };

    const handleAnggotaChange = (idx: number, field: string, val: any) => {
        const updated = [...data.anggota];
        updated[idx] = { ...updated[idx], [field]: val };
        setData('anggota', updated);
    };

    // Deteksi GPS HP Otomatis
    const detectCurrentLocation = () => {
        if (!navigator.geolocation) {
            setGeoError('Browser Anda tidak mendukung deteksi lokasi geolokasi.');
            return;
        }

        setIsLocating(true);
        setGeoError(null);

        navigator.geolocation.getCurrentPosition(
            (pos) => {
                setIsLocating(false);
                const lat = pos.coords.latitude.toFixed(6);
                const lng = pos.coords.longitude.toFixed(6);
                setData((d) => ({
                    ...d,
                    latitude: lat,
                    longitude: lng,
                }));
            },
            (err) => {
                setIsLocating(false);
                setGeoError('Gagal mendeteksi lokasi GPS. Pastikan izin lokasi HP diaktifkan.');
            },
            { enableHighAccuracy: true, timeout: 10000 }
        );
    };

    const submitKunjungan = (e: React.FormEvent) => {
        e.preventDefault();
        post(route('kunjungan.store'), {
            onSuccess: () => {
                setShowAddModal(false);
                reset();
            },
        });
    };

    const handleQuickStatusChange = (pemilihId: number, newStatus: string) => {
        router.patch(route('pemilih.status.update', pemilihId), {
            status_dukungan: newStatus,
        }, { preserveScroll: true });
    };

    const [editingHousehold, setEditingHousehold] = useState<HouseholdItem | null>(null);

    const editForm = useForm({
        kepala_keluarga_alias: '',
        alamat_patokan: '',
        anggota: [] as Array<{
            id?: number;
            nik_sementara?: string;
            nama: string;
            jenis_kelamin: 'L' | 'P';
            hubungan_keluarga: string;
            status_dukungan: 'pasti' | 'potensial' | 'ragu' | 'menolak' | 'belum_terpetakan';
        }>,
    });

    const openEditModal = (h: HouseholdItem) => {
        setEditingHousehold(h);
        editForm.setData({
            kepala_keluarga_alias: h.kepala_keluarga_alias || '',
            alamat_patokan: h.alamat_patokan || '',
            anggota: h.pemilih.map((p) => ({
                id: p.id,
                nik_sementara: p.nik_sementara,
                nama: p.nama,
                jenis_kelamin: p.jenis_kelamin,
                hubungan_keluarga: p.hubungan_keluarga,
                status_dukungan: p.status_dukungan,
            })),
        });
    };

    const handleEditAddAnggota = () => {
        editForm.setData('anggota', [
            ...editForm.data.anggota,
            {
                nama: '',
                jenis_kelamin: 'P',
                hubungan_keluarga: 'anak',
                status_dukungan: 'pasti',
            },
        ]);
    };

    const handleEditRemoveAnggota = (idx: number) => {
        if (editForm.data.anggota.length > 1) {
            editForm.setData(
                'anggota',
                editForm.data.anggota.filter((_, i) => i !== idx)
            );
        }
    };

    const handleEditAnggotaChange = (idx: number, field: string, val: any) => {
        const updated = [...editForm.data.anggota];
        updated[idx] = { ...updated[idx], [field]: val };
        editForm.setData('anggota', updated);
    };

    const submitEditKunjungan = (e: React.FormEvent) => {
        e.preventDefault();
        if (!editingHousehold) return;

        editForm.put(route('kunjungan.update', editingHousehold.id), {
            onSuccess: () => {
                setEditingHousehold(null);
            },
        });
    };

    return (
        <AuthenticatedLayout
            header={
                <h2 className="text-xl font-bold text-neutral-800 dark:text-neutral-100 flex items-center gap-2">
                    <Users className="w-5 h-5 text-orange-600" />
                    Kunjungan Relawan & Household Mapping
                </h2>
            }
        >
            <Head title="Kunjungan Relawan" />

            <div className="py-5 px-3 sm:px-4 max-w-7xl mx-auto space-y-5 pb-24 md:pb-8">
                {/* Flash Messages */}
                {flash?.success && (
                    <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        <span>{flash.success}</span>
                    </div>
                )}
                {flash?.error && (
                    <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs flex items-center gap-2">
                        <AlertCircle className="w-4 h-4 shrink-0" />
                        <span>{flash.error}</span>
                    </div>
                )}

                {/* KPI Cards: Peta Kekuatan Suara */}
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 sm:gap-3">
                    <div className="p-3.5 sm:p-4 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl shadow-xs">
                        <div className="flex items-center justify-between gap-1 text-neutral-500">
                            <span className="text-[10px] sm:text-[11px] uppercase tracking-wider font-semibold">Total Keluarga</span>
                            <Home className="w-4 h-4 text-orange-500 shrink-0" />
                        </div>
                        <span className="text-xl sm:text-2xl font-bold text-neutral-900 dark:text-white mt-1 block">{stats.total_keluarga}</span>
                        <span className="text-[10px] text-neutral-400">Unit Rumah</span>
                    </div>
                    <div className="p-3.5 sm:p-4 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl shadow-xs">
                        <div className="flex items-center justify-between gap-1 text-neutral-500">
                            <span className="text-[10px] sm:text-[11px] uppercase tracking-wider font-semibold">Total Pemilih</span>
                            <Users className="w-4 h-4 text-indigo-500 shrink-0" />
                        </div>
                        <span className="text-xl sm:text-2xl font-bold text-neutral-900 dark:text-white mt-1 block">{stats.total_pemilih}</span>
                        <span className="text-[10px] text-neutral-400">Hak Pilih</span>
                    </div>
                    <div className="p-3.5 sm:p-4 bg-emerald-500/5 border border-emerald-500/30 rounded-2xl shadow-xs">
                        <div className="flex items-center justify-between gap-1 text-emerald-600 dark:text-emerald-400">
                            <span className="text-[10px] sm:text-[11px] uppercase tracking-wider font-semibold">Pasti</span>
                            <CheckCircle2 className="w-4 h-4 shrink-0" />
                        </div>
                        <span className="text-xl sm:text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1 block">{stats.total_pasti}</span>
                        <span className="text-[10px] text-emerald-700/60 dark:text-emerald-400/60 font-medium">Pasti Coblos</span>
                    </div>
                    <div className="p-3.5 sm:p-4 bg-blue-500/5 border border-blue-500/30 rounded-2xl shadow-xs">
                        <div className="flex items-center justify-between gap-1 text-blue-600 dark:text-blue-400">
                            <span className="text-[10px] sm:text-[11px] uppercase tracking-wider font-semibold">Potensial</span>
                            <Clock className="w-4 h-4 shrink-0" />
                        </div>
                        <span className="text-xl sm:text-2xl font-bold text-blue-600 dark:text-blue-400 mt-1 block">{stats.total_potensial}</span>
                        <span className="text-[10px] text-blue-700/60 dark:text-blue-400/60 font-medium">Bisa Didekati</span>
                    </div>
                    <div className="p-3.5 sm:p-4 bg-amber-500/5 border border-amber-500/30 rounded-2xl shadow-xs">
                        <div className="flex items-center justify-between gap-1 text-amber-600 dark:text-amber-400">
                            <span className="text-[10px] sm:text-[11px] uppercase tracking-wider font-semibold">Ragu</span>
                            <AlertCircle className="w-4 h-4 shrink-0" />
                        </div>
                        <span className="text-xl sm:text-2xl font-bold text-amber-600 dark:text-amber-400 mt-1 block">{stats.total_ragu}</span>
                        <span className="text-[10px] text-amber-700/60 dark:text-amber-400/60 font-medium">Swing Voters</span>
                    </div>
                    <div className="p-3.5 sm:p-4 bg-rose-500/5 border border-rose-500/30 rounded-2xl shadow-xs">
                        <div className="flex items-center justify-between gap-1 text-rose-600 dark:text-rose-400">
                            <span className="text-[10px] sm:text-[11px] uppercase tracking-wider font-semibold">Menolak</span>
                            <XCircle className="w-4 h-4 shrink-0" />
                        </div>
                        <span className="text-xl sm:text-2xl font-bold text-rose-600 dark:text-rose-400 mt-1 block">{stats.total_menolak}</span>
                        <span className="text-[10px] text-rose-700/60 dark:text-rose-400/60 font-medium">Simpatisan Lawan</span>
                    </div>
                </div>

                {/* Action Bar */}
                <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-4 sm:p-5 shadow-xs">
                    <div>
                        <h3 className="font-bold text-base text-neutral-900 dark:text-white">
                            Daftar Kunjungan Keluarga ({households.total.toLocaleString('id-ID')})
                        </h3>
                        <p className="text-xs text-neutral-500">Pemetaan keluarga dengan NIK Sementara & Geotagging GPS</p>
                    </div>
                    <button
                        type="button"
                        onClick={() => setShowAddModal(true)}
                        className="w-full sm:w-auto min-h-[44px] px-4 py-2.5 bg-orange-600 hover:bg-orange-700 active:scale-[0.98] text-white font-bold text-xs rounded-xl flex items-center justify-center gap-2 shadow-xs transition cursor-pointer"
                    >
                        <UserPlus className="w-4 h-4" />
                        Catat Kunjungan Keluarga Baru
                    </button>
                </div>

                {/* Filter Bar Bertingkat: Dapil -> Kecamatan -> Desa + Pencarian */}
                <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-4 shadow-xs space-y-3">
                    <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-neutral-700 dark:text-neutral-200">
                            <Filter className="w-3.5 h-3.5 text-orange-600" />
                            <span>Filter Wilayah & Pencarian</span>
                        </div>
                        {hasActiveFilters && (
                            <button
                                type="button"
                                onClick={handleResetFilters}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold text-orange-600 dark:text-orange-400 bg-orange-50 dark:bg-orange-950/40 hover:bg-orange-100 dark:hover:bg-orange-900/50 transition cursor-pointer"
                            >
                                <RotateCcw className="w-3 h-3" />
                                Reset Filter
                            </button>
                        )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                        {/* 1. Dropdown Dapil */}
                        <div>
                            <label className="block text-[10px] font-bold uppercase tracking-wider text-neutral-500 mb-1">
                                Dapil
                            </label>
                            <SearchableSelect
                                value={isDapilLocked && dapilList.length === 1 ? String(dapilList[0].id) : filterDapil}
                                disabled={isDapilLocked}
                                placeholder="Semua Dapil"
                                searchable={false}
                                options={[
                                    ...(!isDapilLocked ? [{ value: '', label: 'Semua Dapil' }] : []),
                                    ...dapilList.map((dapil) => ({
                                        value: String(dapil.id),
                                        label: dapil.nama,
                                    })),
                                ]}
                                onChange={(val) => {
                                    setFilterDapil(val);
                                    setFilterKecamatan('');
                                    setFilterDesa('');
                                    applyFilters({
                                        dapil_id: val,
                                        kecamatan_id: '',
                                        desa_id: '',
                                        search: searchQuery,
                                    });
                                }}
                            />
                        </div>

                        {/* 2. Dropdown Kecamatan */}
                        <div>
                            <label className="block text-[10px] font-bold uppercase tracking-wider text-neutral-500 mb-1">
                                Kecamatan
                            </label>
                            <SearchableSelect
                                value={
                                    isKecamatanLocked && filteredKecamatanOptions.length === 1
                                        ? filteredKecamatanOptions[0].id
                                        : filterKecamatan
                                }
                                disabled={isKecamatanLocked}
                                placeholder="Semua Kecamatan"
                                searchPlaceholder="Cari kecamatan..."
                                options={[
                                    ...(!isKecamatanLocked ? [{ value: '', label: 'Semua Kecamatan' }] : []),
                                    ...filteredKecamatanOptions.map((kec) => ({
                                        value: kec.id,
                                        label: `Kec. ${kec.nama}`,
                                    })),
                                ]}
                                onChange={(val) => {
                                    setFilterKecamatan(val);
                                    setFilterDesa('');
                                    applyFilters({
                                        dapil_id: filterDapil,
                                        kecamatan_id: val,
                                        desa_id: '',
                                        search: searchQuery,
                                    });
                                }}
                            />
                        </div>

                        {/* 3. Dropdown Desa */}
                        <div>
                            <label className="block text-[10px] font-bold uppercase tracking-wider text-neutral-500 mb-1">
                                Desa / Kelurahan
                            </label>
                            <SearchableSelect
                                value={
                                    isDesaLocked && filteredDesaOptions.length === 1
                                        ? filteredDesaOptions[0].id
                                        : filterDesa
                                }
                                disabled={isDesaLocked}
                                placeholder="Semua Desa / Kelurahan"
                                searchPlaceholder="Cari desa / kelurahan..."
                                options={[
                                    ...(!isDesaLocked ? [{ value: '', label: 'Semua Desa / Kelurahan' }] : []),
                                    ...filteredDesaOptions.map((des) => ({
                                        value: des.id,
                                        label: des.nama,
                                    })),
                                ]}
                                onChange={(val) => {
                                    setFilterDesa(val);
                                    applyFilters({
                                        dapil_id: filterDapil,
                                        kecamatan_id: filterKecamatan,
                                        desa_id: val,
                                        search: searchQuery,
                                    });
                                }}
                            />
                        </div>

                        {/* 4. Pencarian Teks */}
                        <div>
                            <label className="block text-[10px] font-bold uppercase tracking-wider text-neutral-500 mb-1">
                                Pencarian
                            </label>
                            <form
                                onSubmit={(e) => {
                                    e.preventDefault();
                                    applyFilters({
                                        dapil_id: filterDapil,
                                        kecamatan_id: filterKecamatan,
                                        desa_id: filterDesa,
                                        search: searchQuery,
                                    });
                                }}
                                className="flex items-center gap-1.5"
                            >
                                <div className="relative flex-1">
                                    <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
                                    <input
                                        type="text"
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                        placeholder="Cari nama, KK, atau patokan..."
                                        className="w-full min-h-[40px] pl-8 pr-3 py-2 text-xs rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/50 text-neutral-900 dark:text-white focus:ring-2 focus:ring-orange-500 focus:outline-hidden"
                                    />
                                </div>
                                <button
                                    type="submit"
                                    className="min-h-[40px] px-3 py-2 rounded-xl bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 hover:bg-neutral-800 dark:hover:bg-neutral-200 text-xs font-bold transition shrink-0 cursor-pointer"
                                >
                                    Cari
                                </button>
                            </form>
                        </div>
                    </div>
                </div>

                {/* Cards Grid: Daftar Keluarga */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                    {households.data.length === 0 ? (
                        <div className="col-span-full py-12 text-center text-neutral-400 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6">
                            <Home className="w-10 h-10 mx-auto mb-2 text-neutral-300 dark:text-neutral-700" />
                            <p className="text-sm font-medium">
                                {hasActiveFilters
                                    ? 'Tidak ditemukan data keluarga yang cocok dengan filter wilayah atau pencarian.'
                                    : 'Belum ada data kunjungan keluarga yang dicatat.'}
                            </p>
                            <p className="text-xs text-neutral-500 mt-1">
                                {hasActiveFilters
                                    ? 'Coba ubah pilihan Dapil, Kecamatan, Desa, atau klik Reset Filter.'
                                    : 'Tekan tombol di atas untuk mencatat rumah pertama.'}
                            </p>
                        </div>
                    ) : (
                        households.data.map((h) => (
                            <div
                                key={h.id}
                                className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col justify-between space-y-3"
                            >
                                <div className="space-y-2.5">
                                    {/* Nama Sapaan Keluarga */}
                                    <div className="flex items-start justify-between gap-2">
                                        <div>
                                            <h4 className="font-bold text-base text-neutral-900 dark:text-white leading-tight">
                                                {h.kepala_keluarga_alias || 'Keluarga Tanpa Nama'}
                                            </h4>
                                            {h.desa?.nama && (
                                                <span className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400 block mt-0.5">
                                                    Desa {h.desa.nama}
                                                    {h.desa.parent?.nama ? `, Kec. ${h.desa.parent.nama}` : ''}
                                                    {h.rt || h.rw ? ` • RT ${h.rt || '-'} / RW ${h.rw || '-'}` : ''}
                                                </span>
                                            )}
                                        </div>
                                        <span className="shrink-0 text-[10px] font-mono font-bold text-orange-600 dark:text-orange-400 bg-orange-50 dark:bg-orange-950/40 px-2 py-0.5 rounded-md border border-orange-200 dark:border-orange-800/40">
                                            {h.kk_sementara}
                                        </span>
                                    </div>

                                    {/* Patokan */}
                                    <div className="text-xs text-neutral-600 dark:text-neutral-400 flex items-start gap-1.5">
                                        <MapPin className="w-3.5 h-3.5 text-neutral-400 shrink-0 mt-0.5" />
                                        <span>
                                            <span className="font-semibold text-neutral-700 dark:text-neutral-300">Patokan: </span>
                                            {h.alamat_patokan || 'Tidak ada patokan'}
                                        </span>
                                    </div>

                                    {/* GPS */}
                                    <div className="text-[11px] font-mono text-neutral-500 dark:text-neutral-400 flex items-center gap-1.5">
                                        <Compass className="w-3.5 h-3.5 text-orange-500 shrink-0" />
                                        <span>
                                            GPS: {Number(h.latitude).toFixed(6)}, {Number(h.longitude).toFixed(6)}
                                        </span>
                                    </div>

                                    {/* Nama */}
                                    <div className="pt-2 border-t border-neutral-100 dark:border-neutral-800 text-xs">
                                        <span className="font-semibold text-neutral-800 dark:text-neutral-200 truncate block">
                                            {h.relawan?.name || '-'}
                                        </span>
                                    </div>
                                </div>

                                {/* Tombol Edit Anggota */}
                                <button
                                    type="button"
                                    onClick={() => openEditModal(h)}
                                    className="w-full mt-2 min-h-[40px] px-3.5 py-2 bg-orange-50 hover:bg-orange-100 dark:bg-orange-950/40 dark:hover:bg-orange-900/60 text-orange-600 dark:text-orange-400 font-bold text-xs rounded-xl flex items-center justify-center gap-2 border border-orange-200 dark:border-orange-800/60 transition active:scale-[0.98] cursor-pointer shadow-2xs"
                                >
                                    <Edit className="w-3.5 h-3.5" />
                                    <span>Edit Anggota ({h.pemilih.length})</span>
                                </button>
                            </div>
                        ))
                    )}
                </div>

                {households.links && (
                    <div className="mt-8">
                        <Pagination links={households.links} />
                    </div>
                )}
            </div>

            {/* Modal / Bottom Sheet Catat Kunjungan Keluarga Baru */}
            {showAddModal && (
                <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex justify-center items-end sm:items-center sm:p-4">
                    <div className="w-full max-w-lg bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-t-3xl sm:rounded-3xl shadow-2xl max-h-[92vh] flex flex-col">
                        {/* Handle Bar on Mobile */}
                        <div className="pt-3 pb-1 sm:hidden flex justify-center">
                            <div className="w-12 h-1.5 rounded-full bg-neutral-300 dark:bg-neutral-700" />
                        </div>

                        {/* Modal Header */}
                        <div className="flex items-center justify-between p-4 sm:p-5 border-b border-neutral-100 dark:border-neutral-800">
                            <div className="flex items-center gap-3">
                                <div className="p-2 rounded-xl bg-orange-600/10 text-orange-600 dark:text-orange-500">
                                    <Home className="w-5 h-5" />
                                </div>
                                <div>
                                    <h3 className="text-sm sm:text-base font-bold text-neutral-900 dark:text-white">
                                        Catat Kunjungan Keluarga Baru
                                    </h3>
                                    <p className="text-[11px] text-neutral-500">
                                        KK & NIK Sementara otomatis dibuat sistem
                                    </p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setShowAddModal(false)}
                                className="w-9 h-9 rounded-xl flex items-center justify-center text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        {/* Form Scrollable Content */}
                        <form onSubmit={submitKunjungan} className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
                            {/* Wilayah Desa */}
                            <div>
                                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                                    Desa / Kelurahan <span className="text-orange-500">*</span>
                                </label>
                                {desaList.length === 1 ? (
                                    <div className="flex items-center justify-between p-3.5 bg-neutral-50 dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-800 rounded-xl">
                                        <div className="flex items-center gap-2.5">
                                            <div className="p-1.5 rounded-lg bg-orange-600/10 text-orange-600 dark:text-orange-500">
                                                <MapPin className="w-4 h-4" />
                                            </div>
                                            <div>
                                                <span className="text-sm font-bold text-neutral-900 dark:text-white block">
                                                    {desaList[0].nama}
                                                </span>
                                                <span className="text-[11px] font-mono text-neutral-500">
                                                    Kode: {desaList[0].id}
                                                </span>
                                            </div>
                                        </div>
                                        <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-md bg-orange-100 dark:bg-orange-950/60 text-orange-700 dark:text-orange-400 border border-orange-200 dark:border-orange-800/50">
                                            Wilayah Tugas Anda
                                        </span>
                                    </div>
                                ) : desaList.length > 1 ? (
                                    <div>
                                        <SearchableSelect
                                            value={data.desa_id}
                                            onChange={(val) => setData('desa_id', val)}
                                            placeholder="Pilih Desa / Kelurahan"
                                            searchPlaceholder="Cari desa / kelurahan..."
                                            required
                                            buttonClassName="min-h-[44px] px-3.5 py-2.5 bg-neutral-50 dark:bg-neutral-950 border-neutral-300 dark:border-neutral-800 text-sm"
                                            options={desaList.map((d) => ({
                                                value: d.id,
                                                label: `${d.nama} (${d.id})`,
                                            }))}
                                        />
                                        <p className="text-[11px] text-neutral-500 mt-1">
                                            Menampilkan {desaList.length} desa/kelurahan penugasan Anda.
                                        </p>
                                    </div>
                                ) : (
                                    <div className="p-3 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900 rounded-xl text-xs text-rose-600 dark:text-rose-400 flex items-center gap-2">
                                        <AlertCircle className="w-4 h-4 shrink-0" />
                                        <span>Akun Anda belum memiliki penugasan wilayah desa/kelurahan. Hubungi administrator.</span>
                                    </div>
                                )}
                                {errors.desa_id && (
                                    <p className="text-xs text-rose-500 mt-1">{errors.desa_id}</p>
                                )}
                            </div>

                            {/* Nama Kepala Keluarga & Alamat */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                                        Sapaan Kepala Rumah
                                    </label>
                                    <input
                                        type="text"
                                        value={data.kepala_keluarga_alias}
                                        onChange={(e) => setData('kepala_keluarga_alias', e.target.value)}
                                        placeholder="Misal: Pak Slamet Tukang Kayu"
                                        className="w-full min-h-[44px] px-3.5 py-2.5 bg-neutral-50 dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-800 rounded-xl text-sm"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                                        Patokan Alamat Rumah
                                    </label>
                                    <input
                                        type="text"
                                        value={data.alamat_patokan}
                                        onChange={(e) => setData('alamat_patokan', e.target.value)}
                                        placeholder="Depan pos ronda pagar biru"
                                        className="w-full min-h-[44px] px-3.5 py-2.5 bg-neutral-50 dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-800 rounded-xl text-sm"
                                    />
                                </div>
                            </div>

                            {/* GPS Lokasi Rumah */}
                            <div className="p-3.5 bg-neutral-50 dark:bg-neutral-950 rounded-2xl border border-neutral-200 dark:border-neutral-800 space-y-2.5">
                                <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2">
                                    <span className="text-xs font-bold text-neutral-700 dark:text-neutral-300 flex items-center gap-1.5">
                                        <MapPin className="w-4 h-4 text-orange-600" />
                                        Titik Koordinat GPS Rumah
                                    </span>
                                    <button
                                        type="button"
                                        onClick={detectCurrentLocation}
                                        disabled={isLocating}
                                        className="w-full sm:w-auto min-h-[40px] px-3.5 py-2 bg-orange-600 hover:bg-orange-700 active:scale-[0.98] text-white text-xs font-bold rounded-xl transition flex items-center justify-center gap-1.5 shadow-xs"
                                    >
                                        <Compass className={`w-3.5 h-3.5 ${isLocating ? 'animate-spin' : ''}`} />
                                        {isLocating ? 'Mengunci GPS...' : 'Kunci GPS Rumah Ini'}
                                    </button>
                                </div>
                                <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                                    <input
                                        type="text"
                                        value={data.latitude}
                                        onChange={(e) => setData('latitude', e.target.value)}
                                        placeholder="Latitude"
                                        className="min-h-[40px] px-3 py-2 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl text-xs"
                                        required
                                    />
                                    <input
                                        type="text"
                                        value={data.longitude}
                                        onChange={(e) => setData('longitude', e.target.value)}
                                        placeholder="Longitude"
                                        className="min-h-[40px] px-3 py-2 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-xl text-xs"
                                        required
                                    />
                                </div>
                                {geoError && <p className="text-[11px] text-rose-500">{geoError}</p>}
                                {errors.latitude && <p className="text-[11px] text-rose-500">{errors.latitude}</p>}
                            </div>

                            {/* Anggota Keluarga Berhak Pilih */}
                            <div>
                                <div className="flex justify-between items-center mb-2">
                                    <label className="text-xs font-bold text-neutral-800 dark:text-neutral-200 uppercase tracking-wider">
                                        Anggota Hak Pilih ({data.anggota.length})
                                    </label>
                                    <button
                                        type="button"
                                        onClick={handleAddAnggota}
                                        className="text-xs text-orange-600 hover:text-orange-500 font-bold flex items-center gap-1 py-1"
                                    >
                                        <Plus className="w-3.5 h-3.5" />
                                        Tambah Anggota
                                    </button>
                                </div>

                                <div className="space-y-2.5 max-h-56 overflow-y-auto pr-0.5">
                                    {data.anggota.map((ang, idx) => (
                                        <div
                                            key={idx}
                                            className="p-3 bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 rounded-2xl space-y-2 text-xs"
                                        >
                                            <div className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-center">
                                                <input
                                                    type="text"
                                                    value={ang.nama}
                                                    onChange={(e) => handleAnggotaChange(idx, 'nama', e.target.value)}
                                                    placeholder="Nama Anggota (Contoh: Ahmad)"
                                                    className="flex-1 min-h-[40px] px-3 py-2 bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-800 rounded-xl text-sm"
                                                    required
                                                />
                                                <div className="flex items-center gap-2">
                                                    <select
                                                        value={ang.status_dukungan}
                                                        onChange={(e) => handleAnggotaChange(idx, 'status_dukungan', e.target.value)}
                                                        className="flex-1 sm:w-36 min-h-[40px] px-2.5 py-2 bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-800 rounded-xl text-xs font-semibold"
                                                    >
                                                        <option value="pasti">Pasti</option>
                                                        <option value="potensial">Potensial</option>
                                                        <option value="ragu">Ragu</option>
                                                        <option value="menolak">Menolak</option>
                                                    </select>
                                                    {data.anggota.length > 1 && (
                                                        <button
                                                            type="button"
                                                            onClick={() => handleRemoveAnggota(idx)}
                                                            className="w-10 h-10 flex items-center justify-center text-neutral-400 hover:text-rose-500 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900"
                                                        >
                                                            <Trash2 className="w-4 h-4" />
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* Sticky Action Footer inside Modal */}
                            <div className="pt-3 border-t border-neutral-100 dark:border-neutral-800 flex gap-2">
                                <button
                                    type="button"
                                    onClick={() => setShowAddModal(false)}
                                    className="flex-1 min-h-[44px] py-2.5 bg-neutral-100 hover:bg-neutral-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-300 font-bold text-xs rounded-xl transition cursor-pointer"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={processing}
                                    className="flex-1 min-h-[44px] py-2.5 bg-orange-600 hover:bg-orange-700 active:scale-[0.98] text-white font-bold text-xs rounded-xl shadow-xs transition cursor-pointer"
                                >
                                    {processing ? 'Menyimpan...' : 'Simpan Kunjungan'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Modal Edit Anggota Keluarga & Kunjungan */}
            {editingHousehold && (
                <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex justify-center items-end sm:items-center sm:p-4">
                    <div className="w-full max-w-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-t-3xl sm:rounded-3xl shadow-2xl max-h-[92vh] flex flex-col">
                        {/* Handle Bar on Mobile */}
                        <div className="pt-3 pb-1 sm:hidden flex justify-center">
                            <div className="w-12 h-1.5 rounded-full bg-neutral-300 dark:bg-neutral-700" />
                        </div>

                        {/* Modal Header */}
                        <div className="flex items-center justify-between p-4 sm:p-5 border-b border-neutral-100 dark:border-neutral-800">
                            <div className="flex items-center gap-3">
                                <div className="p-2 rounded-xl bg-orange-600/10 text-orange-600 dark:text-orange-500">
                                    <Edit className="w-5 h-5" />
                                </div>
                                <div>
                                    <h3 className="text-sm sm:text-base font-bold text-neutral-900 dark:text-white">
                                        Lihat & Edit Anggota Keluarga
                                    </h3>
                                    <p className="text-[11px] text-neutral-500 font-mono">
                                        {editingHousehold.kk_sementara} • {editingHousehold.desa?.nama ? `Desa ${editingHousehold.desa.nama}` : ''}
                                    </p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setEditingHousehold(null)}
                                className="w-9 h-9 rounded-xl flex items-center justify-center text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition cursor-pointer"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        {/* Form Scrollable Content */}
                        <form onSubmit={submitEditKunjungan} className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
                            {/* Nama Sapaan & Patokan */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                                        Sapaan Kepala Rumah
                                    </label>
                                    <input
                                        type="text"
                                        value={editForm.data.kepala_keluarga_alias}
                                        onChange={(e) => editForm.setData('kepala_keluarga_alias', e.target.value)}
                                        placeholder="Misal: Keluarga Bpk. Ahmad"
                                        className="w-full min-h-[40px] px-3.5 py-2 bg-neutral-50 dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-800 rounded-xl text-sm"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                                        Patokan Alamat Rumah
                                    </label>
                                    <input
                                        type="text"
                                        value={editForm.data.alamat_patokan}
                                        onChange={(e) => editForm.setData('alamat_patokan', e.target.value)}
                                        placeholder="Misal: Sebelah pos ronda pagar biru"
                                        className="w-full min-h-[40px] px-3.5 py-2 bg-neutral-50 dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-800 rounded-xl text-sm"
                                    />
                                </div>
                            </div>

                            {/* Daftar Anggota Keluarga */}
                            <div>
                                <div className="flex justify-between items-center mb-2">
                                    <label className="text-xs font-bold text-neutral-800 dark:text-neutral-200 uppercase tracking-wider">
                                        Daftar Anggota Keluarga ({editForm.data.anggota.length})
                                    </label>
                                    <button
                                        type="button"
                                        onClick={handleEditAddAnggota}
                                        className="text-xs text-orange-600 hover:text-orange-500 font-bold flex items-center gap-1 py-1 cursor-pointer"
                                    >
                                        <Plus className="w-3.5 h-3.5" />
                                        Tambah Anggota
                                    </button>
                                </div>

                                <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                                    {editForm.data.anggota.map((ang, idx) => (
                                        <div
                                            key={idx}
                                            className="p-3.5 bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 rounded-2xl space-y-2.5 text-xs"
                                        >
                                            <div className="flex items-center justify-between">
                                                <span className="font-mono text-[10px] font-bold text-neutral-500 bg-neutral-200 dark:bg-neutral-800 px-2 py-0.5 rounded-md">
                                                    {ang.nik_sementara || `Anggota Baru #${idx + 1}`}
                                                </span>
                                                {editForm.data.anggota.length > 1 && (
                                                    <button
                                                        type="button"
                                                        onClick={() => handleEditRemoveAnggota(idx)}
                                                        className="text-rose-500 hover:text-rose-600 p-1 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40 transition cursor-pointer"
                                                        title="Hapus Anggota"
                                                    >
                                                        <Trash2 className="w-4 h-4" />
                                                    </button>
                                                )}
                                            </div>

                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                                <div>
                                                    <label className="block text-[11px] font-medium text-neutral-500 mb-1">
                                                        Nama Lengkap
                                                    </label>
                                                    <input
                                                        type="text"
                                                        value={ang.nama}
                                                        onChange={(e) => handleEditAnggotaChange(idx, 'nama', e.target.value)}
                                                        placeholder="Nama Anggota"
                                                        className="w-full min-h-[38px] px-3 py-1.5 bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-800 rounded-xl text-xs"
                                                        required
                                                    />
                                                </div>

                                                <div>
                                                    <label className="block text-[11px] font-medium text-neutral-500 mb-1">
                                                        Hubungan Keluarga
                                                    </label>
                                                    <select
                                                        value={ang.hubungan_keluarga}
                                                        onChange={(e) => handleEditAnggotaChange(idx, 'hubungan_keluarga', e.target.value)}
                                                        className="w-full min-h-[38px] px-2.5 py-1.5 bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-800 rounded-xl text-xs"
                                                    >
                                                        <option value="kepala_keluarga">Kepala Keluarga</option>
                                                        <option value="istri">Istri</option>
                                                        <option value="anak">Anak</option>
                                                        <option value="orang_tua">Orang Tua</option>
                                                        <option value="lainnya">Lainnya</option>
                                                    </select>
                                                </div>
                                            </div>

                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                                <div>
                                                    <label className="block text-[11px] font-medium text-neutral-500 mb-1">
                                                        Jenis Kelamin
                                                    </label>
                                                    <select
                                                        value={ang.jenis_kelamin}
                                                        onChange={(e) => handleEditAnggotaChange(idx, 'jenis_kelamin', e.target.value)}
                                                        className="w-full min-h-[38px] px-2.5 py-1.5 bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-800 rounded-xl text-xs"
                                                    >
                                                        <option value="L">Laki-laki (L)</option>
                                                        <option value="P">Perempuan (P)</option>
                                                    </select>
                                                </div>

                                                <div>
                                                    <label className="block text-[11px] font-medium text-neutral-500 mb-1">
                                                        Status Dukungan
                                                    </label>
                                                    <select
                                                        value={ang.status_dukungan}
                                                        onChange={(e) => handleEditAnggotaChange(idx, 'status_dukungan', e.target.value)}
                                                        className={`w-full min-h-[38px] px-2.5 py-1.5 rounded-xl text-xs font-bold border ${
                                                            ang.status_dukungan === 'pasti'
                                                                ? 'bg-emerald-50 text-emerald-800 border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800'
                                                                : ang.status_dukungan === 'potensial'
                                                                ? 'bg-blue-50 text-blue-800 border-blue-300 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800'
                                                                : ang.status_dukungan === 'ragu'
                                                                ? 'bg-amber-50 text-amber-800 border-amber-300 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800'
                                                                : ang.status_dukungan === 'menolak'
                                                                ? 'bg-rose-50 text-rose-800 border-rose-300 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800'
                                                                : 'bg-white dark:bg-neutral-900 border-neutral-300 dark:border-neutral-800'
                                                        }`}
                                                    >
                                                        <option value="pasti">Pasti</option>
                                                        <option value="potensial">Potensial</option>
                                                        <option value="ragu">Ragu</option>
                                                        <option value="menolak">Menolak</option>
                                                    </select>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* Sticky Action Footer inside Modal */}
                            <div className="pt-3 border-t border-neutral-100 dark:border-neutral-800 flex gap-2">
                                <button
                                    type="button"
                                    onClick={() => setEditingHousehold(null)}
                                    className="flex-1 min-h-[44px] py-2.5 bg-neutral-100 hover:bg-neutral-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-300 font-bold text-xs rounded-xl transition cursor-pointer"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={editForm.processing}
                                    className="flex-1 min-h-[44px] py-2.5 bg-orange-600 hover:bg-orange-700 active:scale-[0.98] text-white font-bold text-xs rounded-xl shadow-xs transition cursor-pointer"
                                >
                                    {editForm.processing ? 'Menyimpan...' : 'Simpan Perubahan'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </AuthenticatedLayout>
    );
}
