import React from 'react';
import BaseModal from '@/Components/BaseModal';
import { Lock, Unlock } from 'lucide-react';

interface LockConfirmModalProps {
    isOpen: boolean;
    onClose: () => void;
    isLocked: boolean;
    onConfirm: () => void;
}

export default function LockConfirmModal({
    isOpen,
    onClose,
    isLocked,
    onConfirm,
}: LockConfirmModalProps) {
    return (
        <BaseModal
            isOpen={isOpen}
            onClose={onClose}
            maxWidth="md"
            icon={
                isLocked ? (
                    <Unlock className="w-5 h-5 text-emerald-600" />
                ) : (
                    <Lock className="w-5 h-5 text-rose-600" />
                )
            }
            title={isLocked ? 'Buka Kunci Master Data?' : 'Kunci Master Data Wilayah?'}
            subtitle="Otoritas Khusus Admin Kabupaten/Kota"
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
                        className={`px-4 py-2 text-white text-xs font-bold rounded-xl transition shadow-sm cursor-pointer ${
                            isLocked ? 'bg-emerald-600 hover:bg-emerald-500' : 'bg-rose-600 hover:bg-rose-500'
                        }`}
                    >
                        {isLocked ? 'Ya, Buka Kunci' : 'Ya, Kunci Sekarang'}
                    </button>
                </div>
            }
        >
            <p className="text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed">
                {isLocked ? (
                    'Membuka kunci akan mengaktifkan kembali tombol Tambah, Edit, Hapus, dan Impor pada Dapil, Kecamatan, Desa, dan TPS. Pastikan pemutakhiran data dilakukan dengan teliti.'
                ) : (
                    'Mengunci master data sangat dianjurkan menjelang hari pemungutan suara (Hari-H) agar konfigurasi Dapil, alokasi kursi, dan struktur TPS tidak dapat dimodifikasi demi mencegah kesalahan klik di lapangan.'
                )}
            </p>
        </BaseModal>
    );
}
