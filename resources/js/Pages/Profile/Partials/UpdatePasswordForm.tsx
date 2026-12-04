import InputError from '@/Components/InputError';
import { Transition } from '@headlessui/react';
import { useForm } from '@inertiajs/react';
import { FormEventHandler, useRef } from 'react';
import { KeyRound, CheckCircle2 } from 'lucide-react';

export default function UpdatePasswordForm({
    className = '',
}: {
    className?: string;
}) {
    const passwordInput = useRef<HTMLInputElement>(null);
    const currentPasswordInput = useRef<HTMLInputElement>(null);

    const {
        data,
        setData,
        errors,
        put,
        reset,
        processing,
        recentlySuccessful,
    } = useForm({
        current_password: '',
        password: '',
        password_confirmation: '',
    });

    const updatePassword: FormEventHandler = (e) => {
        e.preventDefault();

        put(route('password.update'), {
            preserveScroll: true,
            onSuccess: () => reset(),
            onError: (errors) => {
                if (errors.password) {
                    reset('password', 'password_confirmation');
                    passwordInput.current?.focus();
                }

                if (errors.current_password) {
                    reset('current_password');
                    currentPasswordInput.current?.focus();
                }
            },
        });
    };

    return (
        <section className={className}>
            <header className="border-b border-neutral-100 dark:border-neutral-800 pb-4">
                <div className="flex items-center gap-2">
                    <div className="p-2 rounded-xl bg-orange-500/10 text-orange-600 dark:text-orange-400 border border-orange-500/20">
                        <KeyRound className="w-5 h-5" />
                    </div>
                    <div>
                        <h2 className="text-base font-bold text-neutral-900 dark:text-white">
                            Keamanan (Kata Sandi)
                        </h2>
                        <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                            Perbarui kata sandi untuk mengamankan akses login akun Anda.
                        </p>
                    </div>
                </div>
            </header>

            <form onSubmit={updatePassword} className="mt-5 space-y-4">
                <div>
                    <label
                        htmlFor="current_password"
                        className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1"
                    >
                        Kata Sandi Saat Ini <span className="text-orange-500">*</span>
                    </label>
                    <input
                        id="current_password"
                        ref={currentPasswordInput}
                        value={data.current_password}
                        onChange={(e) => setData('current_password', e.target.value)}
                        type="password"
                        className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-800 rounded-xl text-xs text-neutral-900 dark:text-white focus:ring-2 focus:ring-orange-500 focus:outline-none transition"
                        autoComplete="current-password"
                        placeholder="Masukkan kata sandi lama Anda"
                        required
                    />
                    <InputError message={errors.current_password} className="mt-1.5" />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                        <label
                            htmlFor="password"
                            className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1"
                        >
                            Kata Sandi Baru <span className="text-orange-500">*</span>
                        </label>
                        <input
                            id="password"
                            ref={passwordInput}
                            value={data.password}
                            onChange={(e) => setData('password', e.target.value)}
                            type="password"
                            className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-800 rounded-xl text-xs text-neutral-900 dark:text-white focus:ring-2 focus:ring-orange-500 focus:outline-none transition"
                            autoComplete="new-password"
                            placeholder="Minimal 6 karakter"
                            required
                        />
                        <InputError message={errors.password} className="mt-1.5" />
                    </div>

                    <div>
                        <label
                            htmlFor="password_confirmation"
                            className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1"
                        >
                            Konfirmasi Kata Sandi Baru <span className="text-orange-500">*</span>
                        </label>
                        <input
                            id="password_confirmation"
                            value={data.password_confirmation}
                            onChange={(e) => setData('password_confirmation', e.target.value)}
                            type="password"
                            className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-800 rounded-xl text-xs text-neutral-900 dark:text-white focus:ring-2 focus:ring-orange-500 focus:outline-none transition"
                            autoComplete="new-password"
                            placeholder="Ulangi kata sandi baru"
                            required
                        />
                        <InputError message={errors.password_confirmation} className="mt-1.5" />
                    </div>
                </div>

                <div className="flex items-center gap-3 pt-2">
                    <button
                        type="submit"
                        disabled={processing}
                        className="py-2.5 px-5 bg-neutral-900 hover:bg-neutral-800 dark:bg-white dark:hover:bg-neutral-100 text-white dark:text-neutral-900 font-bold text-xs rounded-xl shadow-xs transition disabled:opacity-50 active:scale-[0.98]"
                    >
                        {processing ? 'Menyimpan...' : 'Perbarui Kata Sandi'}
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
                            <span>Kata sandi atau PIN berhasil diperbarui.</span>
                        </p>
                    </Transition>
                </div>
            </form>
        </section>
    );
}
