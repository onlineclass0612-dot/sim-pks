import React, { ReactNode, useEffect, useState } from 'react';
import BaseModal from '@/Components/BaseModal';
import SegmentedTabs, { SegmentedTabItem } from '@/Components/SegmentedTabs';
import AppButton from '@/Components/AppButton';
import {
    AlertCircle,
    Check,
    CheckCircle2,
    Download,
    FileCheck2,
    FileSpreadsheet,
    RefreshCw,
    Upload,
} from 'lucide-react';

export type DataTransferTabKey = 'export' | 'import';

export interface ExportTabConfig {
    title: string;
    description: string;
    buttonLabel?: string;
    isExporting: boolean;
    onExport: () => Promise<void> | void;
    infoBadges?: string[];
    extraContent?: ReactNode;
    successMessage?: string | null;
}

export interface ImportTabConfig {
    topSlot?: ReactNode;
    templateTitle?: string;
    templateDescription: string;
    templateButtonLabel?: string;
    onDownloadTemplate: () => Promise<void> | void;
    uploadTitle?: string;
    uploadDescription?: string;
    onFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
    parsingFile: boolean;
    fileError: string | null;
    totalCount: number;
    validCount: number;
    invalidCount: number;
    extraSummaryBadge?: ReactNode;
    previewTable?: ReactNode;
    uploadingImport: boolean;
    submitLabel?: string;
    onSubmitImport: () => void;
    footerNote?: string;
}

interface ExportImportModalProps {
    isOpen: boolean;
    onClose: () => void;
    title: ReactNode;
    subtitle?: string;
    defaultTab?: DataTransferTabKey;
    maxWidth?: 'md' | 'lg' | 'xl' | '2xl' | '3xl' | '4xl';
    exportTab?: ExportTabConfig;
    importTab?: ImportTabConfig;
}

export default function ExportImportModal({
    isOpen,
    onClose,
    title,
    subtitle,
    defaultTab,
    maxWidth = '3xl',
    exportTab,
    importTab,
}: ExportImportModalProps) {
    const availableTabs: SegmentedTabItem<DataTransferTabKey>[] = [];

    if (exportTab) {
        availableTabs.push({
            value: 'export',
            label: 'Export Excel',
            icon: <Download className="w-3.5 h-3.5" />,
            activeTone: 'orange',
        });
    }

    if (importTab) {
        availableTabs.push({
            value: 'import',
            label: 'Import Excel',
            icon: <Upload className="w-3.5 h-3.5" />,
            activeTone: 'orange',
        });
    }

    const resolveInitialTab = (): DataTransferTabKey => {
        if (defaultTab === 'import' && importTab) return 'import';
        if (defaultTab === 'export' && exportTab) return 'export';
        if (exportTab) return 'export';
        return 'import';
    };

    const [activeTab, setActiveTab] = useState<DataTransferTabKey>(resolveInitialTab);

    useEffect(() => {
        if (!isOpen) return;
        if (activeTab === 'import' && !importTab && exportTab) {
            setActiveTab('export');
        } else if (activeTab === 'export' && !exportTab && importTab) {
            setActiveTab('import');
        }
    }, [isOpen, exportTab, importTab, activeTab]);

    const currentTab: DataTransferTabKey =
        activeTab === 'import' && importTab
            ? 'import'
            : exportTab
            ? 'export'
            : 'import';

    const footerContent =
        currentTab === 'import' && importTab ? (
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2.5 w-full">
                <span className="text-[11px] text-neutral-400">
                    {importTab.footerNote || 'Hanya baris berstatus valid yang akan diproses ke database.'}
                </span>

                <div className="flex items-center justify-end gap-2 shrink-0">
                    <AppButton
                        variant="secondary"
                        size="sm"
                        onClick={onClose}
                        disabled={importTab.uploadingImport}
                    >
                        <span>Batal</span>
                    </AppButton>
                    <AppButton
                        variant="primary"
                        size="sm"
                        onClick={importTab.onSubmitImport}
                        disabled={importTab.validCount === 0}
                        loading={importTab.uploadingImport}
                        loadingText="Memproses Data..."
                        icon={<FileCheck2 className="w-4 h-4" />}
                        className="bg-emerald-600 hover:bg-emerald-700"
                    >
                        <span>
                            {importTab.submitLabel || `Proses Import (${importTab.validCount} Data)`}
                        </span>
                    </AppButton>
                </div>
            </div>
        ) : (
            <div className="flex justify-end w-full">
                <AppButton variant="secondary" size="sm" onClick={onClose}>
                    <span>Tutup</span>
                </AppButton>
            </div>
        );

    return (
        <BaseModal
            isOpen={isOpen}
            onClose={onClose}
            maxWidth={maxWidth}
            icon={<FileSpreadsheet className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />}
            title={title}
            subtitle={subtitle}
            footer={footerContent}
        >
            <div className="space-y-4">
                {/* Tab Bar: Otomatis 2 tab jika Export & Import tersedia, atau 1 tab jika hanya 1 fitur */}
                {availableTabs.length > 0 && (
                    <SegmentedTabs
                        items={availableTabs}
                        value={currentTab}
                        onChange={setActiveTab}
                        fullWidth
                        size="md"
                    />
                )}

                {/* TAB 1: EXPORT EXCEL */}
                {currentTab === 'export' && exportTab && (
                    <div className="p-5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-neutral-950/60 space-y-4">
                        <div className="space-y-1.5">
                            <h4 className="text-sm font-bold text-neutral-900 dark:text-white flex items-center gap-2">
                                <Download className="w-4 h-4 text-orange-600 shrink-0" />
                                <span>{exportTab.title}</span>
                            </h4>
                            <p className="text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
                                {exportTab.description}
                            </p>
                        </div>

                        {exportTab.infoBadges && exportTab.infoBadges.length > 0 && (
                            <div className="flex flex-wrap items-center gap-2">
                                {exportTab.infoBadges.map((badge, idx) => (
                                    <span
                                        key={idx}
                                        className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300"
                                    >
                                        {badge}
                                    </span>
                                ))}
                            </div>
                        )}

                        {exportTab.extraContent}

                        {exportTab.successMessage && (
                            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 dark:text-emerald-400 text-xs font-medium flex items-center gap-2">
                                <CheckCircle2 className="w-4 h-4 shrink-0" />
                                <span>{exportTab.successMessage}</span>
                            </div>
                        )}

                        <div className="pt-1">
                            <AppButton
                                variant="primary"
                                size="md"
                                fullWidth
                                onClick={exportTab.onExport}
                                loading={exportTab.isExporting}
                                loadingText="Menyiapkan Berkas Excel..."
                                icon={<Download className="w-4 h-4" />}
                            >
                                <span>{exportTab.buttonLabel || 'Unduh Rekap Excel (.xlsx)'}</span>
                            </AppButton>
                        </div>
                    </div>
                )}

                {/* TAB 2: IMPORT EXCEL */}
                {currentTab === 'import' && importTab && (
                    <div className="space-y-4">
                        {importTab.topSlot}

                        {/* Langkah Unduh Template & Unggah Berkas */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                            <div className="p-4 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950 flex flex-col justify-between space-y-3">
                                <div>
                                    <span className="text-xs font-bold text-neutral-900 dark:text-white flex items-center gap-1.5">
                                        <span className="w-5 h-5 rounded-full bg-orange-600 text-white flex items-center justify-center text-[10px] font-black shrink-0">
                                            1
                                        </span>
                                        <span>{importTab.templateTitle || 'Unduh Template Resmi'}</span>
                                    </span>
                                    <p className="text-[11px] text-neutral-500 mt-1 leading-relaxed">
                                        {importTab.templateDescription}
                                    </p>
                                </div>
                                <AppButton
                                    variant="secondary"
                                    size="sm"
                                    fullWidth
                                    onClick={importTab.onDownloadTemplate}
                                    icon={<Download className="w-3.5 h-3.5 text-orange-600" />}
                                >
                                    <span>{importTab.templateButtonLabel || 'Unduh Template (.xlsx)'}</span>
                                </AppButton>
                            </div>

                            <div className="p-4 rounded-2xl border border-dashed border-orange-300 dark:border-orange-800/60 bg-orange-50/30 dark:bg-orange-950/20 flex flex-col justify-between space-y-3">
                                <div>
                                    <span className="text-xs font-bold text-neutral-900 dark:text-white flex items-center gap-1.5">
                                        <span className="w-5 h-5 rounded-full bg-orange-600 text-white flex items-center justify-center text-[10px] font-black shrink-0">
                                            2
                                        </span>
                                        <span>{importTab.uploadTitle || 'Unggah Berkas Pengisian'}</span>
                                    </span>
                                    <p className="text-[11px] text-neutral-500 mt-1 leading-relaxed">
                                        {importTab.uploadDescription ||
                                            'Pilih berkas spreadsheet (.xlsx) yang telah diisi sesuai kolom template.'}
                                    </p>
                                </div>
                                <label
                                    className={`px-3 py-1.5 bg-orange-600 hover:bg-orange-700 active:scale-[0.98] text-white text-xs font-bold rounded-xl transition inline-flex items-center justify-center gap-1.5 shadow-xs ${
                                        importTab.parsingFile || importTab.uploadingImport
                                            ? 'opacity-50 cursor-not-allowed'
                                            : 'cursor-pointer'
                                    }`}
                                >
                                    <Upload className="w-3.5 h-3.5 shrink-0" />
                                    <span>Pilih Berkas Excel</span>
                                    <input
                                        type="file"
                                        accept=".xlsx, .xls"
                                        onChange={(e) => {
                                            importTab.onFileChange(e);
                                            e.target.value = '';
                                        }}
                                        disabled={importTab.parsingFile || importTab.uploadingImport}
                                        className="hidden"
                                    />
                                </label>
                            </div>
                        </div>

                        {/* Pesan Error Berkas */}
                        {importTab.fileError && (
                            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs flex items-center gap-2">
                                <AlertCircle className="w-4 h-4 shrink-0" />
                                <span>{importTab.fileError}</span>
                            </div>
                        )}

                        {/* Indikator Membaca Berkas */}
                        {importTab.parsingFile && (
                            <div className="py-6 text-center space-y-2">
                                <RefreshCw className="w-5 h-5 animate-spin text-orange-600 mx-auto" />
                                <p className="text-xs text-neutral-500">
                                    Membaca dan memverifikasi baris data berkas Excel...
                                </p>
                            </div>
                        )}

                        {/* Ringkasan & Tabel Pratinjau */}
                        {importTab.totalCount > 0 && !importTab.parsingFile && (
                            <div className="space-y-2.5 pt-1">
                                <div className="flex flex-wrap items-center gap-2 text-xs">
                                    <span className="px-2.5 py-1 rounded-lg bg-neutral-100 dark:bg-neutral-800 font-bold text-neutral-700 dark:text-neutral-300">
                                        Total: {importTab.totalCount} Baris
                                    </span>
                                    <span className="px-2.5 py-1 rounded-lg bg-emerald-100 dark:bg-emerald-950/60 font-bold text-emerald-700 dark:text-emerald-400 inline-flex items-center gap-1">
                                        <Check className="w-3.5 h-3.5" />
                                        <span>Valid: {importTab.validCount}</span>
                                    </span>
                                    {importTab.invalidCount > 0 && (
                                        <span className="px-2.5 py-1 rounded-lg bg-rose-100 dark:bg-rose-950/60 font-bold text-rose-700 dark:text-rose-400 inline-flex items-center gap-1">
                                            <AlertCircle className="w-3.5 h-3.5" />
                                            <span>Tidak Valid: {importTab.invalidCount}</span>
                                        </span>
                                    )}
                                    {importTab.extraSummaryBadge}
                                </div>

                                {importTab.previewTable}
                            </div>
                        )}
                    </div>
                )}
            </div>
        </BaseModal>
    );
}
