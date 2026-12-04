import React, { useState, useEffect } from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, useForm, router, usePage } from '@inertiajs/react';
import { Users, CheckCircle2, AlertCircle, KeyRound, UserX, UserCheck, ShieldAlert } from 'lucide-react';
import BaseModal from '@/Components/BaseModal';
import { downloadStyledExcel, loadFirstWorksheet } from '@/lib/excelHelper';
import { PageProps } from '@/types';
import {
    UserItem,
    NewCredentials,
    KecamatanNode,
    CoverageStats,
    ImportCredentialItem,
    ParsedRow,
} from '@/types/user';

// Partials
import CoverageCardsSection from './PenggunaPartials/CoverageCardsSection';
import UserFilterBar from './PenggunaPartials/UserFilterBar';
import UserTable from './PenggunaPartials/UserTable';
import UserFormModal from './PenggunaPartials/UserFormModal';
import SingleCredentialModal from './PenggunaPartials/SingleCredentialModal';
import ImportUserModal from './PenggunaPartials/ImportUserModal';
import ImportSummaryModal from './PenggunaPartials/ImportSummaryModal';

interface Props {
    users: {
        data: UserItem[];
        current_page: number;
        last_page: number;
        total: number;
        links?: Array<{ url: string | null; label: string; active: boolean }>;
    };
    filters: {
        role?: string;
        search?: string;
    };
    kecamatanTree: KecamatanNode[];
    coverageStats: CoverageStats;
    newCredentials?: NewCredentials | null;
    importSummary?: { total: number; role: string } | null;
    importCredentials?: ImportCredentialItem[] | null;
    importErrors?: string[] | null;
    flash?: {
        success?: string;
        error?: string;
    };
}

export default function PenggunaPage({
    users,
    filters,
    kecamatanTree,
    coverageStats,
    newCredentials,
    importSummary,
    importCredentials,
    importErrors,
    flash,
}: Props) {
    const { auth } = usePage<PageProps>().props;
    const isAdminKabupaten = auth.user?.role === 'admin_dpk';
    const isAdminDpc = auth.user?.role === 'admin_dpc';
    const isOperatorDpra = auth.user?.role === 'operator_dpra';

    const [showCreateModal, setShowCreateModal] = useState<boolean>(false);
    const [credentialModal, setCredentialModal] = useState<NewCredentials | null>(newCredentials || null);

    // Export / Import State
    const [showImportModal, setShowImportModal] = useState<boolean>(false);
    const [isExportingUsers, setIsExportingUsers] = useState<boolean>(false);
    const [exportUserSuccessMsg, setExportUserSuccessMsg] = useState<string | null>(null);
    const [importRole, setImportRole] = useState<'saksi' | 'relawan'>('saksi');
    const [parsedRows, setParsedRows] = useState<ParsedRow[]>([]);
    const [parsingFile, setParsingFile] = useState<boolean>(false);
    const [fileError, setFileError] = useState<string | null>(null);
    const [uploadingImport, setUploadingImport] = useState<boolean>(false);

    // Summary Credentials Modal (Batch Import)
    const [summaryModal, setSummaryModal] = useState<ImportCredentialItem[] | null>(importCredentials || null);

    // Modal Konfirmasi Aksi Pengguna
    const [resetPinTarget, setResetPinTarget] = useState<UserItem | null>(null);
    const [isResettingPin, setIsResettingPin] = useState<boolean>(false);
    const [toggleActiveTarget, setToggleActiveTarget] = useState<UserItem | null>(null);
    const [isTogglingActive, setIsTogglingActive] = useState<boolean>(false);

    const [search, setSearch] = useState<string>(filters.search || '');
    const [selectedRole, setSelectedRole] = useState<string>(filters.role || '');

    // Cascading Dropdown State in Create User Form
    const userKecId = isOperatorDpra
        ? (kecamatanTree[0]?.id || '')
        : (isAdminDpc && auth.user?.wilayah_id ? auth.user.wilayah_id : (kecamatanTree[0]?.id || ''));
    const userDesaId = isOperatorDpra ? (auth.user?.wilayah_id || kecamatanTree[0]?.children?.[0]?.id || '') : '';

    const [cascadingKecId, setCascadingKecId] = useState<string>(userKecId);
    const [cascadingDesaId, setCascadingDesaId] = useState<string>(userDesaId);
    const [cascadingTpsId, setCascadingTpsId] = useState<string>('');

    const currentKecObj = kecamatanTree.find((k) => k.id === cascadingKecId);
    const desaList = currentKecObj?.children || [];
    const currentDesaObj = desaList.find((d) => d.id === cascadingDesaId);
    const tpsList = currentDesaObj?.tps || [];

    const { data, setData, post, processing, errors, reset } = useForm({
        name: '',
        role: isOperatorDpra ? 'saksi' : (isAdminDpc ? 'relawan' : 'relawan'),
        phone_number: '',
        wilayah_id: userDesaId,
        tps_id: '',
    });

    // Synchronize flash session data
    useEffect(() => {
        if (newCredentials) {
            setCredentialModal(newCredentials);
        }
    }, [newCredentials]);

    useEffect(() => {
        if (importCredentials && importCredentials.length > 0) {
            setSummaryModal(importCredentials);
        }
    }, [importCredentials]);

    // Initial territory synchronization for DPRa
    useEffect(() => {
        if (isOperatorDpra) {
            const desaId = auth.user?.wilayah_id || '';
            const matchingKec = kecamatanTree.find((k) => k.children?.some((d) => d.id === desaId)) || kecamatanTree[0];
            if (matchingKec) {
                setCascadingKecId(matchingKec.id);
                setCascadingDesaId(desaId);
            }
        }
    }, [isOperatorDpra, auth.user?.wilayah_id, kecamatanTree]);

    // Sync wilayah_id & tps_id when cascading select changes
    useEffect(() => {
        if (data.role === 'admin_dpc') {
            setData('wilayah_id', cascadingKecId);
            setData('tps_id', '');
        } else if (data.role === 'operator_dpra' || data.role === 'relawan') {
            setData('wilayah_id', cascadingDesaId);
            setData('tps_id', '');
        } else if (data.role === 'saksi') {
            setData('wilayah_id', cascadingDesaId);
            setData('tps_id', cascadingTpsId);
        } else if (data.role === 'admin_dpk') {
            setData('wilayah_id', '');
            setData('tps_id', '');
        }
    }, [data.role, cascadingKecId, cascadingDesaId, cascadingTpsId]);

    const handleKecamatanChange = (kecId: string) => {
        setCascadingKecId(kecId);
        setCascadingDesaId('');
        setCascadingTpsId('');
    };

    const handleDesaChange = (desaId: string) => {
        setCascadingDesaId(desaId);
        setCascadingTpsId('');
    };

    const handleFilter = (e: React.FormEvent) => {
        e.preventDefault();
        router.get(route('master.pengguna.index'), {
            search,
            role: selectedRole,
        }, { preserveState: true, preserveScroll: true, replace: true });
    };

    const handleRoleChange = (role: string) => {
        setSelectedRole(role);
        router.get(route('master.pengguna.index'), {
            search,
            role,
        }, { preserveState: true, preserveScroll: true, replace: true });
    };

    const handleResetSearch = () => {
        setSearch('');
        router.get(route('master.pengguna.index'), {
            search: '',
            role: selectedRole,
        }, { preserveState: true, preserveScroll: true, replace: true });
    };

    const submitCreateUser = (e: React.FormEvent) => {
        e.preventDefault();
        post(route('master.pengguna.store'), {
            onSuccess: () => {
                setShowCreateModal(false);
                reset('name', 'phone_number', 'wilayah_id', 'tps_id');
                if (!isOperatorDpra) {
                    setCascadingDesaId('');
                }
                setCascadingTpsId('');
            },
        });
    };

    const canResetUserPin = (u: UserItem) => {
        if (!u.phone_number) return false;
        if (isAdminKabupaten) return true;
        if (isAdminDpc) {
            return u.role === 'operator_dpra' || u.role === 'saksi' || u.role === 'relawan';
        }
        if (isOperatorDpra) {
            return u.role === 'saksi' || u.role === 'relawan';
        }
        return false;
    };

    const canToggleUser = (u: UserItem) => {
        if (u.id === auth.user?.id) return false;
        if (isAdminKabupaten) return true;
        if (isAdminDpc) {
            return u.role === 'operator_dpra' || u.role === 'saksi' || u.role === 'relawan';
        }
        if (isOperatorDpra) {
            return u.role === 'saksi' || u.role === 'relawan';
        }
        return false;
    };

    const handleResetPin = (user: UserItem) => {
        setResetPinTarget(user);
    };

    const confirmResetPin = () => {
        if (!resetPinTarget) return;
        setIsResettingPin(true);
        router.post(
            route('master.pengguna.reset-pin', resetPinTarget.id),
            {},
            {
                onFinish: () => {
                    setIsResettingPin(false);
                    setResetPinTarget(null);
                },
            }
        );
    };

    const handleToggleActive = (user: UserItem) => {
        setToggleActiveTarget(user);
    };

    const confirmToggleActive = () => {
        if (!toggleActiveTarget) return;
        setIsTogglingActive(true);
        router.post(
            route('master.pengguna.toggle-active', toggleActiveTarget.id),
            {},
            {
                onFinish: () => {
                    setIsTogglingActive(false);
                    setToggleActiveTarget(null);
                },
            }
        );
    };

    const formatUserTerritory = (u: UserItem) => {
        if (u.role === 'admin_dpk') {
            return 'Seluruh Kabupaten';
        }
        if (u.role === 'admin_dpc') {
            const kecNama = u.kecamatan?.nama || u.wilayah?.nama || 'Kecamatan';
            return `Kec. ${kecNama}`;
        }
        if (u.role === 'operator_dpra' || u.role === 'relawan') {
            const desaNama = u.desa?.nama || u.wilayah?.nama || 'Desa';
            const kecNama = u.kecamatan?.nama || u.desa?.parent?.nama || u.wilayah?.parent?.nama;
            return kecNama ? `Desa ${desaNama} (Kec. ${kecNama})` : `Desa ${desaNama}`;
        }
        if (u.role === 'saksi') {
            const tpsNum = u.tps?.nomor_tps ? `TPS ${u.tps.nomor_tps}` : 'TPS';
            const desaNama = u.desa?.nama || u.tps?.desa?.nama || 'Desa';
            const kecNama = u.kecamatan?.nama || u.tps?.desa?.parent?.nama;
            return kecNama ? `${tpsNum} - Desa ${desaNama} (${kecNama})` : `${tpsNum} - Desa ${desaNama}`;
        }
        return u.wilayah?.nama || 'Kabupaten';
    };

    // Export Rekap Daftar Pengguna ke Excel
    const handleExportUsersExcel = async () => {
        setIsExportingUsers(true);
        setExportUserSuccessMsg(null);
        try {
            const url = route('master.pengguna.export', {
                role: selectedRole || undefined,
                search: search || undefined,
            });
            const res = await fetch(url);
            if (!res.ok) throw new Error('Gagal mengambil data ekspor pengguna');
            const json = await res.json();
            const rows: Record<string, unknown>[] = json.data || [];

            const dateStr = new Date().toISOString().slice(0, 10);
            await downloadStyledExcel({
                sheetName: 'Daftar Akun Pengguna',
                columns: [
                    { header: 'No', key: 'no', width: 6 },
                    { header: 'Nama Lengkap', key: 'name', width: 28 },
                    { header: 'Nomor WhatsApp (Login)', key: 'phone_number', width: 22 },
                    { header: 'Peran', key: 'role_label', width: 20 },
                    { header: 'Kecamatan', key: 'kecamatan_nama', width: 22 },
                    { header: 'Desa / Kelurahan', key: 'desa_nama', width: 24 },
                    { header: 'Penugasan TPS', key: 'nomor_tps', width: 16 },
                    { header: 'Status Akun', key: 'status_aktif', width: 14 },
                ],
                rows,
                fileName: `Rekap_Pengguna_SIM_PKS_${dateStr}.xlsx`,
            });
            setExportUserSuccessMsg(`Berhasil mengunduh rekap ${rows.length} akun pengguna ke berkas Excel.`);
        } catch (err: any) {
            console.error('Gagal mengekspor daftar pengguna:', err);
        } finally {
            setIsExportingUsers(false);
        }
    };

    // Download Template Excel
    const downloadTemplate = async (role: 'saksi' | 'relawan') => {
        const defaultDesaName = isOperatorDpra
            ? (auth.user?.wilayah?.nama || currentDesaObj?.nama || 'Blindungan')
            : (currentDesaObj?.nama || kecamatanTree[0]?.children?.[0]?.nama || 'Blindungan');

        if (role === 'saksi') {
            await downloadStyledExcel({
                sheetName: 'Template Saksi TPS',
                columns: [
                    { header: 'No', key: 'no', width: 6 },
                    { header: 'Nama Lengkap*', key: 'name', width: 28 },
                    { header: 'Nomor WhatsApp*', key: 'phone_number', width: 22 },
                    { header: 'Kode / Nama Desa*', key: 'desa', width: 24 },
                    { header: 'Nomor TPS*', key: 'nomor_tps', width: 14 },
                ],
                rows: [
                    { no: 1, name: 'Ahmad Fauzi', phone_number: '081234567890', desa: defaultDesaName, nomor_tps: 1 },
                    { no: 2, name: 'Budi Santoso', phone_number: '081234567891', desa: defaultDesaName, nomor_tps: 2 },
                ],
                fileName: 'Template_Import_Saksi_TPS_PKS.xlsx',
            });
        } else {
            await downloadStyledExcel({
                sheetName: 'Template Relawan',
                columns: [
                    { header: 'No', key: 'no', width: 6 },
                    { header: 'Nama Lengkap*', key: 'name', width: 28 },
                    { header: 'Nomor WhatsApp*', key: 'phone_number', width: 22 },
                    { header: 'Kode / Nama Desa*', key: 'desa', width: 24 },
                ],
                rows: [
                    { no: 1, name: 'Siti Aminah', phone_number: '081234567892', desa: defaultDesaName },
                    { no: 2, name: 'Rahmat Hidayat', phone_number: '081234567893', desa: defaultDesaName },
                ],
                fileName: 'Template_Import_Relawan_PKS.xlsx',
            });
        }
    };

    // Parse Excel File on Client Side
    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setParsingFile(true);
        setFileError(null);
        setParsedRows([]);

        try {
            const worksheet = await loadFirstWorksheet(file);
            if (!worksheet) {
                setFileError('Berkas Excel kosong atau tidak memiliki lembar kerja.');
                setParsingFile(false);
                return;
            }

            const headerMap: { [key: string]: number } = {};
            const headerRow = worksheet.getRow(1);
            headerRow.eachCell((cell, colNumber) => {
                const val = String(cell.value || '').trim().toLowerCase();
                if (val.includes('nama') && !val.includes('desa')) headerMap['name'] = colNumber;
                else if (val.includes('hp') || val.includes('telepon') || val.includes('whatsapp') || val.includes('phone') || val.includes('wa')) headerMap['phone'] = colNumber;
                else if (val.includes('desa') || val.includes('kelurahan')) headerMap['desa'] = colNumber;
                else if (val.includes('tps')) headerMap['tps'] = colNumber;
            });

            if (!headerMap['name']) headerMap['name'] = 2;
            if (!headerMap['phone']) headerMap['phone'] = 3;
            if (!headerMap['desa']) headerMap['desa'] = 4;
            if (importRole === 'saksi' && !headerMap['tps']) headerMap['tps'] = 5;

            const results: ParsedRow[] = [];
            const seenPhones = new Set<string>();
            const seenTps = new Set<string>();

            worksheet.eachRow((row, rowNumber) => {
                if (rowNumber === 1) return; // Skip header

                const nameRaw = String(row.getCell(headerMap['name']).value || '').trim();
                const phoneRaw = String(row.getCell(headerMap['phone']).value || '').trim();
                const desaRaw = String(row.getCell(headerMap['desa']).value || '').trim();
                const tpsRaw = importRole === 'saksi' ? String(row.getCell(headerMap['tps']).value || '').trim() : '';

                if (!nameRaw && !phoneRaw) return; // Baris kosong

                let status: 'valid' | 'invalid' = 'valid';
                let errorMsg = '';

                // Normalisasi Phone
                let cleanPhone = phoneRaw.replace(/[^0-9]/g, '');
                if (cleanPhone.startsWith('62') && cleanPhone.length >= 11) {
                    cleanPhone = '0' + cleanPhone.substring(2);
                }

                if (!nameRaw) {
                    status = 'invalid';
                    errorMsg = 'Nama wajib diisi.';
                } else if (cleanPhone.length < 10 || cleanPhone.length > 15) {
                    status = 'invalid';
                    errorMsg = 'No. HP harus 10-15 digit.';
                } else if (seenPhones.has(cleanPhone)) {
                    status = 'invalid';
                    errorMsg = 'No. HP duplikat di berkas ini.';
                } else if (importRole === 'saksi') {
                    const tpsNum = parseInt(tpsRaw.replace(/[^0-9]/g, ''), 10);
                    if (isNaN(tpsNum) || tpsNum <= 0) {
                        status = 'invalid';
                        errorMsg = 'Nomor TPS tidak valid.';
                    } else {
                        const tpsKey = `${desaRaw || 'default'}-${tpsNum}`;
                        if (seenTps.has(tpsKey)) {
                            status = 'invalid';
                            errorMsg = `TPS ${tpsNum} terdaftar ganda di berkas ini.`;
                        } else {
                            seenTps.add(tpsKey);
                        }
                    }
                }

                if (cleanPhone) seenPhones.add(cleanPhone);

                results.push({
                    name: nameRaw,
                    phone_number: cleanPhone || phoneRaw,
                    desa_nama: desaRaw,
                    nomor_tps: importRole === 'saksi' ? parseInt(tpsRaw.replace(/[^0-9]/g, ''), 10) || undefined : undefined,
                    status,
                    errorMsg,
                });
            });

            if (results.length === 0) {
                setFileError('Tidak ditemukan baris data pada berkas yang diunggah.');
            }

            setParsedRows(results);
        } catch (err: any) {
            setFileError('Gagal membaca berkas Excel: ' + (err?.message || 'Format tidak didukung.'));
        } finally {
            setParsingFile(false);
        }
    };

    // Submit Batch Import to Backend
    const submitImport = () => {
        const validRows = parsedRows.filter((r) => r.status === 'valid');
        if (validRows.length === 0) {
            setFileError('Tidak ada baris data valid yang dapat diimpor. Mohon periksa kembali kolom dan format data.');
            return;
        }

        setUploadingImport(true);
        router.post(
            route('master.pengguna.import'),
            {
                role: importRole,
                rows: validRows.map((r) => ({
                    name: r.name,
                    phone_number: r.phone_number,
                    desa_nama: r.desa_nama,
                    nomor_tps: r.nomor_tps,
                })),
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setShowImportModal(false);
                    setParsedRows([]);
                    setUploadingImport(false);
                },
                onError: () => {
                    setUploadingImport(false);
                },
            }
        );
    };

    // Export Batch Generated Credentials to Excel
    const exportCredentialsExcel = async (credentials: ImportCredentialItem[]) => {
        const nowStr = new Date().toISOString().slice(0, 10);
        await downloadStyledExcel({
            sheetName: 'Kredensial Personil',
            headerArgb: 'FF1E293B',
            columns: [
                { header: 'No', key: 'no', width: 6 },
                { header: 'Nama Petugas', key: 'name', width: 28 },
                { header: 'Nomor WhatsApp (Login)', key: 'phone_number', width: 22 },
                { header: 'Kata Sandi (6 Digit)', key: 'pin', width: 18 },
                { header: 'Peran', key: 'role_label', width: 18 },
                { header: 'Wilayah Desa', key: 'desa', width: 22 },
                { header: 'TPS', key: 'tps', width: 14 },
            ],
            rows: credentials.map((c, idx) => ({
                no: idx + 1,
                name: c.name,
                phone_number: c.phone_number,
                pin: c.pin,
                role_label: c.role_label,
                desa: c.desa,
                tps: c.tps,
            })),
            customizeWorksheet: (worksheet) => {
                worksheet.eachRow((row, rowNumber) => {
                    if (rowNumber > 1) {
                        const pinCell = row.getCell(4);
                        pinCell.font = { bold: true, color: { argb: 'FF16A34A' }, size: 12 };
                        pinCell.alignment = { horizontal: 'center' };
                        row.getCell(1).alignment = { horizontal: 'center' };
                        row.getCell(3).alignment = { horizontal: 'center' };
                        row.getCell(7).alignment = { horizontal: 'center' };
                    }
                });
            },
            fileName: `Rekap_Kredensial_Personil_PKS_${nowStr}.xlsx`,
        });
    };

    // Salin Format WhatsApp
    const copyAllCredentialsToWhatsApp = (credentials: ImportCredentialItem[]) => {
        let text = `*SIM PKS BONDOWOSO - REKAP KREDENSIAL PERSONIL*\n`;
        text += `Jumlah Petugas: ${credentials.length}\n`;
        text += `----------------------------------------\n\n`;

        credentials.forEach((c, idx) => {
            text += `${idx + 1}. *${c.name}* (${c.role_label})\n`;
            text += `   Wilayah: ${c.desa} ${c.tps !== '-' ? `| ${c.tps}` : ''}\n`;
            text += `   Login No. WhatsApp: ${c.phone_number}\n`;
            text += `   Kata Sandi: *${c.pin}*\n\n`;
        });

        text += `Harap jaga kerahasiaan kata sandi masing-masing personil.`;

        navigator.clipboard.writeText(text);
    };

    return (
        <AuthenticatedLayout
            header={
                <h2 className="text-lg sm:text-xl font-bold text-neutral-800 dark:text-neutral-100 flex items-center gap-2">
                    <Users className="w-5 h-5 text-orange-600" />
                    Manajemen Pengguna & Teritori
                </h2>
            }
        >
            <Head title="Manajemen Pengguna" />

            <div className="py-5 px-3 sm:px-4 max-w-7xl mx-auto space-y-5 pb-24 md:pb-8">
                {/* Flash Messages */}
                {flash?.success && (
                    <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        <span>{flash.success}</span>
                    </div>
                )}
                {flash?.error && (
                    <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs flex items-center gap-2">
                        <AlertCircle className="w-4 h-4 shrink-0" />
                        <span>{flash.error}</span>
                    </div>
                )}

                {/* Banner Error Import Massal */}
                {importErrors && importErrors.length > 0 && (
                    <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs space-y-2">
                        <div className="flex items-center gap-2 font-bold text-sm text-rose-600 dark:text-rose-400">
                            <AlertCircle className="w-4 h-4 shrink-0" />
                            <span>Gagal Memproses Berkas Impor ({importErrors.length} Kesalahan Ditemukan)</span>
                        </div>
                        <p className="text-[11px] text-neutral-400">
                            Silakan perbaiki baris-baris berikut pada berkas spreadsheet Anda lalu unggah ulang:
                        </p>
                        <ul className="list-disc list-inside space-y-1 pl-1 text-[11px] max-h-40 overflow-y-auto bg-black/20 p-2.5 rounded-xl">
                            {importErrors.map((err, idx) => (
                                <li key={idx} className="font-mono">{err}</li>
                            ))}
                        </ul>
                    </div>
                )}

                {/* SECTION 1: Coverage Radar */}
                <CoverageCardsSection
                    coverageStats={coverageStats}
                    isAdminKabupaten={isAdminKabupaten}
                />

                {/* SECTION 2: Filter Bar & Actions */}
                <UserFilterBar
                    search={search}
                    onSearchChange={setSearch}
                    onSearchSubmit={handleFilter}
                    onResetSearch={handleResetSearch}
                    selectedRole={selectedRole}
                    onRoleChange={handleRoleChange}
                    isAdminKabupaten={isAdminKabupaten}
                    isAdminDpc={isAdminDpc}
                    isOperatorDpra={isOperatorDpra}
                    totalUsers={users.total}
                    desaName={auth.user?.wilayah?.nama || undefined}
                    onOpenCreateModal={() => setShowCreateModal(true)}
                    onOpenImportModal={() => setShowImportModal(true)}
                />

                {/* SECTION 3: User Table & Pagination */}
                <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-4 sm:p-5 shadow-xs">
                    <UserTable
                        users={users}
                        formatUserTerritory={formatUserTerritory}
                        canResetUserPin={canResetUserPin}
                        canToggleUser={canToggleUser}
                        onResetPin={handleResetPin}
                        onToggleActive={handleToggleActive}
                    />
                </div>
            </div>

            {/* MODAL 1: Create User Modal */}
            <UserFormModal
                isOpen={showCreateModal}
                onClose={() => setShowCreateModal(false)}
                data={data}
                setData={setData}
                errors={errors}
                processing={processing}
                submitCreateUser={submitCreateUser}
                isAdminKabupaten={isAdminKabupaten}
                isAdminDpc={isAdminDpc}
                isOperatorDpra={isOperatorDpra}
                kecamatanTree={kecamatanTree}
                desaList={desaList}
                tpsList={tpsList}
                cascadingKecId={cascadingKecId}
                cascadingDesaId={cascadingDesaId}
                cascadingTpsId={cascadingTpsId}
                handleKecamatanChange={handleKecamatanChange}
                handleDesaChange={handleDesaChange}
                setCascadingTpsId={setCascadingTpsId}
            />

            {/* MODAL 2: Single Credential Modal */}
            <SingleCredentialModal
                credential={credentialModal}
                onClose={() => setCredentialModal(null)}
            />

            {/* MODAL 3: Export & Import User Modal */}
            <ImportUserModal
                isOpen={showImportModal}
                onClose={() => {
                    setShowImportModal(false);
                    setParsedRows([]);
                    setFileError(null);
                    setExportUserSuccessMsg(null);
                }}
                importRole={importRole}
                setImportRole={(role) => {
                    setImportRole(role);
                    setParsedRows([]);
                    setFileError(null);
                }}
                downloadTemplate={downloadTemplate}
                handleFileUpload={handleFileUpload}
                parsedRows={parsedRows}
                parsingFile={parsingFile}
                fileError={fileError}
                uploadingImport={uploadingImport}
                submitImport={submitImport}
                isOperatorDpra={isOperatorDpra}
                operatorDesaNama={auth.user?.wilayah?.nama || 'Desa Anda'}
                isExportingUsers={isExportingUsers}
                exportSuccessMsg={exportUserSuccessMsg}
                onExportUsers={handleExportUsersExcel}
                exportInfoBadges={[
                    `Cakupan: ${
                        isOperatorDpra
                            ? `Desa ${auth.user?.wilayah?.nama || ''}`
                            : isAdminDpc
                            ? `Kec. ${kecamatanTree[0]?.nama || 'DPC Anda'}`
                            : 'Kabupaten Bondowoso'
                    }`,
                    `Filter Peran: ${selectedRole ? selectedRole.toUpperCase() : 'Semua Peran'}`,
                    'Format: Excel (.xlsx)',
                ]}
            />

            {/* MODAL 4: Import Summary Modal */}
            <ImportSummaryModal
                credentials={summaryModal}
                onClose={() => setSummaryModal(null)}
                exportCredentialsExcel={exportCredentialsExcel}
                copyAllCredentialsToWhatsApp={copyAllCredentialsToWhatsApp}
            />

            {/* MODAL 5: Konfirmasi Reset Kata Sandi */}
            <BaseModal
                isOpen={!!resetPinTarget}
                onClose={() => setResetPinTarget(null)}
                maxWidth="md"
                icon={<KeyRound className="w-5 h-5 text-orange-600" />}
                title="Konfirmasi Reset Kata Sandi Petugas"
                subtitle="Pembuatan Kredensial Baru"
                footer={
                    <div className="flex justify-end gap-2 w-full">
                        <button
                            type="button"
                            onClick={() => setResetPinTarget(null)}
                            disabled={isResettingPin}
                            className="px-4 py-2 text-xs font-semibold text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-xl transition"
                        >
                            Batal
                        </button>
                        <button
                            type="button"
                            onClick={confirmResetPin}
                            disabled={isResettingPin}
                            className="px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold rounded-xl transition shadow-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                        >
                            <KeyRound className="w-3.5 h-3.5" />
                            <span>{isResettingPin ? 'Mereset Kata Sandi...' : 'Ya, Reset Kata Sandi Sekarang'}</span>
                        </button>
                    </div>
                }
            >
                {resetPinTarget && (
                    <div className="space-y-3">
                        <p className="text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed">
                            Apakah Anda yakin ingin mereset kata sandi untuk petugas{' '}
                            <strong className="text-neutral-900 dark:text-white font-bold">{resetPinTarget.name}</strong>?
                        </p>

                        <div className="p-3 bg-neutral-100 dark:bg-neutral-800/60 rounded-xl text-xs space-y-1">
                            <div className="flex justify-between">
                                <span className="text-neutral-500">Nomor WhatsApp:</span>
                                <span className="font-mono font-bold text-neutral-800 dark:text-neutral-200">
                                    {resetPinTarget.phone_number}
                                </span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-neutral-500">Peran:</span>
                                <span className="font-bold text-orange-600 dark:text-orange-400">
                                    {resetPinTarget.role_label || resetPinTarget.role}
                                </span>
                            </div>
                        </div>

                        <div className="p-3 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/40 rounded-xl text-[11px] text-amber-800 dark:text-amber-300 flex items-start gap-2">
                            <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                            <span>
                                Kata sandi lama akan langsung dinonaktifkan. Sistem akan membuatkan <strong>kata sandi acak 6 digit baru</strong> yang dapat disalin dan langsung dibagikan kepada petugas.
                            </span>
                        </div>
                    </div>
                )}
            </BaseModal>

            {/* MODAL 6: Konfirmasi Nonaktifkan / Aktifkan Akun */}
            <BaseModal
                isOpen={!!toggleActiveTarget}
                onClose={() => setToggleActiveTarget(null)}
                maxWidth="md"
                icon={
                    toggleActiveTarget?.is_active ? (
                        <UserX className="w-5 h-5 text-rose-600" />
                    ) : (
                        <UserCheck className="w-5 h-5 text-emerald-600" />
                    )
                }
                title={
                    toggleActiveTarget?.is_active
                        ? 'Konfirmasi Penonaktifan Akun'
                        : 'Konfirmasi Pengaktifan Akun'
                }
                subtitle="Pengaturan Status Hak Akses Sistem"
                footer={
                    <div className="flex justify-end gap-2 w-full">
                        <button
                            type="button"
                            onClick={() => setToggleActiveTarget(null)}
                            disabled={isTogglingActive}
                            className="px-4 py-2 text-xs font-semibold text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-xl transition"
                        >
                            Batal
                        </button>
                        <button
                            type="button"
                            onClick={confirmToggleActive}
                            disabled={isTogglingActive}
                            className={`px-4 py-2 text-white text-xs font-bold rounded-xl transition shadow-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50 ${
                                toggleActiveTarget?.is_active
                                    ? 'bg-rose-600 hover:bg-rose-700'
                                    : 'bg-emerald-600 hover:bg-emerald-700'
                            }`}
                        >
                            {toggleActiveTarget?.is_active ? (
                                <>
                                    <UserX className="w-3.5 h-3.5" />
                                    <span>{isTogglingActive ? 'Memproses...' : 'Ya, Nonaktifkan Akun'}</span>
                                </>
                            ) : (
                                <>
                                    <UserCheck className="w-3.5 h-3.5" />
                                    <span>{isTogglingActive ? 'Memproses...' : 'Ya, Aktifkan Akun'}</span>
                                </>
                            )}
                        </button>
                    </div>
                }
            >
                {toggleActiveTarget && (
                    <div className="space-y-3">
                        <p className="text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed">
                            Apakah Anda yakin ingin{' '}
                            <strong className={toggleActiveTarget.is_active ? 'text-rose-600' : 'text-emerald-600'}>
                                {toggleActiveTarget.is_active ? 'menonaktifkan' : 'mengaktifkan kembali'}
                            </strong>{' '}
                            akun petugas{' '}
                            <strong className="text-neutral-900 dark:text-white font-bold">{toggleActiveTarget.name}</strong>?
                        </p>

                        <div className="p-3 bg-neutral-100 dark:bg-neutral-800/60 rounded-xl text-xs space-y-1">
                            <div className="flex justify-between">
                                <span className="text-neutral-500">Nomor WhatsApp:</span>
                                <span className="font-mono font-bold text-neutral-800 dark:text-neutral-200">
                                    {toggleActiveTarget.phone_number}
                                </span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-neutral-500">Peran & Wilayah:</span>
                                <span className="font-bold text-neutral-800 dark:text-neutral-200">
                                    {toggleActiveTarget.role_label || toggleActiveTarget.role}
                                </span>
                            </div>
                        </div>

                        {toggleActiveTarget.is_active ? (
                            <div className="p-3 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/40 rounded-xl text-[11px] text-rose-800 dark:text-rose-300 flex items-start gap-2">
                                <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                                <span>
                                    Petugas yang dinonaktifkan <strong>tidak akan dapat login</strong> ke aplikasi untuk melakukan input C1, verifikasi suara, maupun pencatatan kunjungan sampai diaktifkan kembali.
                                </span>
                            </div>
                        ) : (
                            <div className="p-3 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/40 rounded-xl text-[11px] text-emerald-800 dark:text-emerald-300 flex items-start gap-2">
                                <UserCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                                <span>
                                    Hak akses petugas akan segera dipulihkan dan yang bersangkutan dapat login kembali menggunakan kata sandi aktifnya.
                                </span>
                            </div>
                        )}
                    </div>
                )}
            </BaseModal>
        </AuthenticatedLayout>
    );
}
