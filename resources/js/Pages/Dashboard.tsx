import React from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, Link, usePage } from '@inertiajs/react';
import {
    Users,
    Vote,
    Award,
    MapPin,
    CheckCircle2,
    Sparkles,
    AlertCircle,
    TrendingUp,
    BarChart3,
    PieChart as PieChartIcon
} from 'lucide-react';
import {
    ResponsiveContainer,
    BarChart,
    Bar,
    XAxis,
    YAxis,
    Tooltip,
    PieChart,
    Pie,
    Cell,
    Legend
} from 'recharts';

interface StatCard {
    label: string;
    value: string;
    subvalue: string;
    progress: number;
    color: 'orange' | 'blue' | 'emerald' | 'purple' | 'amber';
    icon: string;
}

interface ChartData {
    type: 'admin_dpk' | 'admin_dpc' | 'operator_dpra' | 'saksi' | 'relawan';
    dapil_bars?: Array<{ dapil: string; short_name: string; alokasi: number; suara_pks: number; kursi_pks: number }>;
    c1_donut?: Array<{ name: string; value: number; color: string }>;
    desa_bars?: Array<{ desa: string; total_tps: number; tps_terisi: number; pct: number }>;
    partai_bars?: Array<{ partai: string; suara: number; is_pks: boolean; color: string }>;
    status_tps_donut?: Array<{ name: string; value: number; color: string }>;
    has_c1?: boolean;
    partisipasi_donut?: Array<{ name: string; value: number; color: string }>;
    dukungan_donut?: Array<{ name: string; value: number; color: string }>;
}

interface Props {
    territoryLabel: string;
    greeting: string;
    reminder: string;
    stats: StatCard[];
    charts: ChartData;
}

export default function Dashboard({
    territoryLabel,
    greeting,
    reminder,
    stats = [],
    charts,
}: Props) {
    const user = usePage().props.auth.user as any;

    const renderIcon = (iconName: string) => {
        const props = { className: 'w-6 h-6' };
        switch (iconName) {
            case 'Users':
                return <Users {...props} />;
            case 'Vote':
                return <Vote {...props} />;
            case 'Award':
                return <Award {...props} />;
            case 'MapPin':
                return <MapPin {...props} />;
            case 'CheckCircle2':
                return <CheckCircle2 {...props} />;
            default:
                return <TrendingUp {...props} />;
        }
    };

    const getColorClasses = (color: string) => {
        switch (color) {
            case 'orange':
                return {
                    bgIcon: 'bg-orange-100 dark:bg-orange-950/50 text-orange-600 dark:text-orange-400',
                    bar: 'bg-orange-500',
                    badge: 'bg-orange-50 text-orange-700 dark:bg-orange-950/30 dark:text-orange-300',
                };
            case 'blue':
                return {
                    bgIcon: 'bg-blue-100 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400',
                    bar: 'bg-blue-500',
                    badge: 'bg-blue-50 text-blue-700 dark:bg-blue-950/30 dark:text-blue-300',
                };
            case 'emerald':
                return {
                    bgIcon: 'bg-emerald-100 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400',
                    bar: 'bg-emerald-500',
                    badge: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-300',
                };
            case 'purple':
                return {
                    bgIcon: 'bg-purple-100 dark:bg-purple-950/50 text-purple-600 dark:text-purple-400',
                    bar: 'bg-purple-500',
                    badge: 'bg-purple-50 text-purple-700 dark:bg-purple-950/30 dark:text-purple-300',
                };
            case 'amber':
                return {
                    bgIcon: 'bg-amber-100 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400',
                    bar: 'bg-amber-500',
                    badge: 'bg-amber-50 text-amber-700 dark:bg-amber-950/30 dark:text-amber-300',
                };
            default:
                return {
                    bgIcon: 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400',
                    bar: 'bg-neutral-500',
                    badge: 'bg-neutral-50 text-neutral-700 dark:bg-neutral-900 dark:text-neutral-300',
                };
        }
    };

    return (
        <AuthenticatedLayout
            header={
                <h2 className="text-xl font-black leading-tight text-neutral-900 dark:text-white">
                    Pusat Komando SIM PKS
                </h2>
            }
        >
            <Head title="Pusat Komando - SIM PKS" />

            <div className="py-6 px-4 max-w-7xl mx-auto space-y-6">
                {/* 1. HERO BANNER: SAMBUTAN & REMINDER */}
                <div className="bg-gradient-to-r from-orange-600 via-amber-600 to-orange-700 rounded-3xl p-6 sm:p-8 text-white shadow-xl relative overflow-hidden">
                    <div className="relative z-10 max-w-3xl space-y-4">
                        {/* WELCOME NAMA PENGGUNA */}
                        <div>
                            <h3 className="text-2xl sm:text-3xl font-black tracking-tight text-white drop-shadow-xs">
                                Selamat Datang, {user.name}
                            </h3>
                            <p className="text-sm sm:text-base text-orange-100 font-medium leading-relaxed mt-1">
                                {greeting}
                            </p>
                        </div>

                        {/* KOTAK PENGINGAT OPERASIONAL (REMINDER) */}
                        <div className="bg-white/15 dark:bg-black/30 backdrop-blur-md rounded-2xl p-4 border border-white/25 shadow-inner">
                            <div className="flex items-start gap-3">
                                <div className="p-2 rounded-xl bg-amber-400 text-amber-950 shrink-0 shadow-xs">
                                    <Sparkles className="w-4 h-4 fill-current" />
                                </div>
                                <div className="space-y-0.5 text-xs sm:text-sm">
                                    <div className="font-extrabold uppercase tracking-wider text-amber-200 text-[11px]">
                                        Pengingat Operasional Hari-H & Lapangan
                                    </div>
                                    <p className="text-orange-50 font-normal leading-relaxed">
                                        {reminder}
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="absolute right-0 bottom-0 transform translate-x-12 translate-y-12 opacity-10 pointer-events-none">
                        <Vote className="w-80 h-80 text-white" />
                    </div>
                </div>

                {/* 2. 4 KARTU STATISTIK (KPI CARDS) REVISI */}
                <div>
                    <div className="flex items-center justify-between mb-3 px-1">
                        <h4 className="font-extrabold text-sm text-neutral-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
                            <TrendingUp className="w-4 h-4 text-orange-600" />
                            Indikator Kinerja & Metrik Kunci
                        </h4>
                        <span className="text-xs text-neutral-400">Pembaruan Real-time</span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
                        {stats.map((stat, idx) => {
                            const colors = getColorClasses(stat.color);

                            return (
                                <div
                                    key={idx}
                                    className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-3xl p-5 shadow-xs hover:shadow-md transition space-y-3"
                                >
                                    <div className="flex items-center justify-between">
                                        <span className="text-xs font-semibold text-neutral-500 dark:text-neutral-400 line-clamp-1">
                                            {stat.label}
                                        </span>
                                        <div className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${colors.bgIcon}`}>
                                            {renderIcon(stat.icon)}
                                        </div>
                                    </div>

                                    <div>
                                        <div className="text-2xl font-black text-neutral-900 dark:text-white tracking-tight">
                                            {stat.value}
                                        </div>
                                        <p className="text-xs text-neutral-500 dark:text-neutral-400 font-medium mt-0.5 line-clamp-1">
                                            {stat.subvalue}
                                        </p>
                                    </div>

                                    {/* PROGRESS BAR */}
                                    <div className="space-y-1 pt-1">
                                        <div className="w-full bg-neutral-100 dark:bg-neutral-800 rounded-full h-2 overflow-hidden">
                                            <div
                                                className={`h-2 rounded-full transition-all duration-500 ${colors.bar}`}
                                                style={{ width: `${Math.min(100, Math.max(0, stat.progress))}%` }}
                                            />
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* 3. VISUAL CHARTS INTERAKTIF */}
                <div className="space-y-4">
                    <div className="flex items-center justify-between mb-1 px-1">
                        <h4 className="font-extrabold text-sm text-neutral-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
                            <BarChart3 className="w-4 h-4 text-orange-600" />
                            Visualisasi Data & Agregasi Lapangan
                        </h4>
                    </div>

                    {/* ROLE: ADMIN KABUPATEN / KOTA */}
                    {charts?.type === 'admin_dpk' && (
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                            {/* Bar Chart Sainte-Lague Dapil */}
                            <div className="lg:col-span-8 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-3xl p-6 shadow-xs space-y-4">
                                <div className="flex items-center justify-between border-b border-neutral-100 dark:border-neutral-800 pb-3">
                                    <div>
                                        <h5 className="font-bold text-base text-neutral-900 dark:text-white flex items-center gap-2">
                                            <BarChart3 className="w-4 h-4 text-orange-600" />
                                            Perolehan Suara PKS & Estimasi Kursi per Dapil
                                        </h5>
                                        <p className="text-xs text-neutral-500">
                                            Simulasi Sainte-Laguë berdasarkan perolehan suara sah di 5 Dapil Bondowoso
                                        </p>
                                    </div>
                                </div>

                                <div className="h-72 w-full">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <BarChart data={charts.dapil_bars || []} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                                            <XAxis dataKey="short_name" tick={{ fontSize: 12 }} stroke="#888888" />
                                            <YAxis tick={{ fontSize: 12 }} stroke="#888888" />
                                            <Tooltip
                                                contentStyle={{
                                                    backgroundColor: '#1F2937',
                                                    borderColor: '#374151',
                                                    borderRadius: '12px',
                                                    color: '#FFFFFF',
                                                    fontSize: '12px'
                                                }}
                                                formatter={(value: any, name: any) => {
                                                    if (name === 'suara_pks') return [`${value} Suara`, 'Suara PKS'];
                                                    if (name === 'kursi_pks') return [`${value} Kursi`, 'Estimasi Kursi'];
                                                    return [value, name];
                                                }}
                                            />
                                            <Bar dataKey="suara_pks" fill="#EA580C" name="suara_pks" radius={[6, 6, 0, 0]} />
                                        </BarChart>
                                    </ResponsiveContainer>
                                </div>
                            </div>

                            {/* Donut Chart Rekap C1 */}
                            <div className="lg:col-span-4 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-3xl p-6 shadow-xs space-y-4">
                                <div className="border-b border-neutral-100 dark:border-neutral-800 pb-3">
                                    <h5 className="font-bold text-base text-neutral-900 dark:text-white flex items-center gap-2">
                                        <PieChartIcon className="w-4 h-4 text-emerald-600" />
                                        Status C1 Plano Masuk
                                    </h5>
                                    <p className="text-xs text-neutral-500">
                                        Progres penghitungan dari seluruh TPS se-Kabupaten
                                    </p>
                                </div>

                                <div className="h-56 w-full flex items-center justify-center">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <PieChart>
                                            <Pie
                                                data={charts.c1_donut || []}
                                                cx="50%"
                                                cy="50%"
                                                innerRadius={45}
                                                outerRadius={75}
                                                paddingAngle={4}
                                                dataKey="value"
                                            >
                                                {(charts.c1_donut || []).map((entry, index) => (
                                                    <Cell key={`cell-${index}`} fill={entry.color} />
                                                ))}
                                            </Pie>
                                            <Tooltip
                                                contentStyle={{
                                                    backgroundColor: '#1F2937',
                                                    borderColor: '#374151',
                                                    borderRadius: '12px',
                                                    color: '#FFFFFF',
                                                    fontSize: '12px'
                                                }}
                                            />
                                        </PieChart>
                                    </ResponsiveContainer>
                                </div>

                                <div className="space-y-2 pt-2">
                                    {(charts.c1_donut || []).map((item, idx) => (
                                        <div key={idx} className="flex items-center justify-between text-xs">
                                            <div className="flex items-center gap-2">
                                                <div className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                                                <span className="text-neutral-600 dark:text-neutral-400 font-medium">{item.name}</span>
                                            </div>
                                            <span className="font-bold text-neutral-900 dark:text-white">{item.value} TPS</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    )}

                    {/* ROLE: ADMIN DPC (KECAMATAN) */}
                    {charts?.type === 'admin_dpc' && (
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                            {/* Bar Chart Keterisian per Desa */}
                            <div className="lg:col-span-8 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-3xl p-6 shadow-xs space-y-4">
                                <div className="border-b border-neutral-100 dark:border-neutral-800 pb-3">
                                    <h5 className="font-bold text-base text-neutral-900 dark:text-white flex items-center gap-2">
                                        <BarChart3 className="w-4 h-4 text-orange-600" />
                                        Keterisian Saksi TPS per Desa di Wilayah Kecamatan
                                    </h5>
                                    <p className="text-xs text-neutral-500">
                                        Perbandingan jumlah TPS terisi saksi terhadap total TPS tiap desa
                                    </p>
                                </div>

                                <div className="h-72 w-full">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <BarChart data={charts.desa_bars || []} margin={{ top: 10, right: 10, left: -20, bottom: 20 }}>
                                            <XAxis dataKey="desa" tick={{ fontSize: 11 }} angle={-25} textAnchor="end" stroke="#888888" interval={0} />
                                            <YAxis tick={{ fontSize: 12 }} stroke="#888888" />
                                            <Tooltip
                                                contentStyle={{
                                                    backgroundColor: '#1F2937',
                                                    borderColor: '#374151',
                                                    borderRadius: '12px',
                                                    color: '#FFFFFF',
                                                    fontSize: '12px'
                                                }}
                                                formatter={(val: any, name: any) => {
                                                    if (name === 'tps_terisi') return [`${val} TPS Terisi`, 'Saksi Terisi'];
                                                    if (name === 'total_tps') return [`${val} TPS Total`, 'Total TPS'];
                                                    return [val, name];
                                                }}
                                            />
                                            <Bar dataKey="total_tps" fill="#CBD5E1" name="total_tps" radius={[4, 4, 0, 0]} />
                                            <Bar dataKey="tps_terisi" fill="#EA580C" name="tps_terisi" radius={[4, 4, 0, 0]} />
                                        </BarChart>
                                    </ResponsiveContainer>
                                </div>
                            </div>

                            {/* Donut C1 Kecamatan */}
                            <div className="lg:col-span-4 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-3xl p-6 shadow-xs space-y-4">
                                <div className="border-b border-neutral-100 dark:border-neutral-800 pb-3">
                                    <h5 className="font-bold text-base text-neutral-900 dark:text-white flex items-center gap-2">
                                        <PieChartIcon className="w-4 h-4 text-emerald-600" />
                                        Status C1 Kecamatan
                                    </h5>
                                    <p className="text-xs text-neutral-500">
                                        Progres verifikasi berkas saksi di tingkat kecamatan
                                    </p>
                                </div>

                                <div className="h-56 w-full flex items-center justify-center">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <PieChart>
                                            <Pie
                                                data={charts.c1_donut || []}
                                                cx="50%"
                                                cy="50%"
                                                innerRadius={45}
                                                outerRadius={75}
                                                paddingAngle={4}
                                                dataKey="value"
                                            >
                                                {(charts.c1_donut || []).map((entry, index) => (
                                                    <Cell key={`cell-${index}`} fill={entry.color} />
                                                ))}
                                            </Pie>
                                            <Tooltip
                                                contentStyle={{
                                                    backgroundColor: '#1F2937',
                                                    borderColor: '#374151',
                                                    borderRadius: '12px',
                                                    color: '#FFFFFF',
                                                    fontSize: '12px'
                                                }}
                                            />
                                        </PieChart>
                                    </ResponsiveContainer>
                                </div>

                                <div className="space-y-2 pt-2">
                                    {(charts.c1_donut || []).map((item, idx) => (
                                        <div key={idx} className="flex items-center justify-between text-xs">
                                            <div className="flex items-center gap-2">
                                                <div className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                                                <span className="text-neutral-600 dark:text-neutral-400 font-medium">{item.name}</span>
                                            </div>
                                            <span className="font-bold text-neutral-900 dark:text-white">{item.value} TPS</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    )}

                    {/* ROLE: OPERATOR DPRA (DESA) */}
                    {charts?.type === 'operator_dpra' && (
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                            {/* Bar Chart Suara Partai di Desa */}
                            <div className="lg:col-span-8 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-3xl p-6 shadow-xs space-y-4">
                                <div className="border-b border-neutral-100 dark:border-neutral-800 pb-3">
                                    <h5 className="font-bold text-base text-neutral-900 dark:text-white flex items-center gap-2">
                                        <BarChart3 className="w-4 h-4 text-orange-600" />
                                        Perolehan Suara Partai Politik di Desa
                                    </h5>
                                    <p className="text-xs text-neutral-500">
                                        Total suara sah berdasarkan berkas C1 Plano yang telah masuk dari TPS desa
                                    </p>
                                </div>

                                <div className="h-72 w-full">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <BarChart data={charts.partai_bars || []} margin={{ top: 10, right: 10, left: -20, bottom: 20 }}>
                                            <XAxis dataKey="partai" tick={{ fontSize: 11 }} angle={-25} textAnchor="end" stroke="#888888" interval={0} />
                                            <YAxis tick={{ fontSize: 12 }} stroke="#888888" />
                                            <Tooltip
                                                contentStyle={{
                                                    backgroundColor: '#1F2937',
                                                    borderColor: '#374151',
                                                    borderRadius: '12px',
                                                    color: '#FFFFFF',
                                                    fontSize: '12px'
                                                }}
                                                formatter={(val: any) => [`${val} Suara`, 'Perolehan']}
                                            />
                                            <Bar dataKey="suara" name="suara" radius={[4, 4, 0, 0]}>
                                                {(charts.partai_bars || []).map((entry, index) => (
                                                    <Cell key={`cell-${index}`} fill={entry.color} />
                                                ))}
                                            </Bar>
                                        </BarChart>
                                    </ResponsiveContainer>
                                </div>
                            </div>

                            {/* Donut Status TPS Desa */}
                            <div className="lg:col-span-4 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-3xl p-6 shadow-xs space-y-4">
                                <div className="border-b border-neutral-100 dark:border-neutral-800 pb-3">
                                    <h5 className="font-bold text-base text-neutral-900 dark:text-white flex items-center gap-2">
                                        <PieChartIcon className="w-4 h-4 text-emerald-600" />
                                        Pelaporan TPS Desa
                                    </h5>
                                    <p className="text-xs text-neutral-500">
                                        Status pengiriman hasil suara TPS
                                    </p>
                                </div>

                                <div className="h-56 w-full flex items-center justify-center">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <PieChart>
                                            <Pie
                                                data={charts.status_tps_donut || []}
                                                cx="50%"
                                                cy="50%"
                                                innerRadius={45}
                                                outerRadius={75}
                                                paddingAngle={4}
                                                dataKey="value"
                                            >
                                                {(charts.status_tps_donut || []).map((entry, index) => (
                                                    <Cell key={`cell-${index}`} fill={entry.color} />
                                                ))}
                                            </Pie>
                                            <Tooltip
                                                contentStyle={{
                                                    backgroundColor: '#1F2937',
                                                    borderColor: '#374151',
                                                    borderRadius: '12px',
                                                    color: '#FFFFFF',
                                                    fontSize: '12px'
                                                }}
                                            />
                                        </PieChart>
                                    </ResponsiveContainer>
                                </div>

                                <div className="space-y-2 pt-2">
                                    {(charts.status_tps_donut || []).map((item, idx) => (
                                        <div key={idx} className="flex items-center justify-between text-xs">
                                            <div className="flex items-center gap-2">
                                                <div className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                                                <span className="text-neutral-600 dark:text-neutral-400 font-medium">{item.name}</span>
                                            </div>
                                            <span className="font-bold text-neutral-900 dark:text-white">{item.value} TPS</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    )}

                    {/* ROLE: SAKSI TPS */}
                    {charts?.type === 'saksi' && (
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                            {/* Bar Chart Suara TPS */}
                            <div className="lg:col-span-8 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-3xl p-6 shadow-xs space-y-4">
                                <div className="border-b border-neutral-100 dark:border-neutral-800 pb-3">
                                    <h5 className="font-bold text-base text-neutral-900 dark:text-white flex items-center gap-2">
                                        <BarChart3 className="w-4 h-4 text-orange-600" />
                                        Hasil Suara di TPS Penugasan
                                    </h5>
                                    <p className="text-xs text-neutral-500">
                                        {charts.has_c1
                                            ? 'Rekapitulasi perolehan suara sah berdasarkan formulir C1 Plano Anda'
                                            : 'Formulir C1 belum diinput. Grafik akan otomatis tampil setelah Anda mengunggah C1.'}
                                    </p>
                                </div>

                                {charts.has_c1 && charts.partai_bars && charts.partai_bars.length > 0 ? (
                                    <div className="h-72 w-full">
                                        <ResponsiveContainer width="100%" height="100%">
                                            <BarChart data={charts.partai_bars} margin={{ top: 10, right: 10, left: -20, bottom: 20 }}>
                                                <XAxis dataKey="partai" tick={{ fontSize: 11 }} angle={-25} textAnchor="end" stroke="#888888" interval={0} />
                                                <YAxis tick={{ fontSize: 12 }} stroke="#888888" />
                                                <Tooltip
                                                    contentStyle={{
                                                        backgroundColor: '#1F2937',
                                                        borderColor: '#374151',
                                                        borderRadius: '12px',
                                                        color: '#FFFFFF',
                                                        fontSize: '12px'
                                                    }}
                                                    formatter={(val: any) => [`${val} Suara`, 'Perolehan']}
                                                />
                                                <Bar dataKey="suara" name="suara" radius={[4, 4, 0, 0]}>
                                                    {charts.partai_bars.map((entry, index) => (
                                                        <Cell key={`cell-${index}`} fill={entry.color} />
                                                    ))}
                                                </Bar>
                                            </BarChart>
                                        </ResponsiveContainer>
                                    </div>
                                ) : (
                                    <div className="h-64 flex flex-col items-center justify-center text-center p-6 bg-neutral-50 dark:bg-neutral-800/40 rounded-2xl border border-dashed border-neutral-300 dark:border-neutral-700 space-y-3">
                                        <Vote className="w-10 h-10 text-neutral-400" />
                                        <div>
                                            <div className="font-bold text-sm text-neutral-800 dark:text-neutral-200">
                                                Belum Ada Data C1 Plano
                                            </div>
                                            <p className="text-xs text-neutral-500 max-w-sm mt-1">
                                                Setelah proses penghitungan suara di TPS selesai, klik tombol di bawah untuk mencatat dan mengunggah foto bukti formulir C1 Plano.
                                            </p>
                                        </div>
                                        <Link
                                            href={route('qc.input')}
                                            className="px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white font-bold rounded-xl text-xs flex items-center gap-2 shadow-sm transition"
                                        >
                                            <Vote className="w-4 h-4" />
                                            Buka Formulir Input C1
                                        </Link>
                                    </div>
                                )}
                            </div>

                            {/* Donut Partisipasi Pemilih TPS */}
                            <div className="lg:col-span-4 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-3xl p-6 shadow-xs space-y-4">
                                <div className="border-b border-neutral-100 dark:border-neutral-800 pb-3">
                                    <h5 className="font-bold text-base text-neutral-900 dark:text-white flex items-center gap-2">
                                        <PieChartIcon className="w-4 h-4 text-blue-600" />
                                        Tingkat Partisipasi TPS
                                    </h5>
                                    <p className="text-xs text-neutral-500">
                                        Pemilih hadir vs tidak hadir terhadap DPT
                                    </p>
                                </div>

                                <div className="h-56 w-full flex items-center justify-center">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <PieChart>
                                            <Pie
                                                data={charts.partisipasi_donut || []}
                                                cx="50%"
                                                cy="50%"
                                                innerRadius={45}
                                                outerRadius={75}
                                                paddingAngle={4}
                                                dataKey="value"
                                            >
                                                {(charts.partisipasi_donut || []).map((entry, index) => (
                                                    <Cell key={`cell-${index}`} fill={entry.color} />
                                                ))}
                                            </Pie>
                                            <Tooltip
                                                contentStyle={{
                                                    backgroundColor: '#1F2937',
                                                    borderColor: '#374151',
                                                    borderRadius: '12px',
                                                    color: '#FFFFFF',
                                                    fontSize: '12px'
                                                }}
                                            />
                                        </PieChart>
                                    </ResponsiveContainer>
                                </div>

                                <div className="space-y-2 pt-2">
                                    {(charts.partisipasi_donut || []).map((item, idx) => (
                                        <div key={idx} className="flex items-center justify-between text-xs">
                                            <div className="flex items-center gap-2">
                                                <div className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                                                <span className="text-neutral-600 dark:text-neutral-400 font-medium">{item.name}</span>
                                            </div>
                                            <span className="font-bold text-neutral-900 dark:text-white">{item.value} Pemilih</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    )}

                    {/* ROLE: RELAWAN LAPANGAN */}
                    {charts?.type === 'relawan' && (
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                            {/* Donut Chart Respon Dukungan */}
                            <div className="lg:col-span-6 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-3xl p-6 shadow-xs space-y-4">
                                <div className="border-b border-neutral-100 dark:border-neutral-800 pb-3">
                                    <h5 className="font-bold text-base text-neutral-900 dark:text-white flex items-center gap-2">
                                        <PieChartIcon className="w-4 h-4 text-emerald-600" />
                                        Peta Respon Dukungan Pemilih
                                    </h5>
                                    <p className="text-xs text-neutral-500">
                                        Klasifikasi respon warga berdasarkan hasil silaturahmi door-to-door
                                    </p>
                                </div>

                                <div className="h-60 w-full flex items-center justify-center">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <PieChart>
                                            <Pie
                                                data={charts.dukungan_donut || []}
                                                cx="50%"
                                                cy="50%"
                                                innerRadius={50}
                                                outerRadius={80}
                                                paddingAngle={4}
                                                dataKey="value"
                                            >
                                                {(charts.dukungan_donut || []).map((entry, index) => (
                                                    <Cell key={`cell-${index}`} fill={entry.color} />
                                                ))}
                                            </Pie>
                                            <Tooltip
                                                contentStyle={{
                                                    backgroundColor: '#1F2937',
                                                    borderColor: '#374151',
                                                    borderRadius: '12px',
                                                    color: '#FFFFFF',
                                                    fontSize: '12px'
                                                }}
                                            />
                                        </PieChart>
                                    </ResponsiveContainer>
                                </div>

                                <div className="grid grid-cols-2 gap-2 pt-2">
                                    {(charts.dukungan_donut || []).map((item, idx) => (
                                        <div key={idx} className="flex items-center justify-between text-xs p-2 rounded-xl bg-neutral-50 dark:bg-neutral-800/50">
                                            <div className="flex items-center gap-2">
                                                <div className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                                                <span className="text-neutral-600 dark:text-neutral-400 font-medium">{item.name}</span>
                                            </div>
                                            <span className="font-bold text-neutral-900 dark:text-white">{item.value}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* Panduan & Pedoman Relawan */}
                            <div className="lg:col-span-6 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-3xl p-6 shadow-xs flex flex-col justify-between space-y-4">
                                <div className="space-y-3">
                                    <div className="border-b border-neutral-100 dark:border-neutral-800 pb-3">
                                        <h5 className="font-bold text-base text-neutral-900 dark:text-white flex items-center gap-2">
                                            <Sparkles className="w-4 h-4 text-orange-600" />
                                            Pedoman Kunjungan Door-to-Door
                                        </h5>
                                        <p className="text-xs text-neutral-500">
                                            SOP silaturahmi warga untuk pemenangan yang santun dan bermartabat
                                        </p>
                                    </div>

                                    <div className="space-y-2.5 text-xs text-neutral-600 dark:text-neutral-400">
                                        <div className="flex items-start gap-2.5 p-3 rounded-2xl bg-orange-50/60 dark:bg-orange-950/20 border border-orange-200 dark:border-orange-900/50">
                                            <div className="font-bold text-orange-600 dark:text-orange-400">01</div>
                                            <div>
                                                <span className="font-bold text-neutral-900 dark:text-white">Kepatuhan UU PDP: </span>
                                                Gunakan NIK & KK Sementara jika warga enggan menyebutkan nomor identitas asli.
                                            </div>
                                        </div>

                                        <div className="flex items-start gap-2.5 p-3 rounded-2xl bg-blue-50/60 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-900/50">
                                            <div className="font-bold text-blue-600 dark:text-blue-400">02</div>
                                            <div>
                                                <span className="font-bold text-neutral-900 dark:text-white">Catat Aspirasi Warga: </span>
                                                Dengarkan kebutuhan lingkungan dan catat dalam kolom aspirasi untuk ditindaklanjuti.
                                            </div>
                                        </div>

                                        <div className="flex items-start gap-2.5 p-3 rounded-2xl bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900/50">
                                            <div className="font-bold text-emerald-600 dark:text-emerald-400">03</div>
                                            <div>
                                                <span className="font-bold text-neutral-900 dark:text-white">Fokus Pendekatan Personal: </span>
                                                Prioritaskan warga yang ragu-ragu untuk diajak berdialog dan dikenalkan program PKS.
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <div className="pt-2">
                                    <Link
                                        href={route('kunjungan.index')}
                                        className="w-full py-3 bg-orange-600 hover:bg-orange-700 text-white font-bold rounded-2xl text-xs flex items-center justify-center gap-2 shadow-sm transition"
                                    >
                                        <MapPin className="w-4 h-4" />
                                        Mulai Catat Kunjungan Baru
                                    </Link>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
