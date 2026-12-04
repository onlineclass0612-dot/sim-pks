import React from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, useForm } from '@inertiajs/react';
import { KeyRound, ShieldAlert } from 'lucide-react';

export default function GantiPin() {
    return (
        <AuthenticatedLayout
            header={
                <h2 className="text-xl font-bold leading-tight text-neutral-800 dark:text-neutral-100 flex items-center gap-2">
                    <KeyRound className="w-5 h-5 text-orange-600" />
                    Ganti PIN / Kata Sandi
                </h2>
            }
        >
            <Head title="Ganti PIN" />

            <div className="py-6 px-4 max-w-lg mx-auto">
                <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6 shadow-sm">
                    <p className="text-xs text-neutral-500 mb-4">
                        Perbarui PIN akses lapangan Anda (wajib 6 digit angka numerik).
                    </p>
                    <div className="p-4 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-xs text-neutral-600 dark:text-neutral-300">
                        Formulir ganti PIN sedang disiapkan.
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
