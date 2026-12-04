import React from 'react';
import { Layers, Plus, Edit2, Building2, MapPin } from 'lucide-react';
import { Dapil } from '@/types/master';

interface DapilCardsSectionProps {
    dapilList: Dapil[];
    isAdminKabupaten: boolean;
    isLocked: boolean;
    onAddDapil: () => void;
    onEditDapil: (dapil: Dapil) => void;
}

export default function DapilCardsSection({
    dapilList,
    isAdminKabupaten,
    isLocked,
    onAddDapil,
    onEditDapil,
}: DapilCardsSectionProps) {
    return (
        <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-5 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-neutral-100 dark:border-neutral-800 pb-3">
                <div>
                    <h3 className="font-bold text-sm text-neutral-900 dark:text-white flex items-center gap-2">
                        <Layers className="w-4 h-4 text-orange-600" />
                        Penataan Daerah Pemilihan (Dapil) & Alokasi Kursi
                    </h3>
                    <p className="text-xs text-neutral-500 mt-0.5">
                        Aturan alokasi kursi dihitung dinamis pada rumus Sainte-Laguë (Ketentuan UU Pemilu: 3 s/d 12 kursi per Dapil).
                    </p>
                </div>
                {isAdminKabupaten && !isLocked && (
                    <button
                        type="button"
                        onClick={onAddDapil}
                        className="px-3 py-1.5 bg-orange-600 hover:bg-orange-500 text-white text-xs font-semibold rounded-xl transition flex items-center gap-1.5 shadow-sm shrink-0 cursor-pointer"
                    >
                        <Plus className="w-3.5 h-3.5" />
                        Tambah Dapil
                    </button>
                )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
                {dapilList.map((dapil) => (
                    <div 
                        key={dapil.id}
                        className="bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-4 flex flex-col justify-between hover:border-orange-500/40 transition shadow-xs"
                    >
                        <div>
                            <div className="flex items-center justify-between gap-1 mb-2.5">
                                <span className="font-bold text-xs sm:text-sm text-neutral-900 dark:text-white truncate">
                                    {dapil.nama}
                                </span>
                                {isAdminKabupaten && !isLocked && (
                                    <button
                                        type="button"
                                        onClick={() => onEditDapil(dapil)}
                                        className="p-1 text-neutral-400 hover:text-orange-500 hover:bg-neutral-200 dark:hover:bg-neutral-800 rounded-lg transition cursor-pointer"
                                        title="Edit Kursi / Nama Dapil"
                                    >
                                        <Edit2 className="w-3.5 h-3.5" />
                                    </button>
                                )}
                            </div>

                            <div className="flex items-baseline gap-1.5 mb-3.5">
                                <span className="text-2xl sm:text-3xl font-black text-orange-600 dark:text-orange-400 font-mono">
                                    {dapil.alokasi_kursi}
                                </span>
                                <span className="text-[11px] font-semibold text-neutral-500 uppercase tracking-wider">
                                    Kursi DPRD
                                </span>
                            </div>

                            <div className="pt-3 border-t border-neutral-200 dark:border-neutral-800/80 space-y-2 text-xs">
                                <div className="flex items-center justify-between text-neutral-600 dark:text-neutral-400">
                                    <span className="flex items-center gap-1.5">
                                        <Building2 className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
                                        <span>Kecamatan</span>
                                    </span>
                                    <span className="font-bold text-neutral-900 dark:text-white font-mono">
                                        {dapil.kecamatan_count ?? (dapil.kecamatan?.length || 0)}
                                    </span>
                                </div>

                                <div className="flex items-center justify-between text-neutral-600 dark:text-neutral-400">
                                    <span className="flex items-center gap-1.5">
                                        <MapPin className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
                                        <span>Desa / Kelurahan</span>
                                    </span>
                                    <span className="font-bold text-neutral-900 dark:text-white font-mono">
                                        {dapil.desa_count ?? 0}
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}
