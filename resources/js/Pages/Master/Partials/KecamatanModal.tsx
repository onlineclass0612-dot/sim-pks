import React, { useEffect } from 'react';
import { useForm } from '@inertiajs/react';
import BaseModal from '@/Components/BaseModal';
import { Building2 } from 'lucide-react';
import { Wilayah, Dapil } from '@/types/master';

interface KecamatanModalProps {
    isOpen: boolean;
    onClose: () => void;
    mode: 'add' | 'edit';
    kecamatan: Wilayah | null;
    dapilList: Dapil[];
}

export default function KecamatanModal({
    isOpen,
    onClose,
    mode,
    kecamatan,
    dapilList,
}: KecamatanModalProps) {
    const { data, setData, post, processing, errors, reset } = useForm({
        id: '',
        nama: '',
        dapil_id: dapilList[0]?.id ? String(dapilList[0].id) : '',
    });

    useEffect(() => {
        if (isOpen) {
            if (mode === 'edit' && kecamatan) {
                setData({
                    id: kecamatan.id,
                    nama: kecamatan.nama,
                    dapil_id: kecamatan.dapil_id ? String(kecamatan.dapil_id) : '',
                });
            } else {
                setData({
                    id: '35.11.',
                    nama: '',
                    dapil_id: dapilList[0]?.id ? String(dapilList[0].id) : '',
                });
            }
        }
    }, [isOpen, mode, kecamatan, dapilList]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (mode === 'add') {
            post(route('master.kecamatan.store'), {
                onSuccess: () => {
                    onClose();
                    reset();
                },
            });
        } else if (kecamatan) {
            post(route('master.kecamatan.update', kecamatan.id), {
                onSuccess: () => {
                    onClose();
                },
            });
        }
    };

    return (
        <BaseModal
            isOpen={isOpen}
            onClose={onClose}
            maxWidth="md"
            icon={<Building2 className="w-5 h-5 text-orange-600" />}
            title={mode === 'add' ? 'Tambah Kecamatan Baru' : 'Edit Nama Kecamatan'}
            subtitle="Kecamatan akan menjadi induk bagi struktur pengurus DPC dan desa-desa di dalamnya."
        >
            <form onSubmit={handleSubmit} className="space-y-3.5">
                {mode === 'add' && (
                    <div>
                        <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                            Kode Wilayah Kecamatan <span className="text-orange-500">*</span>
                        </label>
                        <input
                            type="text"
                            value={data.id}
                            onChange={(e) => setData('id', e.target.value)}
                            placeholder="Contoh: 35.11.24"
                            className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-50 dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-800 text-xs text-neutral-900 dark:text-white focus:ring-2 focus:ring-orange-500 focus:outline-none font-mono"
                            required
                        />
                        {errors.id && (
                            <span className="text-[10px] text-rose-500 mt-1 block">{errors.id}</span>
                        )}
                    </div>
                )}

                <div>
                    <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                        Nama Kecamatan <span className="text-orange-500">*</span>
                    </label>
                    <input
                        type="text"
                        value={data.nama}
                        onChange={(e) => setData('nama', e.target.value)}
                        placeholder="Contoh: Maesan"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-50 dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-800 text-xs text-neutral-900 dark:text-white focus:ring-2 focus:ring-orange-500 focus:outline-none"
                        required
                    />
                    {errors.nama && (
                        <span className="text-[10px] text-rose-500 mt-1 block">{errors.nama}</span>
                    )}
                </div>

                {mode === 'add' && (
                    <div>
                        <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                            Pilih Dapil Induk <span className="text-orange-500">*</span>
                        </label>
                        <select
                            value={data.dapil_id}
                            onChange={(e) => setData('dapil_id', e.target.value)}
                            className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-50 dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-800 text-xs text-neutral-900 dark:text-white focus:ring-2 focus:ring-orange-500 focus:outline-none"
                            required
                        >
                            {dapilList.map((d) => (
                                <option key={d.id} value={d.id}>
                                    {d.nama} ({d.alokasi_kursi} Kursi)
                                </option>
                            ))}
                        </select>
                        {errors.dapil_id && (
                            <span className="text-[10px] text-rose-500 mt-1 block">{errors.dapil_id}</span>
                        )}
                    </div>
                )}

                <div className="flex justify-end gap-2 pt-3 border-t border-neutral-100 dark:border-neutral-800">
                    <button
                        type="button"
                        onClick={onClose}
                        className="px-4 py-2 text-xs font-medium text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-xl transition"
                    >
                        Batal
                    </button>
                    <button
                        type="submit"
                        disabled={processing}
                        className="px-4 py-2 bg-orange-600 hover:bg-orange-500 text-white text-xs font-bold rounded-xl transition shadow-sm disabled:opacity-50"
                    >
                        {processing ? 'Menyimpan...' : 'Simpan Kecamatan'}
                    </button>
                </div>
            </form>
        </BaseModal>
    );
}
