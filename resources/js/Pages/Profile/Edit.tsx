import React, { useState } from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { PageProps } from '@/types';
import { Head, usePage } from '@inertiajs/react';
import DeleteUserForm from './Partials/DeleteUserForm';
import UpdatePasswordForm from './Partials/UpdatePasswordForm';
import UpdateProfileInformationForm from './Partials/UpdateProfileInformationForm';
import {
    UserCheck,
    Phone,
    Mail,
    MapPin,
    Shield,
    CheckCircle2,
    ChevronDown,
    ChevronUp,
    Vote,
    Users,
    KeyRound
} from 'lucide-react';

export default function Edit({
    mustVerifyEmail,
    status,
}: PageProps<{ mustVerifyEmail: boolean; status?: string }>) {
    const { auth, flash } = usePage<PageProps>().props as any;
    const user = auth.user;
    const [showDangerZone, setShowDangerZone] = useState(false);

    const getRoleBadge = (role: string) => {
        switch (role) {
            case 'admin_dpk':
                return {
                    label: 'Admin Kabupaten/Kota',
                    cls: 'bg-purple-100 text-purple-700 dark:bg-purple-950/50 dark:text-purple-300 border-purple-200 dark:border-purple-800',
                };
            case 'admin_dpc':
                return {
                    label: 'Admin DPC (Kecamatan)',
                    cls: 'bg-blue-100 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300 border-blue-200 dark:border-blue-800',
                };
            case 'operator_dpra':
                return {
                    label: 'Operator DPRa (Desa)',
                    cls: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
                };
            case 'saksi':
                return {
                    label: 'Saksi TPS',
                    cls: 'bg-orange-100 text-orange-700 dark:bg-orange-950/50 dark:text-orange-300 border-orange-200 dark:border-orange-800',
                };
            case 'relawan':
                return {
                    label: 'Relawan Lapangan',
                    cls: 'bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300 border-amber-200 dark:border-amber-800',
                };
            default:
                return {
                    label: role,
                    cls: 'bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300 border-neutral-200 dark:border-neutral-700',
                };
        }
    };

    const formatTerritory = () => {
        if (!user) return '-';
        if (user.role === 'admin_dpk') {
            return 'Seluruh Kabupaten Bondowoso';
        }
        if (user.role === 'admin_dpc') {
            const kec = user.wilayah?.nama || user.kecamatan?.nama || 'Kecamatan';
            return `Kecamatan ${kec}`;
        }
        if (user.role === 'operator_dpra' || user.role === 'relawan') {
            const desa = user.wilayah?.nama || user.desa?.nama || 'Desa';
            const kec = user.wilayah?.parent?.nama || user.desa?.parent?.nama;
            return kec ? `Desa ${desa} (Kec. ${kec})` : `Desa ${desa}`;
        }
        if (user.role === 'saksi') {
            const tpsNum = user.tps?.nomor_tps ? `TPS ${user.tps.nomor_tps}` : 'TPS';
            const desa = user.tps?.desa?.nama || user.wilayah?.nama || 'Desa';
            const kec = user.tps?.desa?.parent?.nama || user.wilayah?.parent?.nama;
            return kec ? `${tpsNum} - Desa ${desa} (Kec. ${kec})` : `${tpsNum} - Desa ${desa}`;
        }
        return user.wilayah?.nama || 'Kab. Bondowoso';
    };

    const roleInfo = getRoleBadge(user?.role || '');

    return (
        <AuthenticatedLayout
            header={
                <h2 className="text-lg sm:text-xl font-bold text-neutral-800 dark:text-neutral-100 flex items-center gap-2">
                    <UserCheck className="w-5 h-5 text-orange-600" />
                    Profil & Akun Pengguna
                </h2>
            }
        >
            <Head title="Profil Pengguna - SIM PKS" />

            <div className="py-5 px-3 sm:px-4 max-w-5xl mx-auto space-y-5 pb-24 md:pb-8">
                {/* Flash Success / Error Notification */}
                {flash?.success && (
                    <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        <span>{flash.success}</span>
                    </div>
                )}

                {/* HERO CARD IDENTITAS PERSONIL */}
                <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-3xl p-5 sm:p-7 shadow-xs">
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                        <div className="flex items-center gap-4">
                            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-orange-500 to-orange-700 text-white font-black text-2xl flex items-center justify-center shadow-md shrink-0">
                                {user?.name ? user.name.charAt(0).toUpperCase() : 'P'}
                            </div>
                            <div className="space-y-1">
                                <div className="flex items-center gap-2 flex-wrap">
                                    <h3 className="text-lg sm:text-xl font-extrabold text-neutral-900 dark:text-white">
                                        {user?.name || 'Petugas'}
                                    </h3>
                                    <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${roleInfo.cls}`}>
                                        {roleInfo.label}
                                    </span>
                                </div>
                                <p className="text-xs text-neutral-500 flex items-center gap-1.5">
                                    <MapPin className="w-3.5 h-3.5 text-orange-600 shrink-0" />
                                    <span>Penugasan: <strong className="text-neutral-700 dark:text-neutral-300">{formatTerritory()}</strong></span>
                                </p>
                            </div>
                        </div>

                        <div className="flex items-center gap-2 self-start sm:self-center">
                            <span className="px-3 py-1 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 text-emerald-600 dark:text-emerald-400 text-xs font-semibold flex items-center gap-1.5">
                                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                                Status Akun Aktif
                            </span>
                        </div>
                    </div>

                    {/* Chips Detail Kontak & Penugasan */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-5 mt-5 border-t border-neutral-100 dark:border-neutral-800 text-xs">
                        <div className="p-3 bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 rounded-2xl space-y-1">
                            <span className="text-[10px] uppercase font-bold text-neutral-400 block tracking-wider flex items-center gap-1">
                                <Phone className="w-3 h-3 text-orange-600" />
                                No. WhatsApp (Login)
                            </span>
                            <span className="font-mono font-bold text-neutral-900 dark:text-white text-xs">
                                {user?.phone_number || '-'}
                            </span>
                        </div>

                        <div className="p-3 bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 rounded-2xl space-y-1">
                            <span className="text-[10px] uppercase font-bold text-neutral-400 block tracking-wider flex items-center gap-1">
                                <Mail className="w-3 h-3 text-orange-600" />
                                Alamat Email
                            </span>
                            <span className="font-medium text-neutral-900 dark:text-white text-xs truncate block">
                                {user?.email || 'Belum ditautkan'}
                            </span>
                        </div>

                        <div className="p-3 bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 rounded-2xl space-y-1">
                            <span className="text-[10px] uppercase font-bold text-neutral-400 block tracking-wider flex items-center gap-1">
                                <Shield className="w-3 h-3 text-orange-600" />
                                Otoritas Wilayah
                            </span>
                            <span className="font-semibold text-neutral-900 dark:text-white text-xs truncate block">
                                {formatTerritory()}
                            </span>
                        </div>
                    </div>
                </div>

                {/* FORM 1: INFORMASI PROFIL & KONTAK */}
                <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-3xl p-5 sm:p-7 shadow-xs">
                    <UpdateProfileInformationForm
                        mustVerifyEmail={mustVerifyEmail}
                        status={status}
                        className="max-w-2xl"
                    />
                </div>

                {/* FORM 2: KEAMANAN & KATA SANDI */}
                <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-3xl p-5 sm:p-7 shadow-xs">
                    <UpdatePasswordForm className="max-w-2xl" />
                </div>

                {/* FORM 3: PENGELOLAAN / PENGHAPUSAN AKUN (ACCORDION DANGER ZONE) */}
                <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-3xl p-5 sm:p-6 shadow-xs">
                    <button
                        type="button"
                        onClick={() => setShowDangerZone(!showDangerZone)}
                        className="w-full flex items-center justify-between text-left text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200 transition"
                    >
                        <div className="flex items-center gap-2">
                            <Shield className="w-4 h-4 text-neutral-400" />
                            <span className="text-xs font-bold">Pengaturan Lanjutan & Penghapusan Akun</span>
                        </div>
                        {showDangerZone ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </button>

                    {showDangerZone && (
                        <div className="pt-4 mt-4 border-t border-neutral-100 dark:border-neutral-800">
                            <DeleteUserForm className="max-w-2xl" />
                        </div>
                    )}
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
