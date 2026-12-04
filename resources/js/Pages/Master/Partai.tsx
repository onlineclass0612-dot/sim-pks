import React, { useState } from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, useForm } from '@inertiajs/react';
import { Flag, Plus, CheckCircle2 } from 'lucide-react';

interface Partai {
    id: number;
    nomor_urut: number;
    nama_partai: string;
    singkatan: string;
    warna_hex: string;
    is_pks: boolean;
}

interface Props {
    partaiList: Partai[];
    flash?: {
        success?: string;
    };
}

export default function PartaiPage({ partaiList, flash }: Props) {
    const [showModal, setShowModal] = useState<boolean>(false);

    const { data, setData, post, processing, errors, reset } = useForm({
        nomor_urut: '',
        singkatan: '',
        nama_partai: '',
        warna_hex: '#6B7280',
        is_pks: false,
    });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        post(route('master.partai.store'), {
            onSuccess: () => {
                setShowModal(false);
                reset();
            },
        });
    };

    return (
        <AuthenticatedLayout
            header={
                <h2 className="text-xl font-bold text-neutral-800 dark:text-neutral-100 flex items-center gap-2">
                    <Flag className="w-5 h-5 text-orange-600" />
                    Master Partai Peserta Pemilu
                </h2>
            }
        >
            <Head title="Master Partai" />

            <div className="py-6 px-4 max-w-5xl mx-auto space-y-6">
                {flash?.success && (
                    <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        <span>{flash.success}</span>
                    </div>
                )}

                <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6 shadow-sm">
                    <div className="flex justify-between items-center mb-6">
                        <div>
                            <h3 className="font-bold text-base text-neutral-900 dark:text-white">Partai Politik ({partaiList.length})</h3>
                            <p className="text-xs text-neutral-500">Konfigurasi nomor urut, warna grafik, dan status PKS</p>
                        </div>
                        <button
                            type="button"
                            onClick={() => setShowModal(true)}
                            className="px-3 py-2 bg-orange-600 hover:bg-orange-500 text-white text-xs font-semibold rounded-xl flex items-center gap-1.5 shadow-sm"
                        >
                            <Plus className="w-4 h-4" />
                            Tambah Partai
                        </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                        {partaiList.map((p) => (
                            <div
                                key={p.id}
                                className={`p-4 rounded-2xl border transition ${
                                    p.is_pks
                                        ? 'bg-orange-500/5 border-orange-500/30 ring-1 ring-orange-500/20'
                                        : 'bg-neutral-50 dark:bg-neutral-950 border-neutral-200 dark:border-neutral-800'
                                }`}
                            >
                                <div className="flex items-center justify-between mb-2">
                                    <div className="flex items-center gap-2.5">
                                        <div
                                            className="w-4 h-4 rounded-full border border-black/10 shadow-sm"
                                            style={{ backgroundColor: p.warna_hex }}
                                        />
                                        <span className="font-mono text-sm font-bold text-neutral-900 dark:text-white">
                                            No. {p.nomor_urut}
                                        </span>
                                    </div>
                                    {p.is_pks && (
                                        <span className="px-2 py-0.5 rounded-full bg-orange-600 text-white text-[10px] font-bold">
                                            PKS
                                        </span>
                                    )}
                                </div>
                                <h4 className="font-bold text-sm text-neutral-900 dark:text-neutral-100">{p.singkatan}</h4>
                                <p className="text-xs text-neutral-500 truncate">{p.nama_partai}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Modal Tambah Partai */}
            {showModal && (
                <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex justify-center items-center px-4">
                    <div className="w-full max-w-md bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-3xl p-6 shadow-2xl">
                        <h3 className="text-base font-bold text-neutral-900 dark:text-white mb-4">
                            Tambah Partai Politik
                        </h3>

                        <form onSubmit={submit} className="space-y-4">
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                                        Nomor Urut <span className="text-orange-500">*</span>
                                    </label>
                                    <input
                                        type="number"
                                        min="1"
                                        value={data.nomor_urut}
                                        onChange={(e) => setData('nomor_urut', e.target.value)}
                                        className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-800 rounded-xl text-xs"
                                        required
                                    />
                                    {errors.nomor_urut && <p className="text-xs text-rose-500 mt-1">{errors.nomor_urut}</p>}
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                                        Singkatan <span className="text-orange-500">*</span>
                                    </label>
                                    <input
                                        type="text"
                                        value={data.singkatan}
                                        onChange={(e) => setData('singkatan', e.target.value.toUpperCase())}
                                        placeholder="PKS"
                                        className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-800 rounded-xl text-xs"
                                        required
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                                    Nama Lengkap Partai <span className="text-orange-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    value={data.nama_partai}
                                    onChange={(e) => setData('nama_partai', e.target.value)}
                                    placeholder="Partai Keadilan Sejahtera"
                                    className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-800 rounded-xl text-xs"
                                    required
                                />
                            </div>

                            <div className="flex items-center gap-4">
                                <div>
                                    <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                                        Warna HEX
                                    </label>
                                    <div className="flex items-center gap-2">
                                        <input
                                            type="color"
                                            value={data.warna_hex}
                                            onChange={(e) => setData('warna_hex', e.target.value)}
                                            className="w-8 h-8 rounded-lg cursor-pointer bg-transparent border-0"
                                        />
                                        <span className="font-mono text-xs text-neutral-500">{data.warna_hex}</span>
                                    </div>
                                </div>

                                <div className="pt-4">
                                    <label className="flex items-center gap-2 text-xs font-semibold text-neutral-700 dark:text-neutral-300 cursor-pointer">
                                        <input
                                            type="checkbox"
                                            checked={data.is_pks}
                                            onChange={(e) => setData('is_pks', e.target.checked)}
                                            className="rounded border-neutral-300 text-orange-600 focus:ring-orange-500"
                                        />
                                        Tandai sebagai Partai PKS
                                    </label>
                                </div>
                            </div>

                            <div className="flex gap-2 pt-3">
                                <button
                                    type="button"
                                    onClick={() => setShowModal(false)}
                                    className="flex-1 py-2 bg-neutral-200 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 font-medium text-xs rounded-xl"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={processing}
                                    className="flex-1 py-2 bg-orange-600 hover:bg-orange-500 text-white font-medium text-xs rounded-xl shadow-sm"
                                >
                                    {processing ? 'Menyimpan...' : 'Simpan'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </AuthenticatedLayout>
    );
}
