import React from 'react';
import { Head, useForm } from '@inertiajs/react';
import { ShieldCheck, UserCheck, KeyRound, Phone, Lock } from 'lucide-react';

export default function Setup() {
    const { data, setData, post, processing, errors } = useForm({
        kode_aktivasi: '',
        name: '',
        phone_number: '',
        password: '',
    });

    const fillDemoSetup = () => {
        setData({
            kode_aktivasi: 'PKS-BDW-SETUP-2024',
            name: 'Admin Demo Kabupaten',
            phone_number: '081234567890',
            password: 'password123',
        });
    };

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        post(route('setup.store'));
    };

    return (
        <div className="min-h-screen bg-neutral-950 text-neutral-100 flex flex-col justify-center items-center px-4 py-8">
            <Head title="Aktivasi Sistem Pertama Kali" />

            <div className="w-full max-w-md bg-neutral-900 border border-neutral-800 rounded-2xl shadow-2xl p-6 sm:p-8">
                {/* Header Logo & Title */}
                <div className="text-center mb-8">
                    <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-orange-600/10 border border-orange-500/20 text-orange-500 mb-4">
                        <ShieldCheck className="w-8 h-8" />
                    </div>
                    <h1 className="text-2xl font-bold tracking-tight text-white">
                        Aktivasi Sistem Pertama Kali
                    </h1>
                    <p className="text-sm text-neutral-400 mt-1">
                        Inisialisasi akun Admin Kabupaten/Kota untuk SIM PKS
                    </p>
                    <button
                        type="button"
                        onClick={fillDemoSetup}
                        className="mt-3 px-3 py-1.5 rounded-xl bg-orange-600/20 border border-orange-500/30 text-orange-400 hover:bg-orange-600/30 text-xs font-semibold inline-flex items-center gap-1.5 transition"
                    >
                        ⚡ Isi Otomatis dengan Data Demo Admin
                    </button>
                </div>

                <form onSubmit={submit} className="space-y-5">
                    {/* Kode Aktivasi Setup */}
                    <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-300 mb-1.5">
                            Kode Aktivasi Instalasi <span className="text-orange-500">*</span>
                        </label>
                        <div className="relative">
                            <KeyRound className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-500" />
                            <input
                                type="text"
                                value={data.kode_aktivasi}
                                onChange={(e) => setData('kode_aktivasi', e.target.value)}
                                placeholder="Masukkan Kode Secret Setup"
                                className="w-full pl-10 pr-4 py-2.5 bg-neutral-950 border border-neutral-800 rounded-xl text-white placeholder-neutral-600 focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500 text-sm font-mono"
                                required
                            />
                        </div>
                        {errors.kode_aktivasi && (
                            <p className="text-xs text-rose-500 mt-1.5">{errors.kode_aktivasi}</p>
                        )}
                    </div>

                    {/* Nama Lengkap Admin */}
                    <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-300 mb-1.5">
                            Nama Lengkap Admin <span className="text-orange-500">*</span>
                        </label>
                        <div className="relative">
                            <UserCheck className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-500" />
                            <input
                                type="text"
                                value={data.name}
                                onChange={(e) => setData('name', e.target.value)}
                                placeholder="Contoh: Administrator Kabupaten"
                                className="w-full pl-10 pr-4 py-2.5 bg-neutral-950 border border-neutral-800 rounded-xl text-white placeholder-neutral-600 focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500 text-sm"
                                required
                            />
                        </div>
                        {errors.name && (
                            <p className="text-xs text-rose-500 mt-1.5">{errors.name}</p>
                        )}
                    </div>

                    {/* Nomor WhatsApp */}
                    <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-300 mb-1.5">
                            Nomor WhatsApp <span className="text-orange-500">*</span>
                        </label>
                        <div className="relative">
                            <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-500" />
                            <input
                                type="tel"
                                inputMode="numeric"
                                value={data.phone_number}
                                onChange={(e) => setData('phone_number', e.target.value)}
                                placeholder="08xxxxxxxxxx"
                                className="w-full pl-10 pr-4 py-2.5 bg-neutral-950 border border-neutral-800 rounded-xl text-white placeholder-neutral-600 focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500 text-sm font-mono"
                                required
                            />
                        </div>
                        <p className="text-[11px] text-neutral-500 mt-1">
                            Nomor ini akan digunakan sebagai ID login utama di sistem.
                        </p>
                        {errors.phone_number && (
                            <p className="text-xs text-rose-500 mt-1.5">{errors.phone_number}</p>
                        )}
                    </div>

                    {/* Kata Sandi */}
                    <div>
                        <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-300 mb-1.5">
                            Kata Sandi (Minimal 6 Karakter) <span className="text-orange-500">*</span>
                        </label>
                        <div className="relative">
                            <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-500" />
                            <input
                                type="password"
                                value={data.password}
                                onChange={(e) => setData('password', e.target.value)}
                                placeholder="••••••••"
                                className="w-full pl-10 pr-4 py-2.5 bg-neutral-950 border border-neutral-800 rounded-xl text-white placeholder-neutral-600 focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500 text-sm"
                                required
                            />
                        </div>
                        {errors.password && (
                            <p className="text-xs text-rose-500 mt-1.5">{errors.password}</p>
                        )}
                    </div>

                    {/* Tombol Buat Admin Kabupaten/Kota */}
                    <button
                        type="submit"
                        disabled={processing}
                        className="w-full py-3 px-4 bg-orange-600 hover:bg-orange-500 disabled:opacity-50 text-white font-semibold rounded-xl transition duration-150 shadow-lg shadow-orange-600/20 text-sm flex items-center justify-center gap-2 mt-2"
                    >
                        {processing ? 'Memproses Aktivasi...' : 'Buat Admin Kabupaten/Kota & Masuk'}
                    </button>
                </form>

                <div className="mt-6 text-center text-xs text-neutral-500 border-t border-neutral-800/80 pt-4">
                    SIM PKS Kabupaten Bondowoso &copy; 2026. Hak Cipta Dilindungi.
                </div>
            </div>
        </div>
    );
}
