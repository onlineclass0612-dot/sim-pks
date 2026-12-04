import React from 'react';
import { UserPlus, FileSpreadsheet } from 'lucide-react';
import SearchBar from '@/Components/SearchBar';
import AppButton from '@/Components/AppButton';

interface UserFilterBarProps {
    search: string;
    onSearchChange: (value: string) => void;
    onSearchSubmit: (e: React.FormEvent) => void;
    onResetSearch: () => void;
    selectedRole: string;
    onRoleChange: (role: string) => void;
    isAdminKabupaten: boolean;
    isAdminDpc: boolean;
    isOperatorDpra: boolean;
    totalUsers: number;
    desaName?: string;
    onOpenCreateModal: () => void;
    onOpenImportModal: () => void;
}

export default function UserFilterBar({
    search,
    onSearchChange,
    onSearchSubmit,
    onResetSearch,
    selectedRole,
    onRoleChange,
    isAdminKabupaten,
    isAdminDpc,
    isOperatorDpra,
    totalUsers,
    desaName,
    onOpenCreateModal,
    onOpenImportModal,
}: UserFilterBarProps) {
    return (
        <div className="space-y-4 mb-5">
            {/* Header Toolbar */}
            <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3">
                <div>
                    <h3 className="font-bold text-base text-neutral-900 dark:text-white">
                        {isOperatorDpra ? 'Personil Lapangan Desa' : 'Daftar Akun Pengguna'} ({totalUsers})
                    </h3>
                    <p className="text-xs text-neutral-500">
                        {isOperatorDpra 
                            ? `Kelola saksi TPS dan relawan untuk wilayah ${desaName || 'Desa Anda'}`
                            : isAdminDpc 
                            ? 'Kelola akun saksi dan relawan di wilayah kecamatan Anda' 
                            : 'Kelola akun admin, saksi TPS, relawan, dan operator se-kabupaten'}
                    </p>
                </div>
                <div className="flex flex-col sm:flex-row gap-2">
                    <AppButton
                        variant="secondary"
                        size="md"
                        onClick={onOpenImportModal}
                        icon={<FileSpreadsheet className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />}
                        className="w-full sm:w-auto"
                    >
                        <span>Export / Import Excel</span>
                    </AppButton>
                    <AppButton
                        variant="primary"
                        size="md"
                        onClick={onOpenCreateModal}
                        icon={<UserPlus className="w-4 h-4" />}
                        className="w-full sm:w-auto"
                    >
                        <span>Buat Akun Baru</span>
                    </AppButton>
                </div>
            </div>

            {/* Filter Bar */}
            <form onSubmit={onSearchSubmit} className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3">
                <SearchBar
                    value={search}
                    onChange={onSearchChange}
                    onSubmit={onSearchSubmit}
                    onClear={onResetSearch}
                    placeholder="Cari nama atau no. WhatsApp..."
                    inputClassName="min-h-[42px]"
                />

                <div>
                    <select
                        value={selectedRole}
                        onChange={(e) => onRoleChange(e.target.value)}
                        className="w-full min-h-[42px] px-3 py-2 bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 rounded-xl text-sm sm:text-xs text-neutral-700 dark:text-neutral-300 focus:ring-2 focus:ring-orange-500 font-medium"
                    >
                        <option value="">Semua Peran</option>
                        {isAdminKabupaten && <option value="admin_dpk">Admin Kabupaten/Kota</option>}
                        {isAdminKabupaten && <option value="admin_dpc">Admin DPC</option>}
                        {(isAdminKabupaten || isAdminDpc) && <option value="operator_dpra">Operator DPRa</option>}
                        <option value="saksi">Saksi TPS</option>
                        <option value="relawan">Relawan</option>
                    </select>
                </div>

                <div>
                    <button
                        type="submit"
                        className="w-full min-h-[42px] py-2 bg-neutral-800 hover:bg-neutral-700 dark:bg-white dark:text-neutral-900 active:scale-[0.98] text-white text-xs font-bold rounded-xl transition cursor-pointer"
                    >
                        Terapkan Filter
                    </button>
                </div>
            </form>
        </div>
    );
}
