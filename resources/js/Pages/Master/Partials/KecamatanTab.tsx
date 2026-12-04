import React, { useState, useMemo } from 'react';
import { Search, Plus, ChevronRight, ArrowRightLeft, Edit2, Trash2 } from 'lucide-react';
import { Wilayah, Dapil } from '@/types/master';

interface KecamatanTabProps {
    kecamatanList: Wilayah[];
    dapilList: Dapil[];
    isAdminKabupaten: boolean;
    isLocked: boolean;
    onAddKecamatan: () => void;
    onEditKecamatan: (kec: Wilayah) => void;
    onAssignDapil: (kec: Wilayah) => void;
    onDeleteKecamatan: (kec: Wilayah) => void;
    onJumpToDesa: (kecId: string) => void;
}

export default function KecamatanTab({
    kecamatanList,
    dapilList,
    isAdminKabupaten,
    isLocked,
    onAddKecamatan,
    onEditKecamatan,
    onAssignDapil,
    onDeleteKecamatan,
    onJumpToDesa,
}: KecamatanTabProps) {
    const [searchKec, setSearchKec] = useState('');

    const filteredKecamatans = useMemo(() => {
        if (!searchKec.trim()) return kecamatanList;
        const q = searchKec.toLowerCase().trim();
        return kecamatanList.filter(
            (k) => k.nama.toLowerCase().includes(q) || k.id.toLowerCase().includes(q)
        );
    }, [kecamatanList, searchKec]);

    return (
        <div className="space-y-4">
            {/* Toolbar Pencarian & Tambah */}
            <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3">
                <div className="relative flex-1 max-w-sm">
                    <Search className="w-4 h-4 absolute left-3 top-2.5 text-neutral-400" />
                    <input
                        type="text"
                        value={searchKec}
                        onChange={(e) => setSearchKec(e.target.value)}
                        placeholder="Cari kecamatan atau kode..."
                        className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-950 text-neutral-900 dark:text-white focus:ring-2 focus:ring-orange-500"
                    />
                </div>

                {isAdminKabupaten && !isLocked && (
                    <button
                        type="button"
                        onClick={onAddKecamatan}
                        className="px-3.5 py-2 bg-orange-600 hover:bg-orange-500 text-white text-xs font-bold rounded-xl transition flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
                    >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Tambah Kecamatan Baru</span>
                    </button>
                )}
            </div>

            {/* Tabel Daftar Kecamatan */}
            <div className="overflow-x-auto border border-neutral-200 dark:border-neutral-800 rounded-2xl">
                <table className="w-full text-left text-xs">
                    <thead className="bg-neutral-50 dark:bg-neutral-950/80 text-neutral-500 border-b border-neutral-200 dark:border-neutral-800 font-semibold">
                        <tr>
                            <th className="py-3 px-4">Kode Wilayah</th>
                            <th className="py-3 px-4">Nama Kecamatan</th>
                            <th className="py-3 px-4">Dapil Induk</th>
                            <th className="py-3 px-4">Jumlah Desa</th>
                            <th className="py-3 px-4 text-center">Aksi Cepat</th>
                            {isAdminKabupaten && !isLocked && (
                                <th className="py-3 px-4 text-right">Kelola</th>
                            )}
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800 font-medium">
                        {filteredKecamatans.length === 0 ? (
                            <tr>
                                <td colSpan={6} className="py-8 text-center text-neutral-400">
                                    Tidak ditemukan data kecamatan.
                                </td>
                            </tr>
                        ) : (
                            filteredKecamatans.map((kec) => {
                                const dapilObj = dapilList.find((d) => d.id === kec.dapil_id);
                                const desaCount = kec.children?.length || 0;

                                return (
                                    <tr key={kec.id} className="hover:bg-neutral-50/50 dark:hover:bg-neutral-800/20 transition">
                                        <td className="py-3 px-4 font-mono text-neutral-500">{kec.id}</td>
                                        <td className="py-3 px-4 font-bold text-neutral-900 dark:text-white">
                                            {kec.nama}
                                        </td>
                                        <td className="py-3 px-4">
                                            <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-orange-100 dark:bg-orange-950/60 text-orange-700 dark:text-orange-300">
                                                {dapilObj ? dapilObj.nama : 'Tanpa Dapil'}
                                            </span>
                                        </td>
                                        <td className="py-3 px-4 text-neutral-600 dark:text-neutral-300 font-semibold">
                                            {desaCount} Desa / Kel.
                                        </td>
                                        <td className="py-3 px-4 text-center">
                                            <button
                                                type="button"
                                                onClick={() => onJumpToDesa(kec.id)}
                                                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-orange-600 hover:text-orange-700 bg-orange-50 hover:bg-orange-100 dark:bg-orange-950/40 dark:hover:bg-orange-950/70 rounded-lg transition cursor-pointer"
                                            >
                                                <span>Kelola Desa</span>
                                                <ChevronRight className="w-3.5 h-3.5" />
                                            </button>
                                        </td>
                                        {isAdminKabupaten && !isLocked && (
                                            <td className="py-3 px-4 text-right">
                                                <div className="flex items-center justify-end gap-1">
                                                    <button
                                                        type="button"
                                                        onClick={() => onAssignDapil(kec)}
                                                        className="p-1.5 rounded-lg text-neutral-400 hover:text-orange-600 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition cursor-pointer"
                                                        title="Pindahkan ke Dapil lain"
                                                    >
                                                        <ArrowRightLeft className="w-3.5 h-3.5" />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => onEditKecamatan(kec)}
                                                        className="p-1.5 rounded-lg text-neutral-400 hover:text-orange-600 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition cursor-pointer"
                                                        title="Edit Nama Kecamatan"
                                                    >
                                                        <Edit2 className="w-3.5 h-3.5" />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => onDeleteKecamatan(kec)}
                                                        className="p-1.5 rounded-lg text-neutral-400 hover:text-rose-500 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition cursor-pointer"
                                                        title="Hapus Kecamatan"
                                                    >
                                                        <Trash2 className="w-3.5 h-3.5" />
                                                    </button>
                                                </div>
                                            </td>
                                        )}
                                    </tr>
                                );
                            })
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
