import React, { useEffect } from 'react';
import { useForm } from '@inertiajs/react';
import BaseModal from '@/Components/BaseModal';
import { MapPin } from 'lucide-react';
import { Wilayah } from '@/types/master';

interface DesaModalProps {
    isOpen: boolean;
    onClose: () => void;
    mode: 'add' | 'edit';
    desa: Wilayah | null;
    selectedKecamatan: Wilayah | null;
}

export default function DesaModal({
    isOpen,
    onClose,
    mode,
    desa,
    selectedKecamatan,
}: DesaModalProps) {
    const { data, setData, post, processing, errors, reset } = useForm({
        id: '',
        nama: '',
        parent_id: '',
    });

    useEffect(() => {
        if (isOpen) {
            if (mode === 'edit' && desa) {
                setData({
                    id: desa.id,
                    nama: desa.nama,
                    parent_id: desa.parent_id || selectedKecamatan?.id || '',
                });
            } else {
                setData({
                    id: selectedKecamatan?.id ? `${selectedKecamatan.id}.20` : '',
                    nama: '',
                    parent_id: selectedKecamatan?.id || '',
                });
            }
        }
    }, [isOpen, mode, desa, selectedKecamatan]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (mode === 'add') {
            post(route('master.desa.store'), {
                onSuccess: () => {
                    onClose();
                    reset();
                },
            });
        } else if (desa) {
            post(route('master.desa.update', desa.id), {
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
            icon={<MapPin className="w-5 h-5 text-orange-600" />}
            title={mode === 'add' ? `Tambah Desa di Kec. ${selectedKecamatan?.nama ?? ''}` : 'Edit Nama Desa'}
            subtitle={
                <span>
                    Desa/Kelurahan akan otomatis berada di bawah naungan <strong>Kecamatan {selectedKecamatan?.nama ?? ''}</strong>.
                </span>
            }
        >
            <form onSubmit={handleSubmit} className="space-y-3.5">
                {mode === 'add' && (
                    <div>
                        <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                            Kode Wilayah Desa <span className="text-orange-500">*</span>
                        </label>
                        <input
                            type="text"
                            value={data.id}
                            onChange={(e) => setData('id', e.target.value)}
                            placeholder="Contoh: 35.11.02.2005"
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
                        Nama Desa / Kelurahan <span className="text-orange-500">*</span>
                    </label>
                    <input
                        type="text"
                        value={data.nama}
                        onChange={(e) => setData('nama', e.target.value)}
                        placeholder="Contoh: Desa Pancoran"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-50 dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-800 text-xs text-neutral-900 dark:text-white focus:ring-2 focus:ring-orange-500 focus:outline-none"
                        required
                    />
                    {errors.nama && (
                        <span className="text-[10px] text-rose-500 mt-1 block">{errors.nama}</span>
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
                        {processing ? 'Menyimpan...' : 'Simpan Desa'}
                    </button>
                </div>
            </form>
        </BaseModal>
    );
}
