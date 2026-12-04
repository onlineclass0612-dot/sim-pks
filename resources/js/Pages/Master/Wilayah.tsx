import React, { useState } from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, router, usePage } from '@inertiajs/react';
import { 
    MapPin, 
    Layers, 
    Building2, 
    Lock, 
    Unlock, 
    Vote, 
    FileSpreadsheet,
    CheckCircle2, 
    AlertCircle, 
} from 'lucide-react';
import { PageProps } from '@/types';
import { Dapil, Wilayah, TPS } from '@/types/master';
import { downloadStyledExcel } from '@/lib/excelHelper';

// Reusable Components & Partials
import AppButton from '@/Components/AppButton';
import StatCard from '@/Components/StatCard';
import DapilCardsSection from './Partials/DapilCardsSection';
import KecamatanTab from './Partials/KecamatanTab';
import DesaTab from './Partials/DesaTab';
import TpsTab from './Partials/TpsTab';
import ImportWilayahModal from './Partials/ImportWilayahModal';
import DapilModal from './Partials/DapilModal';
import KecamatanModal from './Partials/KecamatanModal';
import AssignDapilModal from './Partials/AssignDapilModal';
import DesaModal from './Partials/DesaModal';
import TpsModal from './Partials/TpsModal';
import GuardedDeleteModal, { DeleteTargetInfo } from './Partials/GuardedDeleteModal';
import LockConfirmModal from './Partials/LockConfirmModal';

interface Props {
    dapilList: Dapil[];
    kecamatanList: Wilayah[];
    selectedKecId?: string | null;
    selectedDesaId?: string | null;
    activeTab?: 'kecamatan' | 'desa' | 'tps';
    tpsList: TPS[];
    totalKursiKabupaten: number;
    isMasterDataLocked: boolean;
    flash?: {
        success?: string;
        error?: string;
        import_errors?: string[];
    };
    importErrors?: string[] | null;
}

export default function WilayahPage({ 
    dapilList, 
    kecamatanList,
    selectedKecId: initialKecId,
    selectedDesaId: initialDesaId,
    activeTab: initialTab = 'kecamatan',
    tpsList,
    totalKursiKabupaten, 
    isMasterDataLocked, 
    flash,
    importErrors: sessionImportErrors
}: Props) {
    const { auth } = usePage<PageProps>().props;
    const isAdminKabupaten = auth.user?.role === 'admin_dpk';

    // Tab & Hierarchy Filter State
    const [activeTab, setActiveTab] = useState<'kecamatan' | 'desa' | 'tps'>(initialTab);
    const [selectedKecId, setSelectedKecId] = useState<string>(initialKecId || '');
    const [selectedDesaId, setSelectedDesaId] = useState<string>(initialDesaId || '');
    const [isExporting, setIsExporting] = useState<boolean>(false);
    const [exportSuccessMsg, setExportSuccessMsg] = useState<string | null>(null);

    // Modal Control States
    const [showImportModal, setShowImportModal] = useState<boolean>(false);
    const [showLockConfirmModal, setShowLockConfirmModal] = useState<boolean>(false);

    // Dapil Modal
    const [dapilModalMode, setDapilModalMode] = useState<'add' | 'edit'>('edit');
    const [editingDapil, setEditingDapil] = useState<Dapil | null>(null);
    const [showDapilModal, setShowDapilModal] = useState<boolean>(false);

    // Kecamatan Modal
    const [kecamatanModalMode, setKecamatanModalMode] = useState<'add' | 'edit'>('add');
    const [editingKecamatan, setEditingKecamatan] = useState<Wilayah | null>(null);
    const [showKecamatanModal, setShowKecamatanModal] = useState<boolean>(false);

    // Assign Dapil Modal
    const [assigningKecamatan, setAssigningKecamatan] = useState<Wilayah | null>(null);
    const [showAssignDapilModal, setShowAssignDapilModal] = useState<boolean>(false);

    // Desa Modal
    const [desaModalMode, setDesaModalMode] = useState<'add' | 'edit'>('add');
    const [editingDesa, setEditingDesa] = useState<Wilayah | null>(null);
    const [showDesaModal, setShowDesaModal] = useState<boolean>(false);

    // TPS Modal
    const [tpsModalMode, setTpsModalMode] = useState<'add' | 'edit'>('add');
    const [editingTps, setEditingTps] = useState<TPS | null>(null);
    const [showTpsModal, setShowTpsModal] = useState<boolean>(false);

    // Guarded Delete Modal
    const [deleteTarget, setDeleteTarget] = useState<DeleteTargetInfo | null>(null);

    // Derived active selections
    const activeKecamatan = kecamatanList.find((k) => k.id === selectedKecId) || null;
    const activeDesaList = activeKecamatan?.children || [];
    const activeDesa = activeDesaList.find((d) => d.id === selectedDesaId) || null;

    // KPI Totals
    const totalDesaKabupaten = kecamatanList.reduce((acc, k) => acc + (k.children?.length || 0), 0);

    // --- Navigation & Hierarchy Handlers ---
    const handleTabChange = (newTab: 'kecamatan' | 'desa' | 'tps') => {
        setActiveTab(newTab);
        router.get(
            route('master.wilayah.index'),
            { tab: newTab, kec_id: selectedKecId || undefined, desa_id: selectedDesaId || undefined },
            { preserveState: true, replace: true, preserveScroll: true }
        );
    };

    const handleKecamatanChange = (kecId: string) => {
        setSelectedKecId(kecId);
        setSelectedDesaId('');
        router.get(
            route('master.wilayah.index'),
            { tab: activeTab, kec_id: kecId || undefined, desa_id: undefined },
            { preserveState: true, replace: true, preserveScroll: true }
        );
    };

    const handleDesaChange = (desaId: string) => {
        setSelectedDesaId(desaId);
        router.get(
            route('master.wilayah.index'),
            { tab: activeTab, kec_id: selectedKecId || undefined, desa_id: desaId || undefined },
            { preserveState: true, replace: true, preserveScroll: true }
        );
    };

    const jumpToDesaTab = (kecId: string) => {
        setSelectedKecId(kecId);
        setSelectedDesaId('');
        setActiveTab('desa');
        router.get(
            route('master.wilayah.index'),
            { tab: 'desa', kec_id: kecId, desa_id: undefined },
            { preserveState: true, replace: true, preserveScroll: true }
        );
    };

    const jumpToTpsTab = (kecId: string, desaId: string) => {
        setSelectedKecId(kecId);
        setSelectedDesaId(desaId);
        setActiveTab('tps');
        router.get(
            route('master.wilayah.index'),
            { tab: 'tps', kec_id: kecId, desa_id: desaId },
            { preserveState: true, replace: true, preserveScroll: true }
        );
    };

    // --- Lock Toggle ---
    const toggleLock = () => {
        router.post(route('master.wilayah.lock-toggle'), {}, {
            onFinish: () => setShowLockConfirmModal(false),
        });
    };

    // --- Dapil Actions ---
    const handleAddDapil = () => {
        if (isMasterDataLocked) return;
        setDapilModalMode('add');
        setEditingDapil(null);
        setShowDapilModal(true);
    };

    const handleEditDapil = (dapil: Dapil) => {
        if (isMasterDataLocked) return;
        setDapilModalMode('edit');
        setEditingDapil(dapil);
        setShowDapilModal(true);
    };

    // --- Kecamatan Actions ---
    const handleAddKecamatan = () => {
        if (isMasterDataLocked) return;
        setKecamatanModalMode('add');
        setEditingKecamatan(null);
        setShowKecamatanModal(true);
    };

    const handleEditKecamatan = (kec: Wilayah) => {
        if (isMasterDataLocked) return;
        setKecamatanModalMode('edit');
        setEditingKecamatan(kec);
        setShowKecamatanModal(true);
    };

    const handleAssignDapil = (kec: Wilayah) => {
        if (isMasterDataLocked) return;
        setAssigningKecamatan(kec);
        setShowAssignDapilModal(true);
    };

    const handleDeleteKecamatan = (kec: Wilayah) => {
        if (isMasterDataLocked) return;
        setDeleteTarget({
            type: 'kecamatan',
            id: kec.id,
            title: `Hapus Kecamatan ${kec.nama}`,
            details: `Kecamatan ${kec.nama} (${kec.id}) akan dihapus. Penghapusan akan otomatis digugurkan jika kecamatan masih menaungi desa atau akun admin DPC.`,
        });
    };

    // --- Desa Actions ---
    const handleAddDesa = () => {
        if (isMasterDataLocked || !selectedKecId) return;
        setDesaModalMode('add');
        setEditingDesa(null);
        setShowDesaModal(true);
    };

    const handleEditDesa = (desa: Wilayah) => {
        if (isMasterDataLocked) return;
        setDesaModalMode('edit');
        setEditingDesa(desa);
        setShowDesaModal(true);
    };

    const handleDeleteDesa = (desa: Wilayah) => {
        if (isMasterDataLocked) return;
        setDeleteTarget({
            type: 'desa',
            id: desa.id,
            title: `Hapus Desa / Kelurahan ${desa.nama}`,
            details: `Desa ${desa.nama} (${desa.id}) akan dihapus. Penghapusan akan otomatis digugurkan jika desa masih memiliki TPS, data keluarga/kunjungan, atau relawan/operator.`,
        });
    };

    // --- TPS Actions ---
    const handleAddTps = () => {
        if (isMasterDataLocked || !selectedDesaId) return;
        setTpsModalMode('add');
        setEditingTps(null);
        setShowTpsModal(true);
    };

    const handleEditTps = (tps: TPS) => {
        if (isMasterDataLocked) return;
        setTpsModalMode('edit');
        setEditingTps(tps);
        setShowTpsModal(true);
    };

    const handleDeleteTps = (tps: TPS) => {
        if (isMasterDataLocked) return;
        setDeleteTarget({
            type: 'tps',
            id: tps.id,
            title: `Hapus TPS ${tps.nomor_tps}`,
            details: `TPS ${tps.nomor_tps} di Desa ini akan dihapus permanen. Penghapusan akan otomatis digugurkan jika TPS sudah memiliki riwayat saksi, check-in, formulir C1, atau pemilih.`,
        });
    };

    // --- Guarded Delete Execution ---
    const executeDelete = () => {
        if (!deleteTarget) return;

        if (deleteTarget.type === 'tps') {
            router.delete(route('master.tps.destroy', deleteTarget.id), {
                onFinish: () => setDeleteTarget(null),
            });
        } else if (deleteTarget.type === 'desa') {
            router.delete(route('master.desa.destroy', deleteTarget.id), {
                onFinish: () => setDeleteTarget(null),
            });
        } else if (deleteTarget.type === 'kecamatan') {
            router.delete(route('master.kecamatan.destroy', deleteTarget.id), {
                onFinish: () => setDeleteTarget(null),
            });
        }
    };

    // --- Excel Export Data ---
    const handleExportExcel = async () => {
        setIsExporting(true);
        setExportSuccessMsg(null);
        try {
            const res = await fetch(route('master.wilayah.export'));
            if (!res.ok) throw new Error('Gagal mengambil data ekspor dari server');
            const json = await res.json();
            const data: Record<string, unknown>[] = json.data || [];

            const dateStr = new Date().toISOString().slice(0, 10);
            await downloadStyledExcel({
                sheetName: 'Rekap Wilayah & TPS',
                columns: [
                    { header: 'No', key: 'no', width: 6 },
                    { header: 'Dapil', key: 'dapil', width: 22 },
                    { header: 'Kode Kec.', key: 'kecamatan_id', width: 14 },
                    { header: 'Nama Kecamatan', key: 'kecamatan_nama', width: 22 },
                    { header: 'Kode Desa', key: 'desa_id', width: 18 },
                    { header: 'Nama Desa / Kelurahan', key: 'desa_nama', width: 24 },
                    { header: 'Nomor TPS', key: 'nomor_tps', width: 12 },
                    { header: 'DPT L', key: 'dpt_l', width: 10 },
                    { header: 'DPT P', key: 'dpt_p', width: 10 },
                    { header: 'Total DPT', key: 'total_dpt', width: 12 },
                    { header: 'Latitude', key: 'latitude', width: 15 },
                    { header: 'Longitude', key: 'longitude', width: 15 },
                    { header: 'Saksi TPS Bertugas', key: 'saksi_nama', width: 26 },
                    { header: 'No. HP Saksi', key: 'saksi_phone', width: 18 },
                ],
                rows: data,
                fileName: `Master_Wilayah_dan_TPS_Bondowoso_${dateStr}.xlsx`,
            });
            setExportSuccessMsg(`Berhasil mengunduh rekap ${data.length} TPS ke berkas Excel.`);
        } catch (err: any) {
            console.error('Gagal mengekspor data master wilayah:', err);
        } finally {
            setIsExporting(false);
        }
    };

    return (
        <AuthenticatedLayout
            header={
                <h2 className="text-lg sm:text-xl font-bold text-neutral-800 dark:text-neutral-100 flex items-center gap-2">
                    <MapPin className="w-5 h-5 text-orange-600" />
                    Master Wilayah, Dapil & TPS
                </h2>
            }
        >
            <Head title="Master Wilayah & Dapil" />

            <div className="py-6 px-4 max-w-7xl mx-auto space-y-6">
                {/* 1. Header Bar: Cakupan & Status Kunci */}
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-4 shadow-xs">
                    <div>
                        <span className="text-xs font-semibold text-neutral-500">
                            Cakupan Wilayah: <span className="text-neutral-800 dark:text-neutral-200 font-bold">Kabupaten Bondowoso</span> — {totalKursiKabupaten} Kursi DPRD
                        </span>
                    </div>

                    <div className="flex items-center gap-2">
                        {isMasterDataLocked ? (
                            <div className="flex items-center gap-2">
                                <span className="text-xs px-3 py-1.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-500 dark:text-rose-400 font-bold flex items-center gap-1.5 shadow-sm">
                                    <Lock className="w-3.5 h-3.5 shrink-0" />
                                    <span>Terkunci (Hari-H)</span>
                                </span>
                                {isAdminKabupaten && (
                                    <button
                                        type="button"
                                        onClick={() => setShowLockConfirmModal(true)}
                                        className="text-xs px-3 py-1.5 rounded-xl bg-neutral-200 dark:bg-neutral-800 hover:bg-neutral-300 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-200 font-semibold transition flex items-center gap-1.5 shadow-sm cursor-pointer"
                                    >
                                        <Unlock className="w-3.5 h-3.5" />
                                        <span>Buka Kunci</span>
                                    </button>
                                )}
                            </div>
                        ) : (
                            <div className="flex items-center gap-2">
                                <span className="text-xs px-3 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1.5 shadow-sm">
                                    <Unlock className="w-3.5 h-3.5 shrink-0" />
                                    <span>Terbuka (Dapat Diedit)</span>
                                </span>
                                {isAdminKabupaten && (
                                    <button
                                        type="button"
                                        onClick={() => setShowLockConfirmModal(true)}
                                        className="text-xs px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-semibold transition flex items-center gap-1.5 shadow-sm cursor-pointer"
                                    >
                                        <Lock className="w-3.5 h-3.5" />
                                        <span>Kunci Master Data</span>
                                    </button>
                                )}
                            </div>
                        )}
                    </div>
                </div>

                {/* 2. Reusable Stat Cards: Ringkasan Wilayah */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    <StatCard
                        title="Total Dapil"
                        value={dapilList.length}
                        subtitle="Daerah Pemilihan"
                        icon={Layers}
                        color="orange"
                    />
                    <StatCard
                        title="Alokasi Kursi"
                        value={totalKursiKabupaten}
                        subtitle="Kursi DPRD Kab."
                        icon={Vote}
                        color="amber"
                    />
                    <StatCard
                        title="Total Kecamatan"
                        value={kecamatanList.length}
                        subtitle="Kecamatan Terdata"
                        icon={Building2}
                        color="blue"
                    />
                    <StatCard
                        title="Total Desa"
                        value={totalDesaKabupaten}
                        subtitle="Desa / Kelurahan"
                        icon={MapPin}
                        color="emerald"
                    />
                </div>

                {/* Flash Messages */}
                {flash?.success && (
                    <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        <span>{flash.success}</span>
                    </div>
                )}
                {flash?.error && (
                    <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs flex items-center gap-2">
                        <AlertCircle className="w-4 h-4 shrink-0" />
                        <span>{flash.error}</span>
                    </div>
                )}

                {/* Session Import Errors */}
                {((flash?.import_errors && flash.import_errors.length > 0) || (sessionImportErrors && sessionImportErrors.length > 0)) && (
                    <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-500 dark:text-rose-400 text-xs space-y-2">
                        <div className="flex items-center gap-2 font-bold">
                            <AlertCircle className="w-4 h-4 shrink-0" />
                            <span>Kesalahan Ditemukan Saat Mengimpor Data Excel:</span>
                        </div>
                        <ul className="list-disc list-inside space-y-1 pl-1 text-[11px] font-mono max-h-40 overflow-y-auto">
                            {(flash?.import_errors || sessionImportErrors || []).map((err, idx) => (
                                <li key={idx}>{err}</li>
                            ))}
                        </ul>
                    </div>
                )}

                {/* 3. Section: Penataan Dapil Cards */}
                <DapilCardsSection
                    dapilList={dapilList}
                    isAdminKabupaten={isAdminKabupaten}
                    isLocked={isMasterDataLocked}
                    onAddDapil={handleAddDapil}
                    onEditDapil={handleEditDapil}
                />

                {/* 4. Section: Master Data Teritori & TPS (Tabs + Import/Export) */}
                <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-5 shadow-sm space-y-5">
                    {/* Header Toolbar */}
                    <div className="border-b border-neutral-200 dark:border-neutral-800 pb-3">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div>
                                <h3 className="font-bold text-base text-neutral-900 dark:text-white flex items-center gap-2">
                                    <Building2 className="w-5 h-5 text-orange-600" />
                                    Master Data Teritori & TPS
                                </h3>
                                <p className="text-xs text-neutral-500 mt-0.5">
                                    Kelola struktur berjenjang Kecamatan, Desa/Kelurahan, dan Tempat Pemungutan Suara (TPS).
                                </p>
                            </div>

                            {/* Export & Import Action Buttons */}
                            <div className="flex items-center gap-2 self-start sm:self-auto">
                                <AppButton
                                    variant="secondary"
                                    size="sm"
                                    onClick={() => {
                                        setExportSuccessMsg(null);
                                        setShowImportModal(true);
                                    }}
                                    icon={<FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />}
                                >
                                    <span>
                                        {isAdminKabupaten && !isMasterDataLocked
                                            ? 'Export / Import Excel'
                                            : 'Export Excel'}
                                    </span>
                                </AppButton>
                            </div>
                        </div>

                        {/* Sub-tab Navigation */}
                        <div className="flex items-center gap-1 mt-4 overflow-x-auto border-b border-neutral-100 dark:border-neutral-800">
                            <button
                                type="button"
                                onClick={() => handleTabChange('kecamatan')}
                                className={`px-4 py-2.5 text-xs sm:text-sm font-bold flex items-center gap-2 border-b-2 transition shrink-0 cursor-pointer ${
                                    activeTab === 'kecamatan'
                                        ? 'border-orange-600 text-orange-600 dark:text-orange-400'
                                        : 'border-transparent text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200'
                                }`}
                            >
                                <Building2 className="w-4 h-4" />
                                <span>1. Kecamatan ({kecamatanList.length})</span>
                            </button>

                            <button
                                type="button"
                                onClick={() => handleTabChange('desa')}
                                className={`px-4 py-2.5 text-xs sm:text-sm font-bold flex items-center gap-2 border-b-2 transition shrink-0 cursor-pointer ${
                                    activeTab === 'desa'
                                        ? 'border-orange-600 text-orange-600 dark:text-orange-400'
                                        : 'border-transparent text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200'
                                }`}
                            >
                                <MapPin className="w-4 h-4" />
                                <span>2. Desa / Kelurahan {activeKecamatan ? `(${activeDesaList.length})` : ''}</span>
                            </button>

                            <button
                                type="button"
                                onClick={() => handleTabChange('tps')}
                                className={`px-4 py-2.5 text-xs sm:text-sm font-bold flex items-center gap-2 border-b-2 transition shrink-0 cursor-pointer ${
                                    activeTab === 'tps'
                                        ? 'border-orange-600 text-orange-600 dark:text-orange-400'
                                        : 'border-transparent text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200'
                                }`}
                            >
                                <Vote className="w-4 h-4" />
                                <span>3. Tempat Pemungutan Suara (TPS) {selectedDesaId ? `(${tpsList.length})` : ''}</span>
                            </button>
                        </div>
                    </div>

                    {/* Tab 1: Kecamatan */}
                    {activeTab === 'kecamatan' && (
                        <KecamatanTab
                            kecamatanList={kecamatanList}
                            dapilList={dapilList}
                            isAdminKabupaten={isAdminKabupaten}
                            isLocked={isMasterDataLocked}
                            onAddKecamatan={handleAddKecamatan}
                            onEditKecamatan={handleEditKecamatan}
                            onAssignDapil={handleAssignDapil}
                            onDeleteKecamatan={handleDeleteKecamatan}
                            onJumpToDesa={jumpToDesaTab}
                        />
                    )}

                    {/* Tab 2: Desa */}
                    {activeTab === 'desa' && (
                        <DesaTab
                            kecamatanList={kecamatanList}
                            selectedKecId={selectedKecId}
                            onKecamatanChange={handleKecamatanChange}
                            isAdminKabupaten={isAdminKabupaten}
                            isLocked={isMasterDataLocked}
                            onAddDesa={handleAddDesa}
                            onEditDesa={handleEditDesa}
                            onDeleteDesa={handleDeleteDesa}
                            onJumpToTps={jumpToTpsTab}
                        />
                    )}

                    {/* Tab 3: TPS */}
                    {activeTab === 'tps' && (
                        <TpsTab
                            kecamatanList={kecamatanList}
                            selectedKecId={selectedKecId}
                            selectedDesaId={selectedDesaId}
                            onKecamatanChange={handleKecamatanChange}
                            onDesaChange={handleDesaChange}
                            tpsList={tpsList}
                            isAdminKabupaten={isAdminKabupaten}
                            isLocked={isMasterDataLocked}
                            onAddTps={handleAddTps}
                            onEditTps={handleEditTps}
                            onDeleteTps={handleDeleteTps}
                        />
                    )}
                </div>
            </div>

            {/* Standardized Modals */}
            <ImportWilayahModal
                isOpen={showImportModal}
                onClose={() => {
                    setShowImportModal(false);
                    setExportSuccessMsg(null);
                }}
                kecamatanList={kecamatanList}
                canImport={isAdminKabupaten && !isMasterDataLocked}
                isExporting={isExporting}
                exportSuccessMsg={exportSuccessMsg}
                onExportExcel={handleExportExcel}
                scopeLabel={isAdminKabupaten ? 'Kabupaten Bondowoso' : 'Wilayah Kecamatan DPC'}
            />

            <DapilModal
                isOpen={showDapilModal}
                onClose={() => setShowDapilModal(false)}
                mode={dapilModalMode}
                dapil={editingDapil}
            />

            <KecamatanModal
                isOpen={showKecamatanModal}
                onClose={() => setShowKecamatanModal(false)}
                mode={kecamatanModalMode}
                kecamatan={editingKecamatan}
                dapilList={dapilList}
            />

            <AssignDapilModal
                isOpen={showAssignDapilModal}
                onClose={() => setShowAssignDapilModal(false)}
                kecamatan={assigningKecamatan}
                dapilList={dapilList}
            />

            <DesaModal
                isOpen={showDesaModal}
                onClose={() => setShowDesaModal(false)}
                mode={desaModalMode}
                desa={editingDesa}
                selectedKecamatan={activeKecamatan}
            />

            <TpsModal
                isOpen={showTpsModal}
                onClose={() => setShowTpsModal(false)}
                mode={tpsModalMode}
                tps={editingTps}
                selectedDesa={activeDesa}
                selectedKecamatan={activeKecamatan}
                suggestedNomorTps={tpsList.length + 1}
            />

            <GuardedDeleteModal
                isOpen={!!deleteTarget}
                onClose={() => setDeleteTarget(null)}
                deleteTarget={deleteTarget}
                onConfirm={executeDelete}
            />

            <LockConfirmModal
                isOpen={showLockConfirmModal}
                onClose={() => setShowLockConfirmModal(false)}
                isLocked={isMasterDataLocked}
                onConfirm={toggleLock}
            />
        </AuthenticatedLayout>
    );
}
