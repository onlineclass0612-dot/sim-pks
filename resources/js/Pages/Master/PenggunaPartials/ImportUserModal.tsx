import React from 'react';
import ExportImportModal from '@/Components/ExportImportModal';
import { AlertCircle, Check, Users, Vote } from 'lucide-react';
import { ParsedRow } from '@/types/user';

interface ImportUserModalProps {
    isOpen: boolean;
    onClose: () => void;
    importRole: 'saksi' | 'relawan';
    setImportRole: (role: 'saksi' | 'relawan') => void;
    downloadTemplate: (role: 'saksi' | 'relawan') => void;
    handleFileUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
    parsedRows: ParsedRow[];
    parsingFile: boolean;
    fileError: string | null;
    uploadingImport: boolean;
    submitImport: () => void;
    isOperatorDpra?: boolean;
    operatorDesaNama?: string;
    isExportingUsers: boolean;
    exportSuccessMsg: string | null;
    onExportUsers: () => Promise<void> | void;
    exportInfoBadges?: string[];
}

export default function ImportUserModal({
    isOpen,
    onClose,
    importRole,
    setImportRole,
    downloadTemplate,
    handleFileUpload,
    parsedRows,
    parsingFile,
    fileError,
    uploadingImport,
    submitImport,
    isOperatorDpra = false,
    operatorDesaNama = 'Desa Anda',
    isExportingUsers,
    exportSuccessMsg,
    onExportUsers,
    exportInfoBadges = [],
}: ImportUserModalProps) {
    const validCount = parsedRows.filter((r) => r.status === 'valid').length;
    const invalidCount = parsedRows.filter((r) => r.status === 'invalid').length;

    return (
        <ExportImportModal
            isOpen={isOpen}
            onClose={onClose}
            maxWidth="3xl"
            title="Export & Import Akun Pengguna"
            subtitle="Unduh rekapitulasi personil atau daftarkan Saksi TPS & Relawan secara massal melalui berkas Excel."
            exportTab={{
                title: 'Unduh Rekap Daftar Akun Pengguna',
                description:
                    'Mengekspor data akun personil sesuai cakupan wilayah Anda (meliputi nama, nomor WhatsApp, peran, kecamatan, desa, penugasan TPS, dan status keaktifan).',
                infoBadges: exportInfoBadges,
                buttonLabel: 'Unduh Rekap Pengguna (.xlsx)',
                isExporting: isExportingUsers,
                onExport: onExportUsers,
                successMessage: exportSuccessMsg,
            }}
            importTab={{
                topSlot: (
                    <div>
                        <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1.5">
                            Pilih Kategori Personil yang Diimpor:
                        </label>
                        <div className="grid grid-cols-2 gap-2.5">
                            <button
                                type="button"
                                onClick={() => setImportRole('saksi')}
                                className={`p-3 rounded-2xl border text-left transition flex items-start gap-2.5 cursor-pointer ${
                                    importRole === 'saksi'
                                        ? 'border-orange-500 bg-orange-50/50 dark:bg-orange-950/20 text-orange-700 dark:text-orange-300 ring-1 ring-orange-500'
                                        : 'border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950 text-neutral-600 dark:text-neutral-400 hover:border-neutral-300 dark:hover:border-neutral-700'
                                }`}
                            >
                                <Vote className="w-4 h-4 mt-0.5 text-orange-600 shrink-0" />
                                <div>
                                    <div className="font-bold text-xs">Saksi TPS</div>
                                    <div className="text-[10px] text-neutral-500 leading-tight mt-0.5">
                                        Kawal C1 Plano di TPS (1 TPS = 1 Saksi Utama)
                                    </div>
                                </div>
                            </button>
                            <button
                                type="button"
                                onClick={() => setImportRole('relawan')}
                                className={`p-3 rounded-2xl border text-left transition flex items-start gap-2.5 cursor-pointer ${
                                    importRole === 'relawan'
                                        ? 'border-blue-500 bg-blue-50/50 dark:bg-blue-950/20 text-blue-700 dark:text-blue-300 ring-1 ring-blue-500'
                                        : 'border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950 text-neutral-600 dark:text-neutral-400 hover:border-neutral-300 dark:hover:border-neutral-700'
                                }`}
                            >
                                <Users className="w-4 h-4 mt-0.5 text-blue-600 shrink-0" />
                                <div>
                                    <div className="font-bold text-xs">Relawan Lapangan</div>
                                    <div className="text-[10px] text-neutral-500 leading-tight mt-0.5">
                                        Canvassing & Door-to-Door Pemilih Desa
                                    </div>
                                </div>
                            </button>
                        </div>
                    </div>
                ),
                templateDescription:
                    'Unduh contoh format file .xlsx siap isi dengan susunan kolom standar sesuai kategori personil.',
                templateButtonLabel: `Unduh Template (${importRole === 'saksi' ? 'Saksi' : 'Relawan'})`,
                onDownloadTemplate: () => downloadTemplate(importRole),
                uploadDescription:
                    'Pilih berkas Excel (.xlsx) daftar Saksi TPS atau Relawan yang telah diisi lengkap.',
                onFileChange: handleFileUpload,
                parsingFile,
                fileError,
                totalCount: parsedRows.length,
                validCount,
                invalidCount,
                previewTable: (
                    <div className="max-h-52 overflow-y-auto border border-neutral-200 dark:border-neutral-800 rounded-xl overflow-x-auto">
                        <table className="w-full text-left text-[11px]">
                            <thead className="bg-neutral-100 dark:bg-neutral-800 text-neutral-500 sticky top-0 font-semibold text-[10px]">
                                <tr>
                                    <th className="py-2 px-3">#</th>
                                    <th className="py-2 px-3">Status</th>
                                    <th className="py-2 px-3">Nama</th>
                                    <th className="py-2 px-3">No. WhatsApp</th>
                                    <th className="py-2 px-3">Desa</th>
                                    {importRole === 'saksi' && <th className="py-2 px-3">TPS</th>}
                                    <th className="py-2 px-3">Keterangan</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                                {parsedRows.map((row, idx) => (
                                    <tr
                                        key={idx}
                                        className={row.status === 'invalid' ? 'bg-rose-50/60 dark:bg-rose-950/20' : ''}
                                    >
                                        <td className="py-1.5 px-3 text-neutral-400">{idx + 1}</td>
                                        <td className="py-1.5 px-3">
                                            {row.status === 'valid' ? (
                                                <span className="text-emerald-600 dark:text-emerald-400 font-bold inline-flex items-center gap-1">
                                                    <Check className="w-3 h-3" /> Valid
                                                </span>
                                            ) : (
                                                <span className="text-rose-600 dark:text-rose-400 font-bold inline-flex items-center gap-1">
                                                    <AlertCircle className="w-3 h-3" /> Batal
                                                </span>
                                            )}
                                        </td>
                                        <td className="py-1.5 px-3 font-medium text-neutral-900 dark:text-white">
                                            {row.name || '-'}
                                        </td>
                                        <td className="py-1.5 px-3 font-mono text-neutral-600 dark:text-neutral-400">
                                            {row.phone_number || '-'}
                                        </td>
                                        <td className="py-1.5 px-3 text-neutral-600 dark:text-neutral-400">
                                            {row.desa_nama || (isOperatorDpra ? operatorDesaNama : '-')}
                                        </td>
                                        {importRole === 'saksi' && (
                                            <td className="py-1.5 px-3 font-semibold text-orange-600">
                                                {row.nomor_tps ? `TPS ${row.nomor_tps}` : '-'}
                                            </td>
                                        )}
                                        <td className="py-1.5 px-3 text-neutral-500 text-[10px]">
                                            {row.errorMsg || 'Siap didaftarkan'}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ),
                uploadingImport,
                submitLabel: `Proses Import (${validCount} Personil)`,
                onSubmitImport: submitImport,
                footerNote:
                    'Kata sandi 6-digit acak akan dibuat otomatis dan dapat diunduh setelah proses impor selesai.',
            }}
        />
    );
}
