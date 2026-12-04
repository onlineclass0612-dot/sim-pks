import React from 'react';
import BaseModal from '@/Components/BaseModal';
import { Trash2, ShieldAlert } from 'lucide-react';

export interface DeleteTargetInfo {
    type: 'kecamatan' | 'desa' | 'tps';
    id: string | number;
    title: string;
    details: string;
}

interface GuardedDeleteModalProps {
    isOpen: boolean;
    onClose: () => void;
    deleteTarget: DeleteTargetInfo | null;
    onConfirm: () => void;
}

export default function GuardedDeleteModal({
    isOpen,
    onClose,
    deleteTarget,
    onConfirm,
}: GuardedDeleteModalProps) {
    if (!deleteTarget) return null;

    return (
        <BaseModal
            isOpen={isOpen}
            onClose={onClose}
            maxWidth="md"
            icon={<Trash2 className="w-5 h-5 text-rose-600" />}
            title={deleteTarget.title}
            subtitle="Proteksi Integritas Data Wilayah"
            footer={
                <div className="flex justify-end gap-2 w-full">
                    <button
                        type="button"
                        onClick={onClose}
                        className="px-4 py-2 text-xs font-medium text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-xl transition"
                    >
                        Batal
                    </button>
                    <button
                        type="button"
                        onClick={onConfirm}
                        className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold rounded-xl transition shadow-sm cursor-pointer"
                    >
                        Ya, Lanjutkan Hapus
                    </button>
                </div>
            }
        >
            <p className="text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed">
                {deleteTarget.details}
            </p>

            <div className="p-3 bg-neutral-100 dark:bg-neutral-800/60 rounded-xl text-[11px] text-neutral-500 dark:text-neutral-400 flex items-start gap-2">
                <ShieldAlert className="w-4 h-4 text-orange-500 shrink-0 mt-0.5" />
                <span>
                    Sistem secara otomatis akan <strong>menolak penghapusan</strong> jika data ini masih terhubung dengan data pemilu lain.
                </span>
            </div>
        </BaseModal>
    );
}
