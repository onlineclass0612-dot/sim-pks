import React, { useEffect } from 'react';
import { useForm } from '@inertiajs/react';
import BaseModal from '@/Components/BaseModal';
import { Vote } from 'lucide-react';
import { TPS, Wilayah } from '@/types/master';

interface TpsModalProps {
    isOpen: boolean;
    onClose: () => void;
    mode: 'add' | 'edit';
    tps: TPS | null;
    selectedDesa: Wilayah | null;
    selectedKecamatan: Wilayah | null;
    suggestedNomorTps?: number;
}

export default function TpsModal({
    isOpen,
    onClose,
    mode,
    tps,
    selectedDesa,
    selectedKecamatan,
    suggestedNomorTps = 1,
}: TpsModalProps) {
    const { data, setData, post, processing, errors, reset } = useForm({
        desa_id: '',
        nomor_tps: '1',
        dpt_l: '',
        dpt_p: '',
        latitude: '',
        longitude: '',
    });

    useEffect(() => {
        if (isOpen) {
            if (mode === 'edit' && tps) {
                setData({
                    desa_id: tps.desa_id,
                    nomor_tps: String(tps.nomor_tps),
                    dpt_l: String(tps.dpt_l ?? ''),
                    dpt_p: String(tps.dpt_p ?? ''),
                    latitude: tps.latitude ?? '',
                    longitude: tps.longitude ?? '',
                });
            } else {
                setData({
                    desa_id: selectedDesa?.id ?? '',
                    nomor_tps: String(suggestedNomorTps),
                    dpt_l: '',
                    dpt_p: '',
                    latitude: '',
                    longitude: '',
                });
            }
        }
    }, [isOpen, mode, tps, selectedDesa, suggestedNomorTps]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (mode === 'add') {
            post(route('master.tps.store'), {
                onSuccess: () => {
                    onClose();
                    reset();
                },
            });
        } else if (tps) {
            post(route('master.tps.update', tps.id), {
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
            icon={<Vote className="w-5 h-5 text-orange-600" />}
            title={mode === 'add' ? `Tambah TPS di Desa ${selectedDesa?.nama ?? ''}` : `Edit Data TPS ${tps?.nomor_tps ?? ''}`}
            subtitle={
                <span>
                    TPS ini otomatis terikat dengan <strong>Desa {selectedDesa?.nama ?? ''}</strong>, Kec. {selectedKecamatan?.nama ?? ''}.
                </span>
            }
        >
            <form onSubmit={handleSubmit} className="space-y-3.5">
                <div>
                    <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                        Nomor TPS <span className="text-orange-500">*</span>
                    </label>
                    <input
                        type="number"
                        min="1"
                        value={data.nomor_tps}
                        onChange={(e) => setData('nomor_tps', e.target.value)}
                        placeholder="Contoh: 1, 2, dst."
                        className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-50 dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-800 text-xs text-neutral-900 dark:text-white focus:ring-2 focus:ring-orange-500 focus:outline-none font-mono font-bold"
                        required
                    />
                    {errors.nomor_tps && (
                        <span className="text-[10px] text-rose-500 mt-1 block">{errors.nomor_tps}</span>
                    )}
                </div>

                <div className="grid grid-cols-2 gap-3">
                    <div>
                        <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                            DPT Laki-laki
                        </label>
                        <input
                            type="number"
                            min="0"
                            value={data.dpt_l}
                            onChange={(e) => setData('dpt_l', e.target.value)}
                            placeholder="0"
                            className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-50 dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-800 text-xs text-neutral-900 dark:text-white focus:ring-2 focus:ring-orange-500 focus:outline-none font-mono"
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                            DPT Perempuan
                        </label>
                        <input
                            type="number"
                            min="0"
                            value={data.dpt_p}
                            onChange={(e) => setData('dpt_p', e.target.value)}
                            placeholder="0"
                            className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-50 dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-800 text-xs text-neutral-900 dark:text-white focus:ring-2 focus:ring-orange-500 focus:outline-none font-mono"
                        />
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                    <div>
                        <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                            Latitude (Lintang)
                        </label>
                        <input
                            type="text"
                            value={data.latitude}
                            onChange={(e) => setData('latitude', e.target.value)}
                            placeholder="-7.915000"
                            className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-50 dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-800 text-xs text-neutral-900 dark:text-white focus:ring-2 focus:ring-orange-500 focus:outline-none font-mono"
                        />
                        {errors.latitude && (
                            <span className="text-[10px] text-rose-500 mt-1 block">{errors.latitude}</span>
                        )}
                    </div>
                    <div>
                        <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                            Longitude (Bujur)
                        </label>
                        <input
                            type="text"
                            value={data.longitude}
                            onChange={(e) => setData('longitude', e.target.value)}
                            placeholder="113.820000"
                            className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-50 dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-800 text-xs text-neutral-900 dark:text-white focus:ring-2 focus:ring-orange-500 focus:outline-none font-mono"
                        />
                        {errors.longitude && (
                            <span className="text-[10px] text-rose-500 mt-1 block">{errors.longitude}</span>
                        )}
                    </div>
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
                        {processing ? 'Menyimpan...' : 'Simpan TPS'}
                    </button>
                </div>
            </form>
        </BaseModal>
    );
}
