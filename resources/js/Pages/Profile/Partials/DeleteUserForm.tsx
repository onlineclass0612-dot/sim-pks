import InputError from '@/Components/InputError';
import BaseModal from '@/Components/BaseModal';
import { useForm } from '@inertiajs/react';
import { FormEventHandler, useRef, useState } from 'react';
import { AlertTriangle } from 'lucide-react';

export default function DeleteUserForm({
    className = '',
}: {
    className?: string;
}) {
    const [confirmingUserDeletion, setConfirmingUserDeletion] = useState(false);
    const passwordInput = useRef<HTMLInputElement>(null);

    const {
        data,
        setData,
        delete: destroy,
        processing,
        reset,
        errors,
        clearErrors,
    } = useForm({
        password: '',
    });

    const confirmUserDeletion = () => {
        setConfirmingUserDeletion(true);
    };

    const deleteUser: FormEventHandler = (e) => {
        e.preventDefault();

        destroy(route('profile.destroy'), {
            preserveScroll: true,
            onSuccess: () => closeModal(),
            onError: () => passwordInput.current?.focus(),
            onFinish: () => reset(),
        });
    };

    const closeModal = () => {
        setConfirmingUserDeletion(false);
        clearErrors();
        reset();
    };

    return (
        <section className={`space-y-4 ${className}`}>
            <header className="border-b border-neutral-100 dark:border-neutral-800 pb-4">
                <div className="flex items-center gap-2">
                    <div className="p-2 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20">
                        <AlertTriangle className="w-5 h-5" />
                    </div>
                    <div>
                        <h2 className="text-base font-bold text-neutral-900 dark:text-white">
                            Hapus Akun Pengguna
                        </h2>
                        <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                            Menghapus akun Anda secara permanen dari sistem SIM PKS.
                        </p>
                    </div>
                </div>
            </header>

            <div className="p-4 bg-rose-50/50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/50 rounded-2xl text-xs text-rose-700 dark:text-rose-300 space-y-2">
                <p className="font-semibold">Perhatian:</p>
                <p className="text-[11px] leading-relaxed">
                    Setelah akun Anda dihapus, semua data sesi dan hak akses akan dicabut secara permanen. Akun personil resmi (Saksi TPS / Relawan) sebaiknya dinonaktifkan oleh Admin Wilayah agar riwayat pengawalan data suara tetap terjaga.
                </p>
            </div>

            <button
                type="button"
                onClick={confirmUserDeletion}
                className="py-2.5 px-4 bg-rose-600 hover:bg-rose-500 active:scale-[0.98] text-white font-bold text-xs rounded-xl shadow-xs transition"
            >
                Hapus Akun Saya
            </button>

            <BaseModal
                isOpen={confirmingUserDeletion}
                onClose={closeModal}
                title="Konfirmasi Penghapusan Akun"
                subtitle="Tindakan ini tidak dapat dibatalkan."
                icon={<AlertTriangle className="w-5 h-5 text-rose-600" />}
                maxWidth="md"
            >
                <form onSubmit={deleteUser} className="space-y-4">
                    <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
                        Apakah Anda yakin ingin menghapus akun Anda? Masukkan kata sandi akun Anda untuk mengonfirmasi penghapusan permanen.
                    </p>

                    <div>
                        <input
                            id="password"
                            type="password"
                            name="password"
                            ref={passwordInput}
                            value={data.password}
                            onChange={(e) => setData('password', e.target.value)}
                            className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-800 rounded-xl text-xs text-neutral-900 dark:text-white focus:ring-2 focus:ring-rose-500 focus:outline-none"
                            placeholder="Kata Sandi Akun"
                            required
                        />
                        <InputError message={errors.password} className="mt-1.5" />
                    </div>

                    <div className="flex gap-2.5 pt-2">
                        <button
                            type="button"
                            onClick={closeModal}
                            className="flex-1 py-2.5 bg-neutral-100 hover:bg-neutral-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-300 font-medium text-xs rounded-xl transition"
                        >
                            Batal
                        </button>
                        <button
                            type="submit"
                            disabled={processing}
                            className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs rounded-xl shadow-xs transition disabled:opacity-50"
                        >
                            {processing ? 'Menghapus...' : 'Ya, Hapus Akun'}
                        </button>
                    </div>
                </form>
            </BaseModal>
        </section>
    );
}
