import InputError from '@/Components/InputError';
import { Transition } from '@headlessui/react';
import { Link, useForm, usePage } from '@inertiajs/react';
import { FormEventHandler } from 'react';
import { UserCheck, CheckCircle2 } from 'lucide-react';
import { PageProps } from '@/types';

export default function UpdateProfileInformation({
    mustVerifyEmail,
    status,
    className = '',
}: {
    mustVerifyEmail: boolean;
    status?: string;
    className?: string;
}) {
    const user = usePage<PageProps>().props.auth.user as any;

    const { data, setData, patch, errors, processing, recentlySuccessful } =
        useForm({
            name: user.name || '',
            phone_number: user.phone_number || '',
            email: user.email || '',
        });

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        patch(route('profile.update'));
    };

    return (
        <section className={className}>
            <header className="border-b border-neutral-100 dark:border-neutral-800 pb-4">
                <div className="flex items-center gap-2">
                    <div className="p-2 rounded-xl bg-orange-500/10 text-orange-600 dark:text-orange-400 border border-orange-500/20">
                        <UserCheck className="w-5 h-5" />
                    </div>
                    <div>
                        <h2 className="text-base font-bold text-neutral-900 dark:text-white">
                            Informasi Profil & Kontak
                        </h2>
                        <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                            Perbarui nama lengkap dan nomor WhatsApp aktif Anda untuk login.
                        </p>
                    </div>
                </div>
            </header>

            <form onSubmit={submit} className="mt-5 space-y-4">
                <div>
                    <label htmlFor="name" className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                        Nama Lengkap Petugas <span className="text-orange-500">*</span>
                    </label>
                    <input
                        id="name"
                        type="text"
                        className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-800 rounded-xl text-xs text-neutral-900 dark:text-white focus:ring-2 focus:ring-orange-500 focus:outline-none transition"
                        value={data.name}
                        onChange={(e) => setData('name', e.target.value)}
                        required
                        autoComplete="name"
                    />
                    <InputError className="mt-1.5" message={errors.name} />
                </div>

                <div>
                    <label htmlFor="phone_number" className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                        Nomor WhatsApp (ID Login Utama) <span className="text-orange-500">*</span>
                    </label>
                    <input
                        id="phone_number"
                        type="tel"
                        inputMode="numeric"
                        className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-800 rounded-xl text-xs text-neutral-900 dark:text-white focus:ring-2 focus:ring-orange-500 focus:outline-none font-mono transition"
                        value={data.phone_number}
                        onChange={(e) => setData('phone_number', e.target.value)}
                        placeholder="Contoh: 081234567890"
                        required
                        autoComplete="tel"
                    />
                    <p className="text-[11px] text-neutral-500 mt-1">
                        Nomor ini digunakan saat masuk ke sistem.
                    </p>
                    <InputError className="mt-1.5" message={errors.phone_number} />
                </div>

                {mustVerifyEmail && user.email_verified_at === null && user.email && (
                    <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl text-xs text-amber-700 dark:text-amber-400">
                        <p>
                            Alamat email Anda belum diverifikasi.{' '}
                            <Link
                                href={route('verification.send')}
                                method="post"
                                as="button"
                                className="font-bold underline hover:text-amber-800 dark:hover:text-amber-300"
                            >
                                Klik di sini untuk mengirim ulang tautan verifikasi.
                            </Link>
                        </p>

                        {status === 'verification-link-sent' && (
                            <div className="mt-2 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                                Tautan verifikasi baru telah dikirimkan ke email Anda.
                            </div>
                        )}
                    </div>
                )}

                <div className="flex items-center gap-3 pt-2">
                    <button
                        type="submit"
                        disabled={processing}
                        className="py-2.5 px-5 bg-orange-600 hover:bg-orange-500 active:scale-[0.98] text-white font-bold text-xs rounded-xl shadow-xs transition disabled:opacity-50"
                    >
                        {processing ? 'Menyimpan...' : 'Simpan Perubahan'}
                    </button>

                    <Transition
                        show={recentlySuccessful}
                        enter="transition ease-in-out duration-200"
                        enterFrom="opacity-0"
                        leave="transition ease-in-out duration-300"
                        leaveTo="opacity-0"
                    >
                        <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                            <CheckCircle2 className="w-4 h-4" />
                            <span>Perubahan profil berhasil disimpan.</span>
                        </p>
                    </Transition>
                </div>
            </form>
        </section>
    );
}
