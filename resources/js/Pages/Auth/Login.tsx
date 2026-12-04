import React, { useState, useEffect } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import { Phone, Lock, Eye, EyeOff, AlertCircle, CheckCircle2, RefreshCw, KeyRound, HelpCircle, Sparkles, Shield } from 'lucide-react';

interface LoginProps {
    status?: string;
    error?: string;
}

export default function Login({ status, error }: LoginProps) {
    const [showPassword, setShowPassword] = useState<boolean>(false);
    const [showForgotPinModal, setShowForgotPinModal] = useState<boolean>(false);
    const [deviceId, setDeviceId] = useState<string>('');
    const [demoLoading, setDemoLoading] = useState<boolean>(false);

    // Ambil atau simpan random device ID di localStorage
    useEffect(() => {
        let id = localStorage.getItem('sim_pks_device_id');
        if (!id) {
            id = 'dev_' + Math.random().toString(36).substring(2, 15) + Date.now().toString(36);
            localStorage.setItem('sim_pks_device_id', id);
        }
        setDeviceId(id);
    }, []);

    // Formulir Login Pintar (Hanya 2 Input: login & password, default Ingat Saya aktif)
    const { data, setData, post, processing, errors } = useForm({
        login: '',
        password: '',
        remember: true,
    });

    // Formulir Lupa Password / PIN
    const forgotPinForm = useForm({
        phone_number: '',
        device_id: '',
    });

    const submitLogin = (e: React.FormEvent) => {
        e.preventDefault();
        post(route('login'));
    };

    const handleOneClickDemo = (role: 'admin' | 'dpc' | 'dpra' | 'saksi' | 'relawan') => {
        setDemoLoading(true);
        router.post(route('login.demo'), { role }, {
            onFinish: () => setDemoLoading(false),
        });
    };

    const submitForgotPin = (e: React.FormEvent) => {
        e.preventDefault();
        forgotPinForm.setData('device_id', deviceId);
        forgotPinForm.post(route('pin.forgot'), {
            onSuccess: () => {
                setShowForgotPinModal(false);
                forgotPinForm.reset();
            },
        });
    };

    return (
        <div className="min-h-screen bg-neutral-950 text-neutral-100 flex flex-col justify-center items-center px-4 py-8 selection:bg-orange-600 selection:text-white">
            <Head title="Masuk ke Sistem" />

            <div className="w-full max-w-sm sm:max-w-md bg-neutral-900 border border-neutral-800 rounded-3xl shadow-2xl p-6 sm:p-8">
                {/* Logo & Headline */}
                <div className="text-center mb-6">
                    <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-orange-500 to-amber-600 p-3 shadow-lg shadow-orange-600/30 mb-3 text-white">
                        <KeyRound className="w-7 h-7" />
                    </div>
                    <h1 className="text-2xl font-bold tracking-tight text-white">
                        SIM PKS
                    </h1>
                    <p className="text-xs text-neutral-400 mt-1 uppercase tracking-widest font-semibold">
                        Sistem Informasi Manajemen • Bondowoso
                    </p>
                </div>

                {/* ONE-CLICK AKUN DEMO UNTUK TESTING MANUAL */}
                <div className="mb-6 p-4 rounded-2xl bg-gradient-to-br from-orange-600/15 via-amber-600/10 to-transparent border border-orange-500/30 shadow-inner">
                    <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-1.5 text-orange-400">
                            <Sparkles className="w-4 h-4" />
                            <span className="text-xs font-bold uppercase tracking-wider">Akses Demo Cepat</span>
                        </div>
                        <span className="text-[10px] bg-orange-500/20 text-orange-300 font-semibold px-2 py-0.5 rounded-full border border-orange-500/30">
                            Testing Manual
                        </span>
                    </div>

                    <p className="text-[11px] text-neutral-300 mb-3 leading-relaxed">
                        Pilih role untuk langsung masuk ke sistem dan menguji dashboard tanpa perlu mengetik:
                    </p>

                    {/* Tombol Utama 1-Klik Admin Kabupaten */}
                    <button
                        type="button"
                        onClick={() => handleOneClickDemo('admin')}
                        disabled={demoLoading}
                        className="w-full py-2.5 px-3 bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-500 hover:to-amber-500 active:scale-98 text-white font-bold text-xs rounded-xl shadow-md shadow-orange-600/25 flex items-center justify-center gap-2 transition disabled:opacity-50"
                    >
                        {demoLoading ? (
                            <>
                                <RefreshCw className="w-4 h-4 animate-spin" />
                                <span>Menyiapkan Sesi Demo...</span>
                            </>
                        ) : (
                            <>
                                <Shield className="w-4 h-4" />
                                <span>⚡ Admin Kabupaten/Kota (1-Klik)</span>
                            </>
                        )}
                    </button>

                    {/* 4 Role Demo Lainnya */}
                    <div className="mt-3 pt-2.5 border-t border-orange-500/20 space-y-1.5">
                        <div className="text-[10px] text-neutral-400 font-semibold uppercase tracking-wider">
                            Role Wilayah & Lapangan Lainnya:
                        </div>
                        <div className="grid grid-cols-2 gap-1.5">
                            <button
                                type="button"
                                onClick={() => handleOneClickDemo('dpc')}
                                disabled={demoLoading}
                                className="px-2.5 py-1.5 bg-neutral-800 hover:bg-neutral-700 text-neutral-300 hover:text-white rounded-lg text-xs font-semibold transition text-center truncate"
                                title="Admin DPC (Kecamatan)"
                            >
                                Admin DPC
                            </button>
                            <button
                                type="button"
                                onClick={() => handleOneClickDemo('dpra')}
                                disabled={demoLoading}
                                className="px-2.5 py-1.5 bg-neutral-800 hover:bg-neutral-700 text-neutral-300 hover:text-white rounded-lg text-xs font-semibold transition text-center truncate"
                                title="Operator DPRa (Desa)"
                            >
                                Operator DPRa
                            </button>
                            <button
                                type="button"
                                onClick={() => handleOneClickDemo('saksi')}
                                disabled={demoLoading}
                                className="px-2.5 py-1.5 bg-neutral-800 hover:bg-neutral-700 text-neutral-300 hover:text-white rounded-lg text-xs font-semibold transition text-center truncate"
                                title="Saksi TPS"
                            >
                                Saksi TPS
                            </button>
                            <button
                                type="button"
                                onClick={() => handleOneClickDemo('relawan')}
                                disabled={demoLoading}
                                className="px-2.5 py-1.5 bg-neutral-800 hover:bg-neutral-700 text-neutral-300 hover:text-white rounded-lg text-xs font-semibold transition text-center truncate"
                                title="Relawan Lapangan"
                            >
                                Relawan
                            </button>
                        </div>
                    </div>
                </div>

                {/* Banner Pesan Sukses / Error */}
                {status && (
                    <div className="mb-5 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        <span>{status}</span>
                    </div>
                )}
                {error && (
                    <div className="mb-5 p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs flex items-center gap-2">
                        <AlertCircle className="w-4 h-4 shrink-0" />
                        <span>{error}</span>
                    </div>
                )}

                {/* FORM LOGIN PINTAR: CUKUP 2 INPUT */}
                <form onSubmit={submitLogin} className="space-y-4">
                    {/* Input 1: Nomor WhatsApp Wajib Unik */}
                    <div>
                        <div className="flex justify-between items-center mb-1.5">
                            <label className="text-xs font-semibold uppercase tracking-wider text-neutral-300">
                                Nomor WhatsApp
                            </label>
                            <span className="text-[10px] text-orange-400 font-medium">Nomor WhatsApp Aktif</span>
                        </div>
                        <div className="relative">
                            <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-500" />
                            <input
                                type="tel"
                                inputMode="numeric"
                                value={data.login}
                                onChange={(e) => setData('login', e.target.value)}
                                placeholder="Contoh: 081234567890"
                                className="w-full pl-10 pr-4 py-2.5 bg-neutral-950 border border-neutral-800 rounded-xl text-white placeholder-neutral-600 focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500 text-sm font-medium font-mono"
                                required
                            />
                        </div>
                        <p className="text-[11px] text-neutral-500 mt-1">
                            Gunakan nomor WhatsApp aktif yang terdaftar di penugasan wilayah.
                        </p>
                        {(errors.login || (errors as any).phone_number || (errors as any).email) && (
                            <p className="text-xs text-rose-500 mt-1.5">
                                {errors.login || (errors as any).phone_number || (errors as any).email}
                            </p>
                        )}
                    </div>

                    {/* Input 2: Kata Sandi */}
                    <div>
                        <div className="flex justify-between items-center mb-1.5">
                            <label className="text-xs font-semibold uppercase tracking-wider text-neutral-300">
                                Kata Sandi
                            </label>
                            <button
                                type="button"
                                onClick={() => setShowForgotPinModal(true)}
                                className="text-xs text-orange-400 hover:text-orange-300 transition"
                            >
                                Lupa Kata Sandi?
                            </button>
                        </div>
                        <div className="relative">
                            <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-500" />
                            <input
                                type={showPassword ? 'text' : 'password'}
                                value={data.password}
                                onChange={(e) => setData('password', e.target.value)}
                                placeholder="Masukkan Kata Sandi"
                                className="w-full pl-10 pr-10 py-2.5 bg-neutral-950 border border-neutral-800 rounded-xl text-white placeholder-neutral-600 focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500 text-sm font-medium"
                                required
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword(!showPassword)}
                                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-neutral-500 hover:text-neutral-300"
                            >
                                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                            </button>
                        </div>
                        {(errors.password || (errors as any).pin) && (
                            <p className="text-xs text-rose-500 mt-1.5">
                                {errors.password || (errors as any).pin}
                            </p>
                        )}
                    </div>

                    {/* Checkbox Ingat Saya */}
                    <div className="flex items-center justify-between pt-1">
                        <label className="flex items-center gap-2 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={data.remember}
                                onChange={(e) => setData('remember', e.target.checked)}
                                className="rounded bg-neutral-950 border-neutral-800 text-orange-600 focus:ring-orange-500 w-4 h-4"
                            />
                            <span className="text-xs text-neutral-300 font-medium select-none">
                                Ingat saya (tetap masuk di perangkat ini)
                            </span>
                        </label>
                    </div>

                    {/* Tombol Masuk */}
                    <button
                        type="submit"
                        disabled={processing || !data.login || !data.password}
                        className="w-full py-3 px-4 bg-orange-600 hover:bg-orange-500 active:scale-98 disabled:opacity-50 text-white font-semibold rounded-xl transition duration-150 shadow-lg shadow-orange-600/30 text-sm flex items-center justify-center gap-2 mt-4"
                    >
                        {processing ? (
                            <>
                                <RefreshCw className="w-4 h-4 animate-spin" />
                                <span>Memverifikasi Kredensial...</span>
                            </>
                        ) : (
                            'Masuk ke Sistem'
                        )}
                    </button>
                </form>

                <div className="mt-6 text-center text-xs text-neutral-500">
                    SIM PKS Kabupaten Bondowoso &copy; 2026
                </div>
            </div>

            {/* Modal Lupa Kata Sandi (Zero-Cost Internal Queue) */}
            {showForgotPinModal && (
                <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex justify-center items-center px-4">
                    <div className="w-full max-w-sm bg-neutral-900 border border-neutral-800 rounded-3xl p-6 shadow-2xl">
                        <div className="flex items-center gap-3 mb-4">
                            <div className="p-2.5 rounded-xl bg-orange-600/10 text-orange-500 border border-orange-500/20">
                                <HelpCircle className="w-6 h-6" />
                            </div>
                            <div>
                                <h3 className="text-base font-bold text-white">Permohonan Lupa Kata Sandi</h3>
                                <p className="text-xs text-neutral-400">Verifikasi melalui Admin Kabupaten/Kota</p>
                            </div>
                        </div>

                        <p className="text-xs text-neutral-300 leading-relaxed mb-4">
                            Sistem tidak menggunakan pengiriman email atau SMS OTP berbayar. Masukkan nomor WhatsApp Anda untuk mengajukan permohonan reset kata sandi ke Admin Kabupaten/Kota.
                        </p>

                        <form onSubmit={submitForgotPin} className="space-y-4">
                            <div>
                                <label className="block text-xs font-semibold text-neutral-300 mb-1.5">
                                    Nomor WhatsApp Terdaftar
                                </label>
                                <input
                                    type="tel"
                                    value={forgotPinForm.data.phone_number}
                                    onChange={(e) => forgotPinForm.setData('phone_number', e.target.value)}
                                    placeholder="08xxxxxxxxxx"
                                    className="w-full px-3.5 py-2.5 bg-neutral-950 border border-neutral-800 rounded-xl text-white text-sm focus:outline-none focus:border-orange-500"
                                    required
                                />
                            </div>

                            <div className="flex gap-2 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setShowForgotPinModal(false)}
                                    className="flex-1 py-2.5 bg-neutral-800 hover:bg-neutral-700 text-neutral-300 font-medium text-xs rounded-xl transition"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={forgotPinForm.processing}
                                    className="flex-1 py-2.5 bg-orange-600 hover:bg-orange-500 text-white font-medium text-xs rounded-xl transition shadow-md shadow-orange-600/20"
                                >
                                    {forgotPinForm.processing ? 'Mengirim...' : 'Ajukan Reset Kata Sandi'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
