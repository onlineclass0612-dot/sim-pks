import React, { useState } from 'react';
import BaseModal from '@/Components/BaseModal';
import { FileCheck2, FileSpreadsheet, Copy, Check } from 'lucide-react';
import { ImportCredentialItem } from '@/types/user';

interface ImportSummaryModalProps {
    credentials: ImportCredentialItem[] | null;
    onClose: () => void;
    exportCredentialsExcel: (items: ImportCredentialItem[]) => void;
    copyAllCredentialsToWhatsApp: (items: ImportCredentialItem[]) => void;
}

export default function ImportSummaryModal({
    credentials,
    onClose,
    exportCredentialsExcel,
    copyAllCredentialsToWhatsApp,
}: ImportSummaryModalProps) {
    const [copied, setCopied] = useState<boolean>(false);

    if (!credentials || credentials.length === 0) return null;

    const handleCopy = () => {
        copyAllCredentialsToWhatsApp(credentials);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    return (
        <BaseModal
            isOpen={!!credentials && credentials.length > 0}
            onClose={onClose}
            maxWidth="2xl"
            className="text-center"
        >
            <div className="inline-flex p-3 rounded-2xl bg-emerald-500/10 text-emerald-500 mb-2 border border-emerald-500/20">
                <FileCheck2 className="w-8 h-8" />
            </div>
            <div>
                <h3 className="text-lg font-bold text-neutral-900 dark:text-white mb-0.5">
                    Import Personil Sukses ({credentials.length} Petugas)
                </h3>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                    Akun pengguna dan kata sandi 6-digit acak berhasil dibuat. Segera unduh rekap berkas atau salin teks kredensial untuk didistribusikan kepada personil.
                </p>
            </div>

            {/* Tabel Rekap Kredensial */}
            <div className="max-h-56 overflow-y-auto border border-neutral-200 dark:border-neutral-800 rounded-2xl text-left bg-neutral-50 dark:bg-neutral-950">
                <table className="w-full text-xs">
                    <thead className="bg-neutral-100 dark:bg-neutral-900 text-neutral-500 dark:text-neutral-400 uppercase text-[10px] tracking-wider sticky top-0 border-b border-neutral-200 dark:border-neutral-800">
                        <tr>
                            <th className="py-2 px-3">#</th>
                            <th className="py-2 px-3">Nama Petugas</th>
                            <th className="py-2 px-3">No. WhatsApp (Login)</th>
                            <th className="py-2 px-3">Kata Sandi</th>
                            <th className="py-2 px-3">Wilayah</th>
                            <th className="py-2 px-3">TPS</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-200 dark:divide-neutral-900">
                        {credentials.map((c, idx) => (
                            <tr key={c.id || idx} className="hover:bg-neutral-100 dark:hover:bg-neutral-900/40">
                                <td className="py-2 px-3 text-neutral-400 text-[11px]">{idx + 1}</td>
                                <td className="py-2 px-3 font-semibold text-neutral-900 dark:text-white">{c.name}</td>
                                <td className="py-2 px-3 font-mono text-neutral-600 dark:text-neutral-300">{c.phone_number}</td>
                                <td className="py-2 px-3 font-mono font-black text-emerald-600 dark:text-emerald-400 tracking-wider">
                                    {c.pin}
                                </td>
                                <td className="py-2 px-3 text-neutral-500 dark:text-neutral-400 text-[11px]">{c.desa}</td>
                                <td className="py-2 px-3 font-semibold text-orange-600 dark:text-orange-400 text-[11px]">{c.tps}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {/* Tombol Aksi Download & Share */}
            <div className="space-y-2 pt-2">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <button
                        type="button"
                        onClick={() => exportCredentialsExcel(credentials)}
                        className="py-2.5 px-4 bg-emerald-600 hover:bg-emerald-500 active:scale-[0.98] text-white font-bold text-xs rounded-xl flex items-center justify-center gap-2 shadow-xs transition"
                    >
                        <FileSpreadsheet className="w-4 h-4" />
                        <span>Unduh Rekap & Sandi (Excel)</span>
                    </button>
                    <button
                        type="button"
                        onClick={handleCopy}
                        className="py-2.5 px-4 bg-orange-600 hover:bg-orange-500 active:scale-[0.98] text-white font-bold text-xs rounded-xl flex items-center justify-center gap-2 shadow-xs transition"
                    >
                        {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                        <span>{copied ? 'Tersalin ke Clipboard!' : 'Salin Format Teks WhatsApp'}</span>
                    </button>
                </div>
                <button
                    type="button"
                    onClick={onClose}
                    className="w-full py-2 bg-neutral-100 hover:bg-neutral-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-300 font-medium text-xs rounded-xl transition"
                >
                    Selesai & Tutup Jendela
                </button>
            </div>
        </BaseModal>
    );
}
