import React from 'react';
import Pagination from '@/Components/Pagination';
import EmptyState from '@/Components/EmptyState';
import { KeyRound, Users } from 'lucide-react';
import { UserItem } from '@/types/user';

interface UserTableProps {
    users: {
        data: UserItem[];
        current_page: number;
        last_page: number;
        total: number;
        links?: Array<{ url: string | null; label: string; active: boolean }>;
    };
    formatUserTerritory: (u: UserItem) => string;
    canResetUserPin: (u: UserItem) => boolean;
    canToggleUser: (u: UserItem) => boolean;
    onResetPin: (u: UserItem) => void;
    onToggleActive: (u: UserItem) => void;
}

const getRoleBadgeLabel = (u: UserItem): string => {
    if (u.role_label && u.role_label.trim() !== '') {
        return u.role_label;
    }
    switch (u.role) {
        case 'admin_dpk':
            return 'Admin Kabupaten/Kota';
        case 'admin_dpc':
            return 'Admin DPC';
        case 'operator_dpra':
            return 'Operator DPRa';
        case 'saksi':
            return 'Saksi TPS';
        case 'relawan':
            return 'Relawan';
        default:
            return u.role || 'Pengguna';
    }
};

export default function UserTable({
    users,
    formatUserTerritory,
    canResetUserPin,
    canToggleUser,
    onResetPin,
    onToggleActive,
}: UserTableProps) {
    return (
        <div className="space-y-4">
            {/* Tampilan Mobile Card (< 640px) */}
            <div className="sm:hidden divide-y divide-neutral-100 dark:divide-neutral-800 border-t border-neutral-100 dark:border-neutral-800">
                {users.data.length === 0 ? (
                    <EmptyState
                        icon={Users}
                        title="Tidak ada data pengguna yang cocok"
                        description="Coba ubah kata kunci pencarian atau sesuaikan filter peran."
                        className="my-4"
                    />
                ) : (
                    users.data.map((u) => (
                        <div key={u.id} className="py-3.5 space-y-2.5">
                            <div className="flex items-start justify-between gap-2">
                                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                    <div className="w-9 h-9 rounded-xl bg-orange-100 dark:bg-orange-950/60 text-orange-700 dark:text-orange-400 font-bold text-sm flex items-center justify-center flex-shrink-0">
                                        {u.name.charAt(0).toUpperCase()}
                                    </div>
                                    <div className="min-w-0">
                                        <h4 className="font-bold text-xs text-neutral-900 dark:text-white truncate">
                                            {u.name}
                                        </h4>
                                        <p className="text-[11px] font-mono text-neutral-500 truncate">
                                            {u.phone_number}
                                        </p>
                                    </div>
                                </div>

                                <span className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full flex-shrink-0 ${
                                    u.is_active
                                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
                                        : 'bg-rose-100 text-rose-800 dark:bg-rose-950/40 dark:text-rose-300'
                                }`}>
                                    <span className={`w-1.5 h-1.5 rounded-full ${u.is_active ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                                    {u.is_active ? 'Aktif' : 'Nonaktif'}
                                </span>
                            </div>

                            {/* Role & Penugasan */}
                            <div className="flex items-center justify-between text-xs pt-1 border-t border-neutral-100 dark:border-neutral-800/60">
                                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                    u.role === 'admin_dpk'
                                        ? 'bg-purple-100 text-purple-700 dark:bg-purple-950/40 dark:text-purple-300'
                                        : u.role === 'saksi'
                                        ? 'bg-orange-100 text-orange-700 dark:bg-orange-950/40 dark:text-orange-300'
                                        : u.role === 'relawan'
                                        ? 'bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300'
                                        : 'bg-neutral-200 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300'
                                }`}>
                                    {getRoleBadgeLabel(u)}
                                </span>
                                <span className="text-[11px] text-neutral-500 truncate ml-2">
                                    {formatUserTerritory(u)}
                                </span>
                            </div>

                            {/* Tombol Aksi Mobile */}
                            <div className="grid grid-cols-2 gap-2 pt-0.5">
                                {canResetUserPin(u) ? (
                                    <button
                                        type="button"
                                        onClick={() => onResetPin(u)}
                                        className="min-h-[38px] py-1.5 bg-neutral-100 dark:bg-neutral-800 hover:bg-orange-600 hover:text-white rounded-xl text-xs font-semibold text-neutral-700 dark:text-neutral-300 flex items-center justify-center gap-1.5 transition active:scale-[0.98] cursor-pointer"
                                    >
                                        <KeyRound className="w-3.5 h-3.5" />
                                        <span>Reset Kata Sandi</span>
                                    </button>
                                ) : (
                                    <div />
                                )}
                                {canToggleUser(u) && (
                                    <button
                                        type="button"
                                        onClick={() => onToggleActive(u)}
                                        className={`min-h-[38px] py-1.5 rounded-xl text-xs font-semibold transition active:scale-[0.98] cursor-pointer ${
                                            u.is_active
                                                ? 'bg-rose-50 text-rose-600 hover:bg-rose-100 dark:bg-rose-950/30'
                                                : 'bg-emerald-50 text-emerald-600 hover:bg-emerald-100 dark:bg-emerald-950/30'
                                        }`}
                                    >
                                        {u.is_active ? 'Nonaktifkan' : 'Aktifkan'}
                                    </button>
                                )}
                            </div>
                        </div>
                    ))
                )}
            </div>

            {/* Tampilan Desktop Table (>= 640px) */}
            <div className="hidden sm:block overflow-x-auto border border-neutral-200 dark:border-neutral-800 rounded-2xl">
                <table className="w-full text-left text-xs">
                    <thead className="bg-neutral-50 dark:bg-neutral-950 text-neutral-500 uppercase tracking-wider text-[10px] border-b border-neutral-200 dark:border-neutral-800 font-semibold">
                        <tr>
                            <th className="py-3.5 px-4">Nama Petugas</th>
                            <th className="py-3.5 px-4">Nomor WhatsApp</th>
                            <th className="py-3.5 px-4">Peran</th>
                            <th className="py-3.5 px-4">Wilayah Tugas</th>
                            <th className="py-3.5 px-4">Status</th>
                            <th className="py-3.5 px-4 text-right">Aksi</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800 font-medium">
                        {users.data.length === 0 ? (
                            <tr>
                                <td colSpan={6} className="py-8 text-center text-neutral-400">
                                    <EmptyState
                                        icon={Users}
                                        title="Tidak ada data pengguna yang cocok"
                                        description="Coba ubah kata kunci pencarian atau sesuaikan filter peran."
                                    />
                                </td>
                            </tr>
                        ) : (
                            users.data.map((u) => (
                                <tr key={u.id} className="hover:bg-neutral-50/50 dark:hover:bg-neutral-800/20 transition">
                                    <td className="py-3.5 px-4 font-semibold text-neutral-900 dark:text-white">
                                        {u.name}
                                    </td>
                                    <td className="py-3.5 px-4 font-mono text-neutral-600 dark:text-neutral-400">
                                        {u.phone_number}
                                    </td>
                                    <td className="py-3.5 px-4">
                                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                                            u.role === 'admin_dpk'
                                                ? 'bg-purple-100 text-purple-700 dark:bg-purple-950/40 dark:text-purple-300'
                                                : u.role === 'saksi'
                                                ? 'bg-orange-100 text-orange-700 dark:bg-orange-950/40 dark:text-orange-300'
                                                : u.role === 'relawan'
                                                ? 'bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300'
                                                : 'bg-neutral-200 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300'
                                        }`}>
                                            {getRoleBadgeLabel(u)}
                                        </span>
                                    </td>
                                    <td className="py-3.5 px-4 text-neutral-600 dark:text-neutral-400">
                                        {formatUserTerritory(u)}
                                    </td>
                                    <td className="py-3.5 px-4">
                                        <span className={`inline-flex items-center gap-1.5 text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                                            u.is_active
                                                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
                                                : 'bg-rose-100 text-rose-800 dark:bg-rose-950/40 dark:text-rose-300'
                                        }`}>
                                            <span className={`w-1.5 h-1.5 rounded-full ${u.is_active ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                                            {u.is_active ? 'Aktif' : 'Nonaktif'}
                                        </span>
                                    </td>
                                    <td className="py-3.5 px-4 text-right space-x-2">
                                        {canResetUserPin(u) && (
                                            <button
                                                type="button"
                                                onClick={() => onResetPin(u)}
                                                className="px-2.5 py-1 text-neutral-500 hover:text-orange-600 font-medium rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 transition cursor-pointer"
                                            >
                                                Reset Kata Sandi
                                            </button>
                                        )}
                                        {canToggleUser(u) && (
                                            <button
                                                type="button"
                                                onClick={() => onToggleActive(u)}
                                                className={`px-2.5 py-1 font-medium rounded-lg transition cursor-pointer ${
                                                    u.is_active 
                                                        ? 'text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30' 
                                                        : 'text-emerald-500 hover:bg-emerald-50 dark:hover:bg-emerald-950/30'
                                                }`}
                                            >
                                                {u.is_active ? 'Nonaktifkan' : 'Aktifkan'}
                                            </button>
                                        )}
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            {/* Pagination */}
            {users.links && (
                <div className="mt-5">
                    <Pagination links={users.links} />
                </div>
            )}
        </div>
    );
}
