import React from 'react';
import BaseModal from './BaseModal';
import { Camera, Download, ExternalLink } from 'lucide-react';

interface PhotoPreviewModalProps {
    isOpen: boolean;
    onClose: () => void;
    imageUrl: string | null;
    title?: string;
    subtitle?: string;
}

export default function PhotoPreviewModal({
    isOpen,
    onClose,
    imageUrl,
    title = 'Foto Formulir Model C.Hasil-DPRD',
    subtitle = 'Dokumen Hasil Hitung TPS Asli dari Saksi Lapangan',
}: PhotoPreviewModalProps) {
    if (!imageUrl) return null;

    return (
        <BaseModal
            isOpen={isOpen}
            onClose={onClose}
            maxWidth="3xl"
            icon={<Camera className="w-5 h-5 text-orange-600" />}
            title={title}
            subtitle={subtitle}
            footer={
                <div className="flex items-center justify-between w-full">
                    <a
                        href={imageUrl}
                        target="_blank"
                        rel="noreferrer"
                        download
                        className="px-3.5 py-2 rounded-xl border border-neutral-300 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-xs font-semibold text-neutral-700 dark:text-neutral-300 transition flex items-center gap-1.5"
                    >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Buka Ukuran Asli</span>
                    </a>

                    <button
                        type="button"
                        onClick={onClose}
                        className="px-4 py-2 bg-neutral-200 dark:bg-neutral-800 hover:bg-neutral-300 dark:hover:bg-neutral-700 text-xs font-bold rounded-xl transition cursor-pointer"
                    >
                        Tutup Pratinjau
                    </button>
                </div>
            }
        >
            <div className="flex items-center justify-center bg-black/60 dark:bg-black/80 rounded-2xl p-2 min-h-[350px] max-h-[70vh] overflow-auto">
                <img
                    src={imageUrl}
                    alt={title}
                    className="max-w-full max-h-[68vh] object-contain rounded-xl shadow-lg transition-transform"
                />
            </div>
        </BaseModal>
    );
}
