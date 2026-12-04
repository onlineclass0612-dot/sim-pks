import ApplicationLogo from '@/Components/ApplicationLogo';
import { Link, usePage } from '@inertiajs/react';
import { PropsWithChildren, ReactNode, useEffect, useState } from 'react';
import {
    LayoutDashboard,
    Users,
    Vote,
    Activity,
    CheckSquare,
    Calculator,
    MapPin,
    Map as MapIcon,
    Layers,
    UserCheck,
    ClipboardCheck,
    Archive,
    LogOut,
    X,
    ChevronRight,
    ChevronLeft,
    User,
    Calendar,
    Clock,
} from 'lucide-react';

interface NavItemProps {
    href: string;
    active: boolean;
    icon: React.ComponentType<{ className?: string }>;
    label: string;
    onClick: () => void;
    tabletExpanded: boolean;
}

function NavItem({ href, active, icon: Icon, label, onClick, tabletExpanded }: NavItemProps) {
    return (
        <Link
            href={href}
            onClick={onClick}
            title={label}
            className={`flex items-center rounded-xl text-xs font-semibold transition group ${
                tabletExpanded
                    ? 'justify-start gap-3 px-3 py-2.5'
                    : 'justify-start gap-3 px-3 py-2.5 md:px-0 md:py-2.5 md:justify-center lg:justify-start lg:gap-3 lg:px-3 lg:py-2.5'
            } ${
                active
                    ? 'bg-orange-50 text-orange-600 dark:bg-orange-950/40 dark:text-orange-400 font-bold'
                    : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800 hover:text-neutral-900 dark:hover:text-white'
            }`}
        >
            <Icon className="w-4 h-4 shrink-0" />
            <span
                className={`whitespace-nowrap transition-opacity duration-200 ${
                    tabletExpanded ? 'inline' : 'inline md:hidden lg:inline'
                }`}
            >
                {label}
            </span>
        </Link>
    );
}

function SectionGroup({
    title,
    tabletExpanded,
    children,
}: {
    title: string;
    tabletExpanded: boolean;
    children: ReactNode;
}) {
    return (
        <div>
            <span
                className={`px-3 text-[10px] font-bold uppercase tracking-wider text-neutral-400 dark:text-neutral-500 mb-1 whitespace-nowrap ${
                    tabletExpanded ? 'block' : 'block md:hidden lg:block'
                }`}
            >
                {title}
            </span>
            <div
                className={`mx-2 my-1.5 border-t border-neutral-100 dark:border-neutral-800/80 ${
                    tabletExpanded ? 'hidden' : 'hidden md:block lg:hidden'
                }`}
            />
            <div className="space-y-1">{children}</div>
        </div>
    );
}

function HeaderDateTime() {
    const [now, setNow] = useState<Date>(() => new Date());

    useEffect(() => {
        const timer = setInterval(() => {
            setNow(new Date());
        }, 1000);
        return () => clearInterval(timer);
    }, []);

    const dateStr = new Intl.DateTimeFormat('id-ID', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    }).format(now);

    const timeStr = new Intl.DateTimeFormat('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
    })
        .format(now)
        .replace(/\./g, ':');

    return (
        <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs font-medium text-neutral-500 dark:text-neutral-400 bg-transparent">
            <span className="inline-flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-orange-500/80 dark:text-orange-400/80 shrink-0" />
                <span>{dateStr}</span>
            </span>
            <span className="text-neutral-300 dark:text-neutral-600 select-none">&bull;</span>
            <span className="inline-flex items-center gap-1.5 tabular-nums font-mono">
                <Clock className="w-3.5 h-3.5 text-orange-500/80 dark:text-orange-400/80 shrink-0" />
                <span>{timeStr} WIB</span>
            </span>
        </div>
    );
}

export default function AuthenticatedLayout({
    header,
    children,
}: PropsWithChildren<{ header?: ReactNode }>) {
    const user = usePage().props.auth.user as any;
    const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
    const [tabletExpanded, setTabletExpanded] = useState(false);

    // Pemetaan Role Sesuai Spesifikasi (admin_dpk = Admin Kabupaten/Kota)
    const getRoleLabel = (role: string) => {
        switch (role) {
            case 'admin_dpk':
                return 'Admin Kabupaten/Kota';
            case 'admin_dpc':
                return 'Admin DPC (Kecamatan)';
            case 'operator_dpra':
                return 'Operator DPRa (Desa)';
            case 'saksi':
                return 'Saksi TPS';
            case 'relawan':
                return 'Relawan Lapangan';
            default:
                return role;
        }
    };

    const isAdmin = user.role === 'admin_dpk' || user.role === 'admin_dpc';
    const isVerifier = isAdmin || user.role === 'operator_dpra';
    const canManageUsers = isAdmin || user.role === 'operator_dpra';

    const closeSidebar = () => {
        setMobileDrawerOpen(false);
        setTabletExpanded(false);
    };

    const toggleSidebar = () => {
        if (typeof window !== 'undefined' && window.innerWidth >= 768 && window.innerWidth < 1024) {
            setTabletExpanded((prev) => !prev);
        } else {
            setMobileDrawerOpen((prev) => !prev);
        }
    };

    const isExpandedOrOpen = mobileDrawerOpen || tabletExpanded;

    return (
        <div className="min-h-screen bg-neutral-100 dark:bg-neutral-950 text-neutral-900 dark:text-neutral-100 flex flex-col">
            {/* BACKDROP OVERLAY KHUSUS TABLET (Saat Expanded) & MOBILE (Saat Drawer Terbuka) */}
            {(mobileDrawerOpen || tabletExpanded) && (
                <div
                    onClick={closeSidebar}
                    className={`fixed inset-0 z-40 bg-black/60 backdrop-blur-xs transition-opacity lg:hidden ${
                        tabletExpanded ? 'hidden md:block' : ''
                    } ${mobileDrawerOpen ? 'block' : 'hidden md:hidden'}`}
                    aria-hidden="true"
                />
            )}

            {/* SIDEBAR ADAPTIF 3-DEVICE:
                - Desktop (lg: >= 1024px): Default Terbuka Penuh (w-64)
                - Tablet (md: 768px - 1023px): Default Icon-Rail (w-16), Mengembang Penuh (w-64) saat diklik
                - Mobile (< 768px): Default Tertutup (-translate-x-full), Slide-in Drawer Penuh (w-64) saat diklik
            */}
            <aside
                className={`fixed inset-y-0 left-0 z-50 bg-white dark:bg-neutral-900 border-r border-neutral-200 dark:border-neutral-800 flex flex-col transition-all duration-300 ease-in-out
                    ${mobileDrawerOpen ? 'translate-x-0 w-64 shadow-2xl' : '-translate-x-full w-64'}
                    md:translate-x-0 ${tabletExpanded ? 'md:w-64 md:shadow-2xl' : 'md:w-16 md:shadow-none'}
                    lg:translate-x-0 lg:w-64 lg:shadow-none
                `}
            >
                {/* TOMBOL TAB DRAWER MENEMPEL DI TEPI KANAN SIDEBAR (Khusus Tablet & Mobile) */}
                <button
                    type="button"
                    onClick={toggleSidebar}
                    aria-label={isExpandedOrOpen ? 'Tutup Menu Navigasi' : 'Buka Menu Navigasi'}
                    title={isExpandedOrOpen ? 'Tutup Menu Navigasi' : 'Buka Menu Navigasi'}
                    className="absolute left-full top-1/2 -translate-y-1/2 z-50 lg:hidden group flex items-center justify-start cursor-pointer focus:outline-hidden py-2.5 pr-6 pl-0 select-none"
                >
                    <div className="bg-orange-600/90 hover:bg-orange-600 text-white pl-0.5 pr-1 py-3.5 rounded-r-lg shadow-md border-y border-r border-orange-400/30 backdrop-blur-xs flex items-center justify-center transition-all duration-200 active:scale-95">
                        {isExpandedOrOpen ? (
                            <ChevronLeft className="w-3.5 h-3.5 text-white/95 group-hover:-translate-x-0.5 transition-transform" />
                        ) : (
                            <ChevronRight className="w-3.5 h-3.5 text-white/95 group-hover:translate-x-0.5 transition-transform" />
                        )}
                    </div>
                </button>

                {/* Header Identitas Sidebar */}
                <div
                    className={`h-16 border-b border-neutral-200 dark:border-neutral-800 flex items-center flex-shrink-0 transition-all duration-300 ${
                        tabletExpanded
                            ? 'px-5 justify-between'
                            : 'px-5 md:px-0 md:justify-center lg:px-5 lg:justify-between'
                    }`}
                >
                    <div className="flex items-center gap-3 overflow-hidden">
                        <button
                            type="button"
                            onClick={() => {
                                if (
                                    typeof window !== 'undefined' &&
                                    window.innerWidth >= 768 &&
                                    window.innerWidth < 1024
                                ) {
                                    setTabletExpanded((prev) => !prev);
                                }
                            }}
                            title={tabletExpanded ? 'Kecilkan Sidebar' : 'Buka Sidebar Lengkap'}
                            className="w-9 h-9 rounded-xl bg-orange-600 flex items-center justify-center text-white font-black text-lg shadow-xs shrink-0 cursor-pointer md:cursor-pointer lg:cursor-default"
                        >
                            PKS
                        </button>
                        <div
                            className={`transition-opacity duration-200 ${
                                tabletExpanded ? 'block' : 'block md:hidden lg:block'
                            }`}
                        >
                            <span className="font-black text-base tracking-tight text-neutral-900 dark:text-white block leading-none whitespace-nowrap">
                                SIM PKS
                            </span>
                            <span className="text-[10px] text-orange-600 dark:text-orange-400 font-bold uppercase tracking-wider whitespace-nowrap">
                                Kab. Bondowoso
                            </span>
                        </div>
                    </div>

                    {/* Tombol Tutup Khusus Tablet (expanded) & Mobile (drawer terbuka) */}
                    <button
                        type="button"
                        onClick={closeSidebar}
                        className={`p-1.5 rounded-xl text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition lg:hidden ${
                            (mobileDrawerOpen ? 'block' : 'hidden') +
                            ' ' +
                            (tabletExpanded ? 'md:block' : 'md:hidden')
                        }`}
                        title="Tutup Menu"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Profil Ringkas Pengguna */}
                <div
                    className={`border-b border-neutral-200 dark:border-neutral-800 flex items-center bg-neutral-50/50 dark:bg-neutral-950/40 flex-shrink-0 transition-all duration-300 ${
                        tabletExpanded
                            ? 'p-4 gap-3'
                            : 'p-4 gap-3 md:p-2.5 md:justify-center md:gap-0 lg:p-4 lg:gap-3 lg:justify-start'
                    }`}
                >
                    <div
                        className="w-10 h-10 rounded-xl bg-orange-100 dark:bg-orange-950/60 text-orange-600 dark:text-orange-400 font-bold flex items-center justify-center flex-shrink-0 text-sm"
                        title={user.name}
                    >
                        {user.name.charAt(0).toUpperCase()}
                    </div>
                    <div
                        className={`min-w-0 flex-1 overflow-hidden ${
                            tabletExpanded ? 'block' : 'block md:hidden lg:block'
                        }`}
                    >
                        <span className="block text-xs font-bold text-neutral-900 dark:text-white truncate">
                            {user.name}
                        </span>
                        <span className="inline-block mt-0.5 px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider bg-orange-100 text-orange-800 dark:bg-orange-950/40 dark:text-orange-300 truncate max-w-full">
                            {getRoleLabel(user.role)}
                        </span>
                    </div>
                </div>

                {/* Daftar Menu Lengkap Sidebar (Scrollable) */}
                <div className="flex-1 overflow-y-auto p-3 space-y-4">
                    {/* 1. UTAMA */}
                    <SectionGroup title="Utama" tabletExpanded={tabletExpanded}>
                        <NavItem
                            href={route('dashboard')}
                            active={route().current('dashboard')}
                            icon={LayoutDashboard}
                            label="Dashboard"
                            onClick={closeSidebar}
                            tabletExpanded={tabletExpanded}
                        />
                    </SectionGroup>

                    {/* 2. PEMETAAN */}
                    <SectionGroup title="Pemetaan" tabletExpanded={tabletExpanded}>
                        <NavItem
                            href={route('kunjungan.index')}
                            active={route().current('kunjungan.*')}
                            icon={Users}
                            label="Kunjungan"
                            onClick={closeSidebar}
                            tabletExpanded={tabletExpanded}
                        />

                        <NavItem
                            href={route('peta.index')}
                            active={route().current('peta.*')}
                            icon={MapIcon}
                            label="Peta Sebaran"
                            onClick={closeSidebar}
                            tabletExpanded={tabletExpanded}
                        />
                    </SectionGroup>

                    {/* 3. QUICK COUNT */}
                    <SectionGroup title="Quick Count" tabletExpanded={tabletExpanded}>
                        <NavItem
                            href={route('qc.live')}
                            active={route().current('qc.live')}
                            icon={Activity}
                            label="Live Count"
                            onClick={closeSidebar}
                            tabletExpanded={tabletExpanded}
                        />

                        {user.role === 'saksi' && (
                            <NavItem
                                href={route('qc.input')}
                                active={route().current('qc.input')}
                                icon={Vote}
                                label="Input C1"
                                onClick={closeSidebar}
                                tabletExpanded={tabletExpanded}
                            />
                        )}

                        {isVerifier && (
                            <>
                                <NavItem
                                    href={route('monitoring.saksi')}
                                    active={route().current('monitoring.saksi*')}
                                    icon={ClipboardCheck}
                                    label="Kontrol Saksi"
                                    onClick={closeSidebar}
                                    tabletExpanded={tabletExpanded}
                                />

                                <NavItem
                                    href={route('qc.verifikasi')}
                                    active={route().current('qc.verifikasi*')}
                                    icon={CheckSquare}
                                    label="Verifikasi C1"
                                    onClick={closeSidebar}
                                    tabletExpanded={tabletExpanded}
                                />
                            </>
                        )}

                        <NavItem
                            href={route('simulasi.index')}
                            active={route().current('simulasi.*')}
                            icon={Calculator}
                            label="Simulasi Kursi"
                            onClick={closeSidebar}
                            tabletExpanded={tabletExpanded}
                        />
                    </SectionGroup>

                    {/* 4. MASTER DATA / PERSONIL */}
                    {canManageUsers && (
                        <SectionGroup
                            title={isAdmin ? 'Master Data' : 'Personil'}
                            tabletExpanded={tabletExpanded}
                        >
                            {isAdmin && (
                                <>
                                    <NavItem
                                        href={route('master.wilayah.index')}
                                        active={route().current('master.wilayah.*')}
                                        icon={MapPin}
                                        label="Wilayah & TPS"
                                        onClick={closeSidebar}
                                        tabletExpanded={tabletExpanded}
                                    />

                                    <NavItem
                                        href={route('master.partai.index')}
                                        active={route().current('master.partai.*')}
                                        icon={Layers}
                                        label="Partai"
                                        onClick={closeSidebar}
                                        tabletExpanded={tabletExpanded}
                                    />
                                </>
                            )}

                            <NavItem
                                href={route('master.pengguna.index')}
                                active={route().current('master.pengguna.*')}
                                icon={UserCheck}
                                label={user.role === 'operator_dpra' ? 'Saksi & Relawan' : 'Pengguna'}
                                onClick={closeSidebar}
                                tabletExpanded={tabletExpanded}
                            />
                        </SectionGroup>
                    )}

                    {/* 5. PENGATURAN */}
                    <SectionGroup title="Pengaturan" tabletExpanded={tabletExpanded}>
                        {user.role === 'admin_dpk' && (
                            <NavItem
                                href={route('backup.index')}
                                active={route().current('backup.*')}
                                icon={Archive}
                                label="Backup Data"
                                onClick={closeSidebar}
                                tabletExpanded={tabletExpanded}
                            />
                        )}

                        <NavItem
                            href={route('profile.edit')}
                            active={route().current('profile.*')}
                            icon={User}
                            label="Profil"
                            onClick={closeSidebar}
                            tabletExpanded={tabletExpanded}
                        />
                    </SectionGroup>
                </div>

                {/* Footer Sidebar: Tombol Keluar */}
                <div
                    className={`border-t border-neutral-200 dark:border-neutral-800 flex-shrink-0 transition-all duration-300 ${
                        tabletExpanded ? 'p-3' : 'p-3 md:p-2 lg:p-3'
                    }`}
                >
                    <Link
                        href={route('logout')}
                        method="post"
                        as="button"
                        title="Keluar Sistem"
                        className={`w-full flex items-center justify-center rounded-xl text-xs font-bold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition text-center ${
                            tabletExpanded
                                ? 'gap-2.5 px-3 py-2.5'
                                : 'gap-2.5 px-3 py-2.5 md:px-0 md:py-2.5 lg:gap-2.5 lg:px-3 lg:py-2.5'
                        }`}
                    >
                        <LogOut className="w-4 h-4 shrink-0" />
                        <span
                            className={`whitespace-nowrap transition-opacity duration-200 ${
                                tabletExpanded ? 'inline' : 'inline md:hidden lg:inline'
                            }`}
                        >
                            Keluar Sistem
                        </span>
                    </Link>
                </div>
            </aside>

            {/* AREA UTAMA (MAIN CONTENT WRAPPER):
                - Mobile (< 768px): pl-0 (lebar penuh)
                - Tablet (md: 768px - 1023px): pl-16 (sejajar dengan mini icon-rail)
                - Desktop (lg: >= 1024px): pl-64 (sejajar dengan sidebar permanen)
            */}
            <div className="flex flex-col flex-1 min-h-screen transition-all duration-300 ease-in-out pl-0 md:pl-16 lg:pl-64">
                {/* Header Konten Halaman */}
                {header && (
                    <header className="bg-white dark:bg-neutral-900 border-b border-neutral-200 dark:border-neutral-800 sticky top-0 z-30">
                        <div className="mx-auto max-w-7xl px-3.5 py-3.5 sm:px-6 lg:px-8">
                            {header}
                            <HeaderDateTime />
                        </div>
                    </header>
                )}

                {/* Konten Halaman Utama */}
                <main className="flex-1 pb-24 md:pb-8">{children}</main>
            </div>

            {/* BOTTOM NAVIGATION BAR:
                - Muncul KHUSUS PADA UKURAN MOBILE (md:hidden)
                - Tersembunyi pada Tablet & Desktop karena Tablet sudah menggunakan Icon Rail vertikal di sisi kiri
                - Berlaku seragam untuk seluruh role pengguna: Beranda, Kunjungan, Live Count, Simulasi
            */}
            <div className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-neutral-900/95 backdrop-blur-md border-t border-neutral-200 dark:border-neutral-800 md:hidden px-2 safe-area-bottom shadow-lg">
                <div className="flex items-center justify-around h-16 max-w-lg mx-auto">
                    {/* 1. Beranda */}
                    <Link
                        href={route('dashboard')}
                        className={`min-h-[44px] flex flex-col items-center justify-center flex-1 py-1 transition active:scale-95 ${
                            route().current('dashboard')
                                ? 'text-orange-600 dark:text-orange-400 font-bold'
                                : 'text-neutral-500 dark:text-neutral-400 font-medium hover:text-neutral-800 dark:hover:text-neutral-200'
                        }`}
                    >
                        <LayoutDashboard className="w-5 h-5 mb-1" />
                        <span className="text-[10px] tracking-tight leading-none">Beranda</span>
                    </Link>

                    {/* 2. Kunjungan */}
                    <Link
                        href={route('kunjungan.index')}
                        className={`min-h-[44px] flex flex-col items-center justify-center flex-1 py-1 transition active:scale-95 ${
                            route().current('kunjungan.*')
                                ? 'text-orange-600 dark:text-orange-400 font-bold'
                                : 'text-neutral-500 dark:text-neutral-400 font-medium hover:text-neutral-800 dark:hover:text-neutral-200'
                        }`}
                    >
                        <Users className="w-5 h-5 mb-1" />
                        <span className="text-[10px] tracking-tight leading-none">Kunjungan</span>
                    </Link>

                    {/* 3. Live Count */}
                    <Link
                        href={route('qc.live')}
                        className={`min-h-[44px] flex flex-col items-center justify-center flex-1 py-1 transition active:scale-95 ${
                            route().current('qc.live')
                                ? 'text-orange-600 dark:text-orange-400 font-bold'
                                : 'text-neutral-500 dark:text-neutral-400 font-medium hover:text-neutral-800 dark:hover:text-neutral-200'
                        }`}
                    >
                        <Activity className="w-5 h-5 mb-1" />
                        <span className="text-[10px] tracking-tight leading-none">Live Count</span>
                    </Link>

                    {/* 4. Simulasi */}
                    <Link
                        href={route('simulasi.index')}
                        className={`min-h-[44px] flex flex-col items-center justify-center flex-1 py-1 transition active:scale-95 ${
                            route().current('simulasi.*')
                                ? 'text-orange-600 dark:text-orange-400 font-bold'
                                : 'text-neutral-500 dark:text-neutral-400 font-medium hover:text-neutral-800 dark:hover:text-neutral-200'
                        }`}
                    >
                        <Calculator className="w-5 h-5 mb-1" />
                        <span className="text-[10px] tracking-tight leading-none">Simulasi</span>
                    </Link>
                </div>
            </div>
        </div>
    );
}
