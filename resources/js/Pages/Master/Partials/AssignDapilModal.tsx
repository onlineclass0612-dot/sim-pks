import React, { useEffect } from 'react';
import { useForm } from '@inertiajs/react';
import BaseModal from '@/Components/BaseModal';
import { ArrowRightLeft } from 'lucide-react';
import { Wilayah, Dapil } from '@/types/master';

interface AssignDapilModalProps {
    isOpen: boolean;
    onClose: () => void;
    kecamatan: Wilayah | null;
    dapilList: Dapil[];
}

export default function AssignDapilModal({
    isOpen,
    onClose,
    kecamatan,
    dapilList,
}: AssignDapilModalProps) {
    const { data, setData, post, processing, errors, reset } = useForm({
        dapil_id: '',
    });

    useEffect(() => {
        if (isOpen && kecamatan) {
            setData({
                dapil_id: kecamatan.dapil_id ? String(kecamatan.dapil_id) : '',
            });
        }
    }, [isOpen, kecamatan]);

    if (!kecamatan) return null;

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        post(route('master.kecamatan.assignDapil', kecamatan.id), {
            onSuccess: () => {
                onClose();
                reset();
            },
        });
    };

    return (
        <BaseModal
            isOpen={isOpen}
            onClose={onClose}
            maxWidth="md"
            icon={<ArrowRightLeft className="w-5 h-5 text-orange-600" />}
            title="Pindahkan Dapil Kecamatan"
            subtitle={
                <span>
                    Pindahkan <strong>Kecamatan {kecamatan.nama}</strong> ke Dapil tujuan. Seluruh desa di dalamnya akan otomatis disinkronkan.
                </span>
            }
        >
            <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                    <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5">
                        Pilih Dapil Baru <span className="text-orange-500">*</span>
                    </label>
                    <select
                        value={data.dapil_id}
                        onChange={(e) => setData('dapil_id', e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-50 dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-800 text-xs text-neutral-900 dark:text-white focus:ring-2 focus:ring-orange-500 focus:outline-none"
                        required
                    >
                        <option value="">-- Pilih Daerah Pemilihan --</option>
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

                <div className="flex justify-end gap-2 pt-2 border-t border-neutral-100 dark:border-neutral-800">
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
                        {processing ? 'Memproses...' : 'Terapkan Pemindahan'}
                    </button>
                </div>
            </form>
        </BaseModal>
    );
}
