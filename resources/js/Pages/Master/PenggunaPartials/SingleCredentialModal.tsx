import React, { useState } from 'react';
import BaseModal from '@/Components/BaseModal';
import { KeyRound, Copy, Check, MessageCircle } from 'lucide-react';
import { NewCredentials } from '@/types/user';

interface SingleCredentialModalProps {
    credential: NewCredentials | null;
    onClose: () => void;
}

export default function SingleCredentialModal({
    credential,
    onClose,
}: SingleCredentialModalProps) {
    const [copied, setCopied] = useState<boolean>(false);

    if (!credential) return null;

    const cleanPhone = credential.identifier.replace(/\D/g, '').replace(/^0/, '62');
    const loginUrl = typeof window !== 'undefined' ? `${window.location.origin}/login` : 'https://simpks.bondowosokab.go.id/login';

    const waMessage = `Assalamu'alaikum Wr. Wb.
Halo Bpk/Ibu *${credential.name}*,

Berikut adalah kredensial akses akun *SIM PKS Kabupaten Bondowoso* Anda:
• Peran: *${credential.role_label}*
• Nomor Login (WA): *${credential.identifier}*
• Kata Sandi Baru: *${credential.secret}*

Silakan masuk ke aplikasi melalui tautan berikut:
${loginUrl}

Centang opsi "Ingat Saya" agar tetap masuk di perangkat ini tanpa perlu mengetik sandi berulang kali. Harap simpan informasi akun ini dengan baik.`;

    const waUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(waMessage)}`;

    const handleCopy = () => {
        navigator.clipboard.writeText(waMessage);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    return (
        <BaseModal
            isOpen={!!credential}
            onClose={onClose}
            maxWidth="sm"
            className="text-center"
        >
            <div className="inline-flex p-3 rounded-2xl bg-orange-600/10 text-orange-500 mb-2 border border-orange-500/20">
                <KeyRound className="w-8 h-8" />
            </div>
            <h3 className="text-base font-bold text-neutral-900 dark:text-white mb-1">
                Kredensial Pengguna Baru
            </h3>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 mb-4">
                Kirim langsung atau salin kredensial ini untuk diberikan kepada petugas.
            </p>

            <div className="p-4 bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 rounded-2xl text-left space-y-2 mb-4 font-mono text-xs">
                <div>
                    <span className="text-neutral-500 block text-[10px] uppercase">Nama Petugas:</span>
                    <span className="text-neutral-900 dark:text-white font-semibold">{credential.name}</span>
                </div>
                <div>
                    <span className="text-neutral-500 block text-[10px] uppercase">Peran:</span>
                    <span className="text-orange-600 dark:text-orange-400 font-semibold">{credential.role_label}</span>
                </div>
                <div>
                    <span className="text-neutral-500 block text-[10px] uppercase">Nomor WhatsApp:</span>
                    <span className="text-neutral-900 dark:text-white font-semibold">{credential.identifier}</span>
                </div>
                <div>
                    <span className="text-neutral-500 block text-[10px] uppercase">{credential.type}:</span>
                    <span className="text-emerald-600 dark:text-emerald-400 font-bold text-sm tracking-wider">{credential.secret}</span>
                </div>
            </div>

            <div className="space-y-2">
                <a
                    href={waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 active:scale-[0.98] text-white font-bold text-xs rounded-xl flex items-center justify-center gap-2 shadow-xs transition"
                >
                    <MessageCircle className="w-4 h-4" />
                    <span>Kirim ke WhatsApp Petugas</span>
                </a>
                <button
                    type="button"
                    onClick={handleCopy}
                    className="w-full py-2.5 bg-orange-600 hover:bg-orange-500 active:scale-[0.98] text-white font-bold text-xs rounded-xl flex items-center justify-center gap-2 shadow-xs transition cursor-pointer"
                >
                    {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    {copied ? 'Teks WhatsApp Tersalin!' : 'Salin Format Pesan'}
                </button>
                <button
                    type="button"
                    onClick={onClose}
                    className="w-full py-2.5 bg-neutral-100 hover:bg-neutral-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-300 font-medium text-xs rounded-xl transition cursor-pointer"
                >
                    Selesai & Tutup
                </button>
            </div>
        </BaseModal>
    );
}
