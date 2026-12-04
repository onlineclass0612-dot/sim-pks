import React, { useEffect } from 'react';
import { useForm } from '@inertiajs/react';
import BaseModal from '@/Components/BaseModal';
import { Layers } from 'lucide-react';
import { Dapil } from '@/types/master';

interface DapilModalProps {
    isOpen: boolean;
    onClose: () => void;
    mode: 'add' | 'edit';
    dapil: Dapil | null;
}

export default function DapilModal({
    isOpen,
    onClose,
    mode,
    dapil,
}: DapilModalProps) {
    const { data, setData, post, processing, errors, reset } = useForm({
        nama: '',
        nomor_urut: 1,
        alokasi_kursi: 6,
    });

    useEffect(() => {
        if (isOpen) {
            if (mode === 'edit' && dapil) {
                setData({
                    nama: dapil.nama,
                    nomor_urut: dapil.nomor_urut,
                    alokasi_kursi: dapil.alokasi_kursi,
                });
            } else {
                setData({
                    nama: '',
                    nomor_urut: 1,
                    alokasi_kursi: 6,
                });
            }
        }
    }, [isOpen, mode, dapil]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (mode === 'add') {
            post(route('master.dapil.store'), {
                onSuccess: () => {
                    onClose();
                    reset();
                },
            });
        } else if (dapil) {
            post(route('master.dapil.update', dapil.id), {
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
            icon={<Layers className="w-5 h-5 text-orange-600" />}
            title={mode === 'add' ? 'Tambah Daerah Pemilihan (Dapil)' : 'Edit Alokasi Kursi Dapil'}
            subtitle="Perubahan alokasi kursi akan langsung memengaruhi pembagian kuotien Sainte-Laguë pada simulasi kursi."
        >
            <form onSubmit={handleSubmit} className="space-y-3.5">
                <div>
                    <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                        Nama Dapil <span className="text-orange-500">*</span>
                    </label>
                    <input
                        type="text"
                        value={data.nama}
                        onChange={(e) => setData('nama', e.target.value)}
                        placeholder="Contoh: DAPIL BONDOWOSO 1"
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
                            Nomor Urut Dapil <span className="text-orange-500">*</span>
                        </label>
                        <input
                            type="number"
                            min="1"
                            value={data.nomor_urut}
                            onChange={(e) => setData('nomor_urut', parseInt(e.target.value) || 1)}
                            className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-50 dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-800 text-xs text-neutral-900 dark:text-white focus:ring-2 focus:ring-orange-500 focus:outline-none font-mono"
                            required
                        />
                        {errors.nomor_urut && (
                            <span className="text-[10px] text-rose-500 mt-1 block">{errors.nomor_urut}</span>
                        )}
                    </div>
                )}

                <div>
                    <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                        Alokasi Kursi DPRD (3 - 12 Kursi) <span className="text-orange-500">*</span>
                    </label>
                    <div className="relative">
                        <input
                            type="number"
                            min="3"
                            max="12"
                            value={data.alokasi_kursi}
                            onChange={(e) => setData('alokasi_kursi', parseInt(e.target.value) || 3)}
                            className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-50 dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-800 text-xs text-neutral-900 dark:text-white focus:ring-2 focus:ring-orange-500 focus:outline-none font-mono font-bold"
                            required
                        />
                        <span className="absolute right-3.5 top-2.5 text-xs text-neutral-400 font-semibold pointer-events-none">
                            Kursi
                        </span>
                    </div>
                    <span className="text-[10px] text-neutral-400 mt-1 block">
                        UU No. 7/2017 menetapkan batas kuota kursi Dapil DPRD Kabupaten antara 3 s/d 12 kursi.
                    </span>
                    {errors.alokasi_kursi && (
                        <span className="text-[10px] text-rose-500 mt-1 block">{errors.alokasi_kursi}</span>
                    )}
                </div>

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
                        {processing ? 'Menyimpan...' : 'Simpan Dapil'}
                    </button>
                </div>
            </form>
        </BaseModal>
    );
}
