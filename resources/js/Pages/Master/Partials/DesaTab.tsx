import React, { useState, useMemo } from 'react';
import { Building2, Plus, Search, ChevronRight, Edit2, Trash2 } from 'lucide-react';
import SearchableSelect from '@/Components/SearchableSelect';
import { Wilayah } from '@/types/master';

interface DesaTabProps {
    kecamatanList: Wilayah[];
    selectedKecId: string;
    onKecamatanChange: (kecId: string) => void;
    isAdminKabupaten: boolean;
    isLocked: boolean;
    onAddDesa: () => void;
    onEditDesa: (desa: Wilayah) => void;
    onDeleteDesa: (desa: Wilayah) => void;
    onJumpToTps: (kecId: string, desaId: string) => void;
}

export default function DesaTab({
    kecamatanList,
    selectedKecId,
    onKecamatanChange,
    isAdminKabupaten,
    isLocked,
    onAddDesa,
    onEditDesa,
    onDeleteDesa,
    onJumpToTps,
}: DesaTabProps) {
    const [searchDesa, setSearchDesa] = useState('');

    const activeKecamatan = useMemo(() => {
        return kecamatanList.find((k) => k.id === selectedKecId) || null;
    }, [kecamatanList, selectedKecId]);

    const activeDesaList = useMemo(() => {
        return activeKecamatan?.children || [];
    }, [activeKecamatan]);

    const filteredDesas = useMemo(() => {
        if (!searchDesa.trim()) return activeDesaList;
        const q = searchDesa.toLowerCase().trim();
        return activeDesaList.filter(
            (d) => d.nama.toLowerCase().includes(q) || d.id.toLowerCase().includes(q)
        );
    }, [activeDesaList, searchDesa]);

    return (
        <div className="space-y-4">
            {/* Filter Bar: Wajib Pilih Kecamatan */}
            <div className="p-4 rounded-2xl bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 flex-1">
                    <label className="text-xs font-bold text-neutral-700 dark:text-neutral-300 flex items-center gap-1.5 shrink-0">
                        <Building2 className="w-4 h-4 text-orange-600" />
                        <span>Pilih Kecamatan Induk:</span>
                    </label>
                    <SearchableSelect
                        value={selectedKecId}
                        onChange={(val) => onKecamatanChange(val)}
                        placeholder="-- Pilih Kecamatan Terlebih Dahulu --"
                        searchPlaceholder="Cari kecamatan..."
                        className="w-full sm:w-72"
                        options={[
                            { value: '', label: '-- Pilih Kecamatan Terlebih Dahulu --' },
                            ...kecamatanList.map((k) => ({
                                value: k.id,
                                label: `Kec. ${k.nama} (${k.id})`,
                            })),
                        ]}
                    />
                </div>

                {/* Tombol Tambah Desa: Terkunci jika Kecamatan belum dipilih */}
                {isAdminKabupaten && !isLocked && (
                    <button
                        type="button"
                        onClick={onAddDesa}
                        disabled={!selectedKecId}
                        className="px-4 py-2 bg-orange-600 hover:bg-orange-500 text-white text-xs font-bold rounded-xl transition flex items-center justify-center gap-1.5 shadow-sm disabled:opacity-40 disabled:cursor-not-allowed shrink-0 cursor-pointer"
                        title={!selectedKecId ? 'Pilih Kecamatan terlebih dahulu untuk menambah desa' : 'Tambah Desa di Kecamatan ini'}
                    >
                        <Plus className="w-3.5 h-3.5" />
                        <span>
                            {selectedKecId ? `Tambah Desa di Kec. ${activeKecamatan?.nama}` : 'Tambah Desa'}
                        </span>
                    </button>
                )}
            </div>

            {/* Kondisi 1: Belum Memilih Kecamatan */}
            {!selectedKecId ? (
                <div className="py-12 px-4 text-center border-2 border-dashed border-neutral-200 dark:border-neutral-800 rounded-2xl space-y-3">
                    <div className="w-12 h-12 rounded-2xl bg-orange-500/10 text-orange-600 flex items-center justify-center mx-auto">
                        <Building2 className="w-6 h-6" />
                    </div>
                    <h4 className="font-bold text-sm text-neutral-800 dark:text-neutral-200">
                        Pilih Kecamatan Terlebih Dahulu
                    </h4>
                    <p className="text-xs text-neutral-400 max-w-md mx-auto">
                        Untuk menjaga hierarki wilayah dan penataan Dapil, silakan pilih salah satu kecamatan pada dropdown di atas untuk menampilkan dan membuat data desa/kelurahan.
                    </p>
                </div>
            ) : (
                /* Kondisi 2: Kecamatan Sudah Dipilih */
                <div className="space-y-3">
                    {/* Info Header Wilayah */}
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 px-1">
                        <div className="flex items-center gap-2">
                            <span className="text-xs font-semibold text-neutral-500">
                                Daftar Desa di <strong className="text-neutral-800 dark:text-neutral-200">Kec. {activeKecamatan?.nama}</strong>:
                            </span>
                            <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400">
                                {activeDesaList.length} Desa Terdaftar
                            </span>
                        </div>

                        <div className="relative w-full sm:w-64">
                            <Search className="w-3.5 h-3.5 absolute left-3 top-2 text-neutral-400" />
                            <input
                                type="text"
                                value={searchDesa}
                                onChange={(e) => setSearchDesa(e.target.value)}
                                placeholder="Cari desa..."
                                className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl border border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-950 text-neutral-900 dark:text-white focus:ring-2 focus:ring-orange-500"
                            />
                        </div>
                    </div>

                    {/* Tabel Desa */}
                    <div className="overflow-x-auto border border-neutral-200 dark:border-neutral-800 rounded-2xl">
                        <table className="w-full text-left text-xs">
                            <thead className="bg-neutral-50 dark:bg-neutral-950/80 text-neutral-500 border-b border-neutral-200 dark:border-neutral-800 font-semibold">
                                <tr>
                                    <th className="py-3 px-4">Kode Desa</th>
                                    <th className="py-3 px-4">Nama Desa / Kelurahan</th>
                                    <th className="py-3 px-4">Jumlah TPS</th>
                                    <th className="py-3 px-4 text-center">Aksi Cepat</th>
                                    {isAdminKabupaten && !isLocked && (
                                        <th className="py-3 px-4 text-right">Kelola</th>
                                    )}
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800 font-medium">
                                {filteredDesas.length === 0 ? (
                                    <tr>
                                        <td colSpan={5} className="py-8 text-center text-neutral-400">
                                            Belum ada data desa terdaftar di Kecamatan {activeKecamatan?.nama}.
                                        </td>
                                    </tr>
                                ) : (
                                    filteredDesas.map((desa) => (
                                        <tr key={desa.id} className="hover:bg-neutral-50/50 dark:hover:bg-neutral-800/20 transition">
                                            <td className="py-3 px-4 font-mono text-neutral-500">{desa.id}</td>
                                            <td className="py-3 px-4 font-bold text-neutral-900 dark:text-white">
                                                {desa.nama}
                                            </td>
                                            <td className="py-3 px-4">
                                                <span className="font-semibold text-neutral-700 dark:text-neutral-300">
                                                    {desa.tps_count || 0} TPS
                                                </span>
                                            </td>
                                            <td className="py-3 px-4 text-center">
                                                <button
                                                    type="button"
                                                    onClick={() => onJumpToTps(selectedKecId, desa.id)}
                                                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-orange-600 hover:text-orange-700 bg-orange-50 hover:bg-orange-100 dark:bg-orange-950/40 dark:hover:bg-orange-950/70 rounded-lg transition cursor-pointer"
                                                >
                                                    <span>Kelola TPS</span>
                                                    <ChevronRight className="w-3.5 h-3.5" />
                                                </button>
                                            </td>
                                            {isAdminKabupaten && !isLocked && (
                                                <td className="py-3 px-4 text-right">
                                                    <div className="flex items-center justify-end gap-1">
                                                        <button
                                                            type="button"
                                                            onClick={() => onEditDesa(desa)}
                                                            className="p-1.5 rounded-lg text-neutral-400 hover:text-orange-600 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition cursor-pointer"
                                                            title="Edit Nama Desa"
                                                        >
                                                            <Edit2 className="w-3.5 h-3.5" />
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => onDeleteDesa(desa)}
                                                            className="p-1.5 rounded-lg text-neutral-400 hover:text-rose-500 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition cursor-pointer"
                                                            title="Hapus Desa"
                                                        >
                                                            <Trash2 className="w-3.5 h-3.5" />
                                                        </button>
                                                    </div>
                                                </td>
                                            )}
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    );
}
