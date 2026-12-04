import React, { useState } from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import Pagination from '@/Components/Pagination';
import SearchableSelect from '@/Components/SearchableSelect';
import { Head, router, useForm } from '@inertiajs/react';
import {
    CheckCircle2,
    XCircle,
    Clock,
    FileText,
    Eye,
    Filter,
    MapPin,
    AlertCircle,
    UserCheck,
    Check,
    X
} from 'lucide-react';

interface SuaraPartai {
    id: number;
    partai_id: number;
    jumlah_suara: number;
    partai: {
        nomor_urut: number;
        nama_partai: string;
        singkatan: string;
        warna_hex: string;
        is_pks: boolean;
    };
}

interface HasilTps {
    id: number;
    tps_id: number;
    suara_sah: number;
    suara_tidak_sah: number;
    total_pengguna_hak_pilih: number;
    foto_c1_url: string | null;
    status: 'draft' | 'dikirim' | 'terverifikasi' | 'ditolak';
    catatan_verifikasi: string | null;
    created_at: string;
    updated_at: string;
    tps: {
        id: number;
        nomor_tps: number;
        total_dpt: number;
        desa: {
            id: string;
            nama: string;
            parent?: {
                id: string;
                nama: string;
            };
        };
    };
    saksi: {
        id: number;
        name: string;
        phone_number: string;
    };
    verifikator?: {
        name: string;
    };
    suara_partai: SuaraPartai[];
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
    hasilList: {
        data: HasilTps[];
        links: any[];
        total: number;
    };
    dapilList?: Dapil[];
    kecamatanList: Kecamatan[];
    filters: {
        status?: string;
        dapil_id?: string;
        kecamatan_id?: string;
    };
    counts: {
        total: number;
        dikirim: number;
        terverifikasi: number;
        ditolak: number;
    };
}

export default function Verifikasi({ hasilList, dapilList = [], kecamatanList, filters, counts }: Props) {
    const [selectedHasil, setSelectedHasil] = useState<HasilTps | null>(null);
    const [isDetailOpen, setIsDetailOpen] = useState(false);
    const [isRejectModalOpen, setIsRejectModalOpen] = useState(false);
    const [rejectTargetId, setRejectTargetId] = useState<number | null>(null);
    const [approveTarget, setApproveTarget] = useState<HasilTps | null>(null);
    const [isApproving, setIsApproving] = useState<boolean>(false);

    const rejectForm = useForm({
        action: 'tolak',
        catatan_verifikasi: '',
    });

    const handleFilterChange = (key: string, value: string) => {
        const newFilters: Record<string, string | undefined> = {
            ...filters,
            [key]: value || undefined,
        };

        if (key === 'dapil_id') {
            newFilters.kecamatan_id = undefined;
        }

        router.get(
            route('qc.verifikasi'),
            newFilters,
            { preserveState: true, preserveScroll: true, replace: true }
        );
    };

    // Filter daftar kecamatan berdasarkan dapil yang dipilih:
    // Jika dapil kosong ("Semua DAPIL"), filter kecamatan disabled dan daftar dikosongkan.
    const filteredKecamatans = React.useMemo(() => {
        if (!filters.dapil_id) {
            return [];
        }
        return kecamatanList.filter((k) => String(k.dapil_id) === String(filters.dapil_id));
    }, [kecamatanList, filters.dapil_id]);

    const handleSetujui = (hasil: HasilTps) => {
        setApproveTarget(hasil);
    };

    const submitApprove = () => {
        if (!approveTarget) return;

        setIsApproving(true);
        router.post(route('qc.verifikasi.action', approveTarget.id), {
            action: 'setujui',
        }, {
            preserveScroll: true,
            onFinish: () => {
                setIsApproving(false);
                if (selectedHasil?.id === approveTarget.id) {
                    setIsDetailOpen(false);
                }
                setApproveTarget(null);
            }
        });
    };

    const openRejectModal = (hasilId: number) => {
        setRejectTargetId(hasilId);
        rejectForm.reset();
        setIsRejectModalOpen(true);
    };

    const submitReject = (e: React.FormEvent) => {
        e.preventDefault();
        if (!rejectTargetId) return;

        rejectForm.post(route('qc.verifikasi.action', rejectTargetId), {
            preserveScroll: true,
            onSuccess: () => {
                setIsRejectModalOpen(false);
                setRejectTargetId(null);
                if (selectedHasil?.id === rejectTargetId) {
                    setIsDetailOpen(false);
                }
            }
        });
    };

    const openDetail = (hasil: HasilTps) => {
        setSelectedHasil(hasil);
        setIsDetailOpen(true);
    };

    return (
        <AuthenticatedLayout
            header={
                <h2 className="text-xl font-bold leading-tight text-neutral-800 dark:text-neutral-100 flex items-center gap-2">
                    <UserCheck className="w-5 h-5 text-orange-600" />
                    Verifikasi Hasil Formulir C1 Plano
                </h2>
            }
        >
            <Head title="Verifikasi C1 Plano - SIM PKS" />

            <div className="py-5 px-3 sm:px-4 max-w-7xl mx-auto space-y-5 pb-24 md:pb-8">
                {/* RINGKASAN KPI STATUS VERIFIKASI */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-4">
                    <button
                        onClick={() => handleFilterChange('status', '')}
                        className={`p-3.5 sm:p-4 rounded-2xl border text-left transition ${
                            !filters.status
                                ? 'bg-orange-50/50 dark:bg-orange-950/20 border-orange-500'
                                : 'bg-white dark:bg-neutral-900 border-neutral-200 dark:border-neutral-800'
                        }`}
                    >
                        <p className="text-[11px] sm:text-xs text-neutral-500 dark:text-neutral-400">Total Formulir</p>
                        <p className="text-xl sm:text-2xl font-black text-neutral-900 dark:text-white mt-1">{counts.total}</p>
                    </button>

                    <button
                        onClick={() => handleFilterChange('status', 'dikirim')}
                        className={`p-3.5 sm:p-4 rounded-2xl border text-left transition ${
                            filters.status === 'dikirim'
                                ? 'bg-blue-50/50 dark:bg-blue-950/20 border-blue-500'
                                : 'bg-white dark:bg-neutral-900 border-neutral-200 dark:border-neutral-800'
                        }`}
                    >
                        <div className="flex items-center justify-between">
                            <p className="text-[11px] sm:text-xs text-blue-600 dark:text-blue-400 font-semibold">Menunggu Verifikasi</p>
                            <Clock className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-blue-500" />
                        </div>
                        <p className="text-xl sm:text-2xl font-black text-blue-700 dark:text-blue-400 mt-1">{counts.dikirim}</p>
                    </button>

                    <button
                        onClick={() => handleFilterChange('status', 'terverifikasi')}
                        className={`p-3.5 sm:p-4 rounded-2xl border text-left transition ${
                            filters.status === 'terverifikasi'
                                ? 'bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-500'
                                : 'bg-white dark:bg-neutral-900 border-neutral-200 dark:border-neutral-800'
                        }`}
                    >
                        <div className="flex items-center justify-between">
                            <p className="text-[11px] sm:text-xs text-emerald-600 dark:text-emerald-400 font-semibold">Terverifikasi Sah</p>
                            <CheckCircle2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-500" />
                        </div>
                        <p className="text-xl sm:text-2xl font-black text-emerald-700 dark:text-emerald-400 mt-1">{counts.terverifikasi}</p>
                    </button>

                    <button
                        onClick={() => handleFilterChange('status', 'ditolak')}
                        className={`p-3.5 sm:p-4 rounded-2xl border text-left transition ${
                            filters.status === 'ditolak'
                                ? 'bg-red-50/50 dark:bg-red-950/20 border-red-500'
                                : 'bg-white dark:bg-neutral-900 border-neutral-200 dark:border-neutral-800'
                        }`}
                    >
                        <div className="flex items-center justify-between">
                            <p className="text-[11px] sm:text-xs text-red-600 dark:text-red-400 font-semibold">Ditolak / Revisi</p>
                            <XCircle className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-red-500" />
                        </div>
                        <p className="text-xl sm:text-2xl font-black text-red-700 dark:text-red-400 mt-1">{counts.ditolak}</p>
                    </button>
                </div>

                {/* FILTER WILAYAH DAPIL & KECAMATAN */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-3.5 sm:p-4 shadow-xs">
                    <div className="flex items-center gap-2">
                        <Filter className="w-4 h-4 text-neutral-400" />
                        <span className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">Cakupan Wilayah:</span>
                    </div>

                    {dapilList && dapilList.length > 0 && (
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
                    )}

                    <SearchableSelect
                        value={String(filters.kecamatan_id || '')}
                        onChange={(val) => handleFilterChange('kecamatan_id', val)}
                        disabled={!filters.dapil_id}
                        placeholder="Semua Kecamatan"
                        searchPlaceholder="Cari kecamatan..."
                        className="w-full sm:w-48"
                        options={[
                            { value: '', label: 'Semua Kecamatan' },
                            ...filteredKecamatans.map((kec) => ({
                                value: String(kec.id),
                                label: `Kec. ${kec.nama}`,
                            })),
                        ]}
                    />

                    {(filters.dapil_id || filters.kecamatan_id || filters.status) && (
                        <button
                            type="button"
                            onClick={() => router.get(route('qc.verifikasi'), {}, { preserveState: true, preserveScroll: true, replace: true })}
                            className="text-xs text-orange-600 hover:text-orange-700 font-semibold px-2 py-1 rounded-lg hover:bg-orange-50 dark:hover:bg-orange-950/40 transition sm:ml-auto"
                        >
                            Reset Filter
                        </button>
                    )}
                </div>

                {/* DAFTAR FORMULIR C1 */}
                <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl overflow-hidden shadow-xs">
                    {/* Tampilan Mobile Cards (< 640px) */}
                    <div className="sm:hidden divide-y divide-neutral-100 dark:divide-neutral-800">
                        {hasilList.data.length === 0 ? (
                            <div className="p-8 text-center text-neutral-400 text-xs">
                                Tidak ada data formulir C1 dengan filter yang dipilih.
                            </div>
                        ) : (
                            hasilList.data.map((hasil) => (
                                <div key={hasil.id} className="p-4 space-y-3">
                                    {/* Header TPS & Badge Status */}
                                    <div className="flex items-start justify-between gap-2">
                                        <div>
                                            <div className="font-bold text-sm text-neutral-900 dark:text-white">
                                                TPS {hasil.tps.nomor_tps}
                                            </div>
                                            <div className="text-xs text-neutral-500">
                                                Desa {hasil.tps.desa.nama}, Kec. {hasil.tps.desa.parent?.nama}
                                            </div>
                                        </div>
                                        <span
                                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider flex-shrink-0 ${
                                                hasil.status === 'terverifikasi'
                                                    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400'
                                                    : hasil.status === 'dikirim'
                                                    ? 'bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:text-blue-400'
                                                    : hasil.status === 'ditolak'
                                                    ? 'bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-400'
                                                    : 'bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400'
                                            }`}
                                        >
                                            {hasil.status}
                                        </span>
                                    </div>

                                    {/* Info Saksi */}
                                    <div className="flex items-center justify-between text-xs text-neutral-600 dark:text-neutral-400 bg-neutral-50 dark:bg-neutral-800/40 p-2.5 rounded-xl">
                                        <span className="font-semibold text-neutral-900 dark:text-white">{hasil.saksi.name}</span>
                                        <span className="font-mono text-[11px] text-neutral-500">{hasil.saksi.phone_number}</span>
                                    </div>

                                    {/* Rincian Angka Suara 3 Kolom */}
                                    <div className="grid grid-cols-3 gap-2 text-center p-2.5 rounded-xl bg-neutral-50 dark:bg-neutral-800/40 text-xs">
                                        <div>
                                            <span className="text-[10px] text-neutral-400 uppercase tracking-wider block">Suara Sah</span>
                                            <span className="font-bold font-mono text-emerald-600 dark:text-emerald-400 text-sm">{hasil.suara_sah}</span>
                                        </div>
                                        <div>
                                            <span className="text-[10px] text-neutral-400 uppercase tracking-wider block">Tdk Sah</span>
                                            <span className="font-bold font-mono text-neutral-500 text-sm">{hasil.suara_tidak_sah}</span>
                                        </div>
                                        <div>
                                            <span className="text-[10px] text-neutral-400 uppercase tracking-wider block">Pengguna</span>
                                            <span className="font-bold font-mono text-neutral-900 dark:text-white text-sm">
                                                {hasil.total_pengguna_hak_pilih}/{hasil.tps.total_dpt}
                                            </span>
                                        </div>
                                    </div>

                                    {/* Action Buttons */}
                                    <div className="grid grid-cols-3 gap-2 pt-1">
                                        <button
                                            type="button"
                                            onClick={() => openDetail(hasil)}
                                            className="min-h-[40px] px-2 py-2 rounded-xl border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-300 text-xs font-semibold flex items-center justify-center gap-1 transition"
                                        >
                                            <Eye className="w-3.5 h-3.5" />
                                            <span>Detail</span>
                                        </button>

                                        {hasil.status !== 'terverifikasi' ? (
                                            <button
                                                type="button"
                                                onClick={() => handleSetujui(hasil)}
                                                className="min-h-[40px] px-2 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] text-white text-xs font-bold flex items-center justify-center gap-1 shadow-xs transition"
                                            >
                                                <Check className="w-3.5 h-3.5" />
                                                <span>Setujui</span>
                                            </button>
                                        ) : (
                                            <div className="min-h-[40px] flex items-center justify-center text-[11px] text-emerald-600 font-bold">
                                                ✓ Sah
                                            </div>
                                        )}

                                        {hasil.status !== 'ditolak' ? (
                                            <button
                                                type="button"
                                                onClick={() => openRejectModal(hasil.id)}
                                                className="min-h-[40px] px-2 py-2 rounded-xl bg-red-600 hover:bg-red-700 active:scale-[0.98] text-white text-xs font-bold flex items-center justify-center gap-1 shadow-xs transition"
                                            >
                                                <X className="w-3.5 h-3.5" />
                                                <span>Tolak</span>
                                            </button>
                                        ) : (
                                            <div className="min-h-[40px] flex items-center justify-center text-[11px] text-red-600 font-bold">
                                                ✕ Ditolak
                                            </div>
                                        )}
                                    </div>
                                </div>
                            ))
                        )}
                    </div>

                    {/* Tampilan Desktop Table (>= 640px) */}
                    <div className="hidden sm:block overflow-x-auto">
                        <table className="w-full text-left text-xs">
                            <thead className="bg-neutral-50 dark:bg-neutral-800/60 text-neutral-500 uppercase tracking-wider font-semibold border-b border-neutral-200 dark:border-neutral-800">
                                <tr>
                                    <th className="px-4 py-3.5">Wilayah & TPS</th>
                                    <th className="px-4 py-3.5">Saksi Pengirim</th>
                                    <th className="px-4 py-3.5 text-center">Suara Sah</th>
                                    <th className="px-4 py-3.5 text-center">Suara Tidak Sah</th>
                                    <th className="px-4 py-3.5 text-center">Total Pemilih</th>
                                    <th className="px-4 py-3.5 text-center">Foto C1</th>
                                    <th className="px-4 py-3.5 text-center">Status</th>
                                    <th className="px-4 py-3.5 text-right">Aksi Verifikasi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800/60 font-medium">
                                {hasilList.data.length === 0 ? (
                                    <tr>
                                        <td colSpan={8} className="px-4 py-12 text-center text-neutral-400">
                                            Tidak ada data formulir C1 dengan filter yang dipilih.
                                        </td>
                                    </tr>
                                ) : (
                                    hasilList.data.map((hasil) => (
                                        <tr key={hasil.id} className="hover:bg-neutral-50/50 dark:hover:bg-neutral-800/30 transition">
                                            <td className="px-4 py-3">
                                                <div className="font-bold text-neutral-900 dark:text-white">
                                                    TPS {hasil.tps.nomor_tps}
                                                </div>
                                                <div className="text-[11px] text-neutral-500">
                                                    Desa {hasil.tps.desa.nama}, Kec. {hasil.tps.desa.parent?.nama}
                                                </div>
                                            </td>
                                            <td className="px-4 py-3">
                                                <div className="text-neutral-800 dark:text-neutral-200 font-semibold">
                                                    {hasil.saksi.name}
                                                </div>
                                                <div className="text-[11px] text-neutral-400 font-mono">
                                                    {hasil.saksi.phone_number}
                                                </div>
                                            </td>
                                            <td className="px-4 py-3 text-center font-bold font-mono text-emerald-600">
                                                {hasil.suara_sah}
                                            </td>
                                            <td className="px-4 py-3 text-center font-bold font-mono text-neutral-500">
                                                {hasil.suara_tidak_sah}
                                            </td>
                                            <td className="px-4 py-3 text-center font-bold font-mono text-neutral-900 dark:text-white">
                                                {hasil.total_pengguna_hak_pilih} / {hasil.tps.total_dpt}
                                            </td>
                                            <td className="px-4 py-3 text-center">
                                                {hasil.foto_c1_url ? (
                                                    <button
                                                        onClick={() => openDetail(hasil)}
                                                        className="px-2 py-1 rounded-lg bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-300 text-[11px] inline-flex items-center gap-1"
                                                    >
                                                        <Eye className="w-3.5 h-3.5" />
                                                        Lihat
                                                    </button>
                                                ) : (
                                                    <span className="text-neutral-400 text-[11px]">N/A</span>
                                                )}
                                            </td>
                                            <td className="px-4 py-3 text-center">
                                                <span
                                                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                                                        hasil.status === 'terverifikasi'
                                                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400'
                                                            : hasil.status === 'dikirim'
                                                            ? 'bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:text-blue-400'
                                                            : hasil.status === 'ditolak'
                                                            ? 'bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-400'
                                                            : 'bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400'
                                                    }`}
                                                >
                                                    {hasil.status}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3 text-right">
                                                <div className="flex items-center justify-end gap-1.5">
                                                    <button
                                                        onClick={() => openDetail(hasil)}
                                                        className="p-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-600 dark:text-neutral-400"
                                                        title="Buka Lembar Verifikasi Detail"
                                                    >
                                                        <FileText className="w-4 h-4" />
                                                    </button>

                                                    {hasil.status !== 'terverifikasi' && (
                                                        <button
                                                            onClick={() => handleSetujui(hasil)}
                                                            className="p-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs"
                                                            title="Setujui C1 Ini"
                                                        >
                                                            <Check className="w-4 h-4" />
                                                        </button>
                                                    )}

                                                    {hasil.status !== 'ditolak' && (
                                                        <button
                                                            onClick={() => openRejectModal(hasil.id)}
                                                            className="p-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white shadow-xs"
                                                            title="Tolak & Minta Revisi"
                                                        >
                                                            <X className="w-4 h-4" />
                                                        </button>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>

                    {hasilList.links && (
                        <div className="p-4 border-t border-neutral-200 dark:border-neutral-800">
                            <Pagination links={hasilList.links} />
                        </div>
                    )}
                </div>

                {/* MODAL DETAIL DOKUMEN & RINCIAN SUARA PARTAI */}
                {isDetailOpen && selectedHasil && (
                    <div className="fixed inset-0 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 z-50 overflow-y-auto">
                        <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-3xl max-w-4xl w-full p-6 space-y-6 max-h-[90vh] overflow-y-auto shadow-2xl">
                            <div className="flex items-center justify-between border-b border-neutral-100 dark:border-neutral-800 pb-4">
                                <div>
                                    <h3 className="font-bold text-lg text-neutral-900 dark:text-white">
                                        Lembar Verifikasi TPS {selectedHasil.tps.nomor_tps} - Desa {selectedHasil.tps.desa.nama}
                                    </h3>
                                    <p className="text-xs text-neutral-500">
                                        Kec. {selectedHasil.tps.desa.parent?.nama} &bull; Saksi: {selectedHasil.saksi.name} ({selectedHasil.saksi.phone_number})
                                    </p>
                                </div>
                                <button
                                    onClick={() => setIsDetailOpen(false)}
                                    className="p-2 text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200 rounded-full hover:bg-neutral-100 dark:hover:bg-neutral-800"
                                >
                                    <X className="w-5 h-5" />
                                </button>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                {/* Foto Dokumen Plano */}
                                <div>
                                    <h4 className="text-xs font-bold text-neutral-500 uppercase tracking-wider mb-2">
                                        Bukti Foto C1 Plano
                                    </h4>
                                    {selectedHasil.foto_c1_url ? (
                                        <div className="border border-neutral-200 dark:border-neutral-700 rounded-2xl overflow-hidden bg-neutral-950 aspect-3/4 flex items-center justify-center">
                                            <img
                                                src={selectedHasil.foto_c1_url}
                                                alt="Foto C1 Plano"
                                                className="max-h-full max-w-full object-contain"
                                            />
                                        </div>
                                    ) : (
                                        <div className="border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-neutral-100 dark:bg-neutral-800/40 aspect-3/4 flex flex-col items-center justify-center text-neutral-400 text-xs">
                                            <FileText className="w-8 h-8 mb-2 opacity-50" />
                                            <span>Tidak ada lampiran foto C1</span>
                                        </div>
                                    )}
                                </div>

                                {/* Ringkasan Angka & Suara Per Partai */}
                                <div className="space-y-4">
                                    <div className="p-4 rounded-2xl bg-neutral-50 dark:bg-neutral-800/50 border border-neutral-200 dark:border-neutral-700/60 space-y-2 text-xs">
                                        <div className="flex justify-between">
                                            <span className="text-neutral-500">Total Pengguna Hak Pilih:</span>
                                            <span className="font-bold font-mono">{selectedHasil.total_pengguna_hak_pilih}</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-neutral-500">Suara Sah:</span>
                                            <span className="font-bold font-mono text-emerald-600">{selectedHasil.suara_sah}</span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-neutral-500">Suara Tidak Sah:</span>
                                            <span className="font-bold font-mono text-red-500">{selectedHasil.suara_tidak_sah}</span>
                                        </div>
                                        <div className="flex justify-between pt-1 border-t border-neutral-200 dark:border-neutral-700">
                                            <span className="text-neutral-500">Total DPT TPS:</span>
                                            <span className="font-bold font-mono">{selectedHasil.tps.total_dpt}</span>
                                        </div>
                                    </div>

                                    <div>
                                        <h4 className="text-xs font-bold text-neutral-500 uppercase tracking-wider mb-2">
                                            Perolehan Suara Partai
                                        </h4>
                                        <div className="max-h-56 overflow-y-auto space-y-1.5 pr-1">
                                            {selectedHasil.suara_partai?.map((sp) => (
                                                <div
                                                    key={sp.id}
                                                    className={`p-2 rounded-xl border flex items-center justify-between text-xs ${
                                                        sp.partai.is_pks
                                                            ? 'bg-orange-50/50 dark:bg-orange-950/20 border-orange-300 dark:border-orange-800 font-bold'
                                                            : 'bg-white dark:bg-neutral-800/40 border-neutral-200 dark:border-neutral-700/60'
                                                    }`}
                                                >
                                                    <div className="flex items-center gap-2">
                                                        <span
                                                            className="w-5 h-5 rounded-md text-[10px] font-bold text-white flex items-center justify-center"
                                                            style={{ backgroundColor: sp.partai.warna_hex || '#4b5563' }}
                                                        >
                                                            {sp.partai.nomor_urut}
                                                        </span>
                                                        <span className="text-neutral-800 dark:text-neutral-200">
                                                            {sp.partai.singkatan || sp.partai.nama_partai}
                                                        </span>
                                                    </div>
                                                    <span className="font-mono font-bold">{sp.jumlah_suara}</span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Tombol Aksi Verifikasi di Modal */}
                            <div className="flex items-center justify-end gap-3 pt-4 border-t border-neutral-100 dark:border-neutral-800">
                                <button
                                    type="button"
                                    onClick={() => openRejectModal(selectedHasil.id)}
                                    className="px-4 py-2.5 rounded-xl border border-red-300 text-red-600 hover:bg-red-50 dark:border-red-900/50 dark:text-red-400 dark:hover:bg-red-950/20 text-xs font-semibold"
                                >
                                    Tolak & Minta Perbaikan
                                </button>
                                <button
                                    type="button"
                                    onClick={() => handleSetujui(selectedHasil)}
                                    className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-sm"
                                >
                                    Setujui & Verifikasi Form C1
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {/* MODAL SETUJUI / KONFIRMASI PERSETUJUAN C1 */}
                {approveTarget && (
                    <div className="fixed inset-0 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 z-50">
                        <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl">
                            <h3 className="font-bold text-base text-neutral-900 dark:text-white flex items-center gap-2">
                                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                                Konfirmasi Persetujuan C1 Plano
                            </h3>
                            <p className="text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed">
                                Apakah Anda yakin data angka dan foto formulir C1 untuk{' '}
                                <strong className="text-neutral-900 dark:text-white">
                                    TPS {approveTarget.tps.nomor_tps} Desa {approveTarget.tps.desa.nama}
                                </strong>{' '}
                                sudah valid dan sesuai?
                            </p>
                            <div className="p-3 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/40 rounded-xl text-[11px] text-emerald-800 dark:text-emerald-300">
                                Setelah disetujui, hasil perolehan suara TPS ini akan resmi tercatat dan masuk ke dalam rekapitulasi hitung cepat (Quick Count).
                            </div>
                            <div className="flex items-center justify-end gap-2 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setApproveTarget(null)}
                                    disabled={isApproving}
                                    className="px-4 py-2 rounded-xl text-xs font-medium text-neutral-600 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition"
                                >
                                    Batal
                                </button>
                                <button
                                    type="button"
                                    onClick={submitApprove}
                                    disabled={isApproving}
                                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-sm transition disabled:opacity-50"
                                >
                                    {isApproving ? 'Menyetujui...' : 'Ya, Setujui Hasil C1'}
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {/* MODAL TOLAK / ALASAN PENOLAKAN */}
                {isRejectModalOpen && (
                    <div className="fixed inset-0 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 z-50">
                        <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl">
                            <h3 className="font-bold text-base text-neutral-900 dark:text-white flex items-center gap-2">
                                <AlertCircle className="w-5 h-5 text-red-600" />
                                Alasan Penolakan Formulir C1
                            </h3>
                            <p className="text-xs text-neutral-500">
                                Berikan catatan kepada saksi terkait alasan data C1 plano ini belum dapat disetujui.
                            </p>

                            <form onSubmit={submitReject} className="space-y-4">
                                <textarea
                                    value={rejectForm.data.catatan_verifikasi}
                                    onChange={(e) => rejectForm.setData('catatan_verifikasi', e.target.value)}
                                    rows={3}
                                    placeholder="Contoh: Foto C1 buram pada baris perolehan suara PKS, harap foto ulang lebih dekat."
                                    className="w-full px-4 py-2.5 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-sm focus:ring-2 focus:ring-orange-500"
                                    required
                                />
                                {rejectForm.errors.catatan_verifikasi && (
                                    <p className="text-xs text-red-500">{rejectForm.errors.catatan_verifikasi}</p>
                                )}

                                <div className="flex items-center justify-end gap-2 pt-2">
                                    <button
                                        type="button"
                                        onClick={() => setIsRejectModalOpen(false)}
                                        className="px-4 py-2 rounded-xl text-xs font-medium text-neutral-600 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                                    >
                                        Batal
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={rejectForm.processing}
                                        className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold shadow-sm"
                                    >
                                        Konfirmasi Penolakan
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}
            </div>
        </AuthenticatedLayout>
    );
}
