import React, { useMemo } from 'react';
import { Vote, Plus, Check, Edit2, Trash2 } from 'lucide-react';
import SearchableSelect from '@/Components/SearchableSelect';
import { Wilayah, TPS } from '@/types/master';

interface TpsTabProps {
    kecamatanList: Wilayah[];
    selectedKecId: string;
    selectedDesaId: string;
    onKecamatanChange: (kecId: string) => void;
    onDesaChange: (desaId: string) => void;
    tpsList: TPS[];
    isAdminKabupaten: boolean;
    isLocked: boolean;
    onAddTps: () => void;
    onEditTps: (tps: TPS) => void;
    onDeleteTps: (tps: TPS) => void;
}

export default function TpsTab({
    kecamatanList,
    selectedKecId,
    selectedDesaId,
    onKecamatanChange,
    onDesaChange,
    tpsList,
    isAdminKabupaten,
    isLocked,
    onAddTps,
    onEditTps,
    onDeleteTps,
}: TpsTabProps) {
    const activeKecamatan = useMemo(() => {
        return kecamatanList.find((k) => k.id === selectedKecId) || null;
    }, [kecamatanList, selectedKecId]);

    const activeDesaList = useMemo(() => {
        return activeKecamatan?.children || [];
    }, [activeKecamatan]);

    const activeDesa = useMemo(() => {
        return activeDesaList.find((d) => d.id === selectedDesaId) || null;
    }, [activeDesaList, selectedDesaId]);

    return (
        <div className="space-y-4">
            {/* Cascading Filter Bar: Pilih Kecamatan lalu Pilih Desa */}
            <div className="p-4 rounded-2xl bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 flex flex-col lg:flex-row lg:items-center justify-between gap-3.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 flex-1">
                    {/* 1. Pilih Kecamatan */}
                    <div>
                        <label className="block text-[11px] font-bold text-neutral-500 uppercase tracking-wider mb-1">
                            1. Pilih Kecamatan:
                        </label>
                        <SearchableSelect
                            value={selectedKecId}
                            onChange={(val) => onKecamatanChange(val)}
                            placeholder="-- Pilih Kecamatan --"
                            searchPlaceholder="Cari kecamatan..."
                            options={[
                                { value: '', label: '-- Pilih Kecamatan --' },
                                ...kecamatanList.map((k) => ({
                                    value: k.id,
                                    label: `Kec. ${k.nama}`,
                                })),
                            ]}
                        />
                    </div>

                    {/* 2. Pilih Desa (Terkunci & Terfilter hanya desa di kecamatan tersebut) */}
                    <div>
                        <label className="block text-[11px] font-bold text-neutral-500 uppercase tracking-wider mb-1">
                            2. Pilih Desa / Kelurahan:
                        </label>
                        <SearchableSelect
                            value={selectedDesaId}
                            onChange={(val) => onDesaChange(val)}
                            disabled={!selectedKecId}
                            placeholder={
                                !selectedKecId
                                    ? '-- Pilih Kecamatan Terlebih Dahulu --'
                                    : '-- Pilih Desa / Kelurahan --'
                            }
                            searchPlaceholder="Cari desa / kelurahan..."
                            options={[
                                {
                                    value: '',
                                    label: !selectedKecId
                                        ? '-- Pilih Kecamatan Terlebih Dahulu --'
                                        : '-- Pilih Desa / Kelurahan --',
                                },
                                ...activeDesaList.map((d) => ({
                                    value: d.id,
                                    label: `${d.nama} (${d.tps_count || 0} TPS)`,
                                })),
                            ]}
                        />
                    </div>
                </div>

                {/* Tombol Tambah TPS: Terkunci jika Desa belum dipilih */}
                {!isLocked && (
                    <div className="flex items-end shrink-0">
                        <button
                            type="button"
                            onClick={onAddTps}
                            disabled={!selectedDesaId}
                            className="w-full sm:w-auto px-4 py-2 bg-orange-600 hover:bg-orange-500 text-white text-xs font-bold rounded-xl transition flex items-center justify-center gap-1.5 shadow-sm disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                            title={!selectedDesaId ? 'Pilih Kecamatan dan Desa terlebih dahulu' : 'Tambah TPS di desa ini'}
                        >
                            <Plus className="w-3.5 h-3.5" />
                            <span>
                                {selectedDesaId ? `Tambah TPS di Desa ${activeDesa?.nama}` : 'Tambah TPS'}
                            </span>
                        </button>
                    </div>
                )}
            </div>

            {/* Kondisi 1: Belum Lengkap Memilih Kecamatan & Desa */}
            {!selectedDesaId ? (
                <div className="py-12 px-4 text-center border-2 border-dashed border-neutral-200 dark:border-neutral-800 rounded-2xl space-y-3">
                    <div className="w-12 h-12 rounded-2xl bg-orange-500/10 text-orange-600 flex items-center justify-center mx-auto">
                        <Vote className="w-6 h-6" />
                    </div>
                    <h4 className="font-bold text-sm text-neutral-800 dark:text-neutral-200">
                        Pilih Kecamatan & Desa Terlebih Dahulu
                    </h4>
                    <p className="text-xs text-neutral-400 max-w-md mx-auto">
                        Setiap TPS terikat secara mutlak dengan nama desa induknya. Silakan pilih Kecamatan dan Desa pada filter di atas untuk melihat, mengelola, atau menambah daftar TPS.
                    </p>
                </div>
            ) : (
                /* Kondisi 2: Desa Sudah Dipilih */
                <div className="space-y-3">
                    <div className="flex items-center justify-between px-1">
                        <span className="text-xs font-semibold text-neutral-500">
                            Daftar TPS di <strong className="text-neutral-800 dark:text-neutral-200">Desa {activeDesa?.nama}</strong>, Kec. {activeKecamatan?.nama}:
                        </span>
                        <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400">
                            {tpsList.length} TPS Terdaftar
                        </span>
                    </div>

                    {tpsList.length === 0 ? (
                        <div className="py-12 text-center border border-neutral-200 dark:border-neutral-800 rounded-2xl bg-neutral-50/50 dark:bg-neutral-950/50 space-y-2">
                            <p className="text-xs text-neutral-400">Belum ada TPS terdaftar di Desa {activeDesa?.nama}.</p>
                            {!isLocked && (
                                <button
                                    type="button"
                                    onClick={onAddTps}
                                    className="text-xs font-bold text-orange-600 hover:underline cursor-pointer"
                                >
                                    + Tambah TPS Pertama Sekarang
                                </button>
                            )}
                        </div>
                    ) : (
                        <div className="overflow-x-auto border border-neutral-200 dark:border-neutral-800 rounded-2xl">
                            <table className="w-full text-left text-xs">
                                <thead className="bg-neutral-50 dark:bg-neutral-950/80 text-neutral-500 border-b border-neutral-200 dark:border-neutral-800 font-semibold">
                                    <tr>
                                        <th className="py-3 px-4">Nomor TPS</th>
                                        <th className="py-3 px-4">Total DPT</th>
                                        <th className="py-3 px-4">Rincian L / P</th>
                                        <th className="py-3 px-4">Titik Koordinat GPS</th>
                                        <th className="py-3 px-4">Saksi Bertugas</th>
                                        {!isLocked && (
                                            <th className="py-3 px-4 text-right">Aksi</th>
                                        )}
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800 font-medium">
                                    {tpsList.map((tps) => (
                                        <tr key={tps.id} className="hover:bg-neutral-50/50 dark:hover:bg-neutral-800/20 transition">
                                            <td className="py-3 px-4">
                                                <span className="font-bold text-sm text-neutral-900 dark:text-white">
                                                    TPS {String(tps.nomor_tps).padStart(2, '0')}
                                                </span>
                                            </td>
                                            <td className="py-3 px-4 font-bold text-orange-600 dark:text-orange-400 font-mono">
                                                {tps.total_dpt} DPT
                                            </td>
                                            <td className="py-3 px-4 text-neutral-500 text-[11px] font-mono">
                                                L: {tps.dpt_l} | P: {tps.dpt_p}
                                            </td>
                                            <td className="py-3 px-4">
                                                {tps.latitude && tps.longitude ? (
                                                    <div className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-mono text-[10px]">
                                                        <Check className="w-3.5 h-3.5 shrink-0" />
                                                        <span>{tps.latitude}, {tps.longitude}</span>
                                                    </div>
                                                ) : (
                                                    <span className="text-[10px] text-neutral-400 italic">
                                                        Tanpa Koordinat GPS
                                                    </span>
                                                )}
                                            </td>
                                            <td className="py-3 px-4">
                                                {tps.saksi_utama ? (
                                                    <span className="font-semibold text-neutral-900 dark:text-white">
                                                        {tps.saksi_utama.name}
                                                    </span>
                                                ) : (
                                                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-neutral-100 dark:bg-neutral-800 text-neutral-400">
                                                        Belum Ada Saksi
                                                    </span>
                                                )}
                                            </td>
                                            {!isLocked && (
                                                <td className="py-3 px-4 text-right">
                                                    <div className="flex items-center justify-end gap-1">
                                                        <button
                                                            type="button"
                                                            onClick={() => onEditTps(tps)}
                                                            className="p-1.5 rounded-lg text-neutral-400 hover:text-orange-600 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition cursor-pointer"
                                                            title="Edit Data TPS"
                                                        >
                                                            <Edit2 className="w-3.5 h-3.5" />
                                                        </button>
                                                        {isAdminKabupaten && (
                                                            <button
                                                                type="button"
                                                                onClick={() => onDeleteTps(tps)}
                                                                className="p-1.5 rounded-lg text-neutral-400 hover:text-rose-500 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition cursor-pointer"
                                                                title="Hapus TPS"
                                                            >
                                                                <Trash2 className="w-3.5 h-3.5" />
                                                            </button>
                                                        )}
                                                    </div>
                                                </td>
                                            )}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
