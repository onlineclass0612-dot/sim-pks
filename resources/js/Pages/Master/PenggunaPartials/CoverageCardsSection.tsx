import React, { useState } from 'react';
import { Activity, ChevronDown, ChevronUp } from 'lucide-react';
import { CoverageStats } from '@/types/user';

interface CoverageCardsSectionProps {
    coverageStats: CoverageStats;
    isAdminKabupaten: boolean;
}

export default function CoverageCardsSection({
    coverageStats,
    isAdminKabupaten,
}: CoverageCardsSectionProps) {
    const [showBreakdown, setShowBreakdown] = useState(false);

    return (
        <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-neutral-100 dark:border-neutral-800 pb-3">
                <div>
                    <div className="flex items-center gap-2.5">
                        <h3 className="font-bold text-sm text-neutral-900 dark:text-white flex items-center gap-2">
                            <Activity className="w-4 h-4 text-orange-600" />
                            Radar Kesiapan SDM & Keterisian Wilayah Pemilu
                        </h3>
                        <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-orange-100 dark:bg-orange-950/60 border border-orange-200 dark:border-orange-800 text-orange-600 dark:text-orange-400 font-bold flex items-center gap-1">
                            Coverage Saksi: {coverageStats.coverage_saksi_pct}%
                        </span>
                    </div>
                    <p className="text-xs text-neutral-500 mt-0.5">
                        Pantau kesiapan saksi TPS, operator verifikator desa, dan relawan di seluruh Kabupaten Bondowoso.
                    </p>
                </div>
                {isAdminKabupaten && coverageStats.kecamatan_coverage && (
                    <button
                        type="button"
                        onClick={() => setShowBreakdown(!showBreakdown)}
                        className="text-xs text-orange-600 hover:text-orange-500 font-semibold flex items-center gap-1 transition cursor-pointer"
                    >
                        <span>{showBreakdown ? 'Tutup Rincian Kecamatan' : 'Lihat Rincian 23 Kecamatan'}</span>
                        {showBreakdown ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </button>
                )}
            </div>

            {/* 4 Kartu KPI Coverage */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                {/* KPI 1: Coverage Saksi TPS */}
                <div className="p-3.5 bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 rounded-xl space-y-2">
                    <div className="flex justify-between items-center text-[11px] text-neutral-500 font-medium">
                        <span>Keterisian Saksi TPS</span>
                        <span className={`font-bold px-1.5 py-0.5 rounded text-[10px] ${
                            coverageStats.coverage_saksi_pct >= 90
                                ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600'
                                : coverageStats.coverage_saksi_pct >= 70
                                ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-600'
                                : 'bg-rose-100 dark:bg-rose-950/60 text-rose-600'
                        }`}>
                            {coverageStats.coverage_saksi_pct}%
                        </span>
                    </div>
                    <div className="flex items-baseline gap-1.5">
                        <span className="text-xl sm:text-2xl font-black text-neutral-900 dark:text-white font-mono">
                            {coverageStats.tps_terisi}
                        </span>
                        <span className="text-xs text-neutral-400">/ {coverageStats.total_tps} TPS</span>
                    </div>
                    <div className="w-full h-1.5 bg-neutral-200 dark:bg-neutral-800 rounded-full overflow-hidden">
                        <div 
                            className={`h-full transition-all duration-500 ${
                                coverageStats.coverage_saksi_pct >= 90 ? 'bg-emerald-500' : coverageStats.coverage_saksi_pct >= 70 ? 'bg-amber-500' : 'bg-rose-500'
                            }`}
                            style={{ width: `${Math.min(coverageStats.coverage_saksi_pct, 100)}%` }}
                        />
                    </div>
                </div>

                {/* KPI 2: Coverage Operator DPRa */}
                <div className="p-3.5 bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 rounded-xl space-y-2">
                    <div className="flex justify-between items-center text-[11px] text-neutral-500 font-medium">
                        <span>Operator DPRa Desa</span>
                        <span className={`font-bold px-1.5 py-0.5 rounded text-[10px] ${
                            coverageStats.coverage_operator_pct >= 90
                                ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600'
                                : coverageStats.coverage_operator_pct >= 70
                                ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-600'
                                : 'bg-rose-100 dark:bg-rose-950/60 text-rose-600'
                        }`}>
                            {coverageStats.coverage_operator_pct}%
                        </span>
                    </div>
                    <div className="flex items-baseline gap-1.5">
                        <span className="text-xl sm:text-2xl font-black text-neutral-900 dark:text-white font-mono">
                            {coverageStats.desa_terisi_operator}
                        </span>
                        <span className="text-xs text-neutral-400">/ {coverageStats.total_desa} Desa</span>
                    </div>
                    <div className="w-full h-1.5 bg-neutral-200 dark:bg-neutral-800 rounded-full overflow-hidden">
                        <div 
                            className={`h-full transition-all duration-500 ${
                                coverageStats.coverage_operator_pct >= 90 ? 'bg-emerald-500' : coverageStats.coverage_operator_pct >= 70 ? 'bg-amber-500' : 'bg-rose-500'
                            }`}
                            style={{ width: `${Math.min(coverageStats.coverage_operator_pct, 100)}%` }}
                        />
                    </div>
                </div>

                {/* KPI 3: Relawan Aktif */}
                <div className="p-3.5 bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 rounded-xl space-y-2">
                    <span className="text-[11px] text-neutral-500 font-medium block">Relawan Lapangan</span>
                    <div className="flex items-baseline gap-1.5">
                        <span className="text-xl sm:text-2xl font-black text-blue-600 dark:text-blue-400 font-mono">
                            {coverageStats.total_relawan}
                        </span>
                        <span className="text-xs text-neutral-400">Kader Aktif</span>
                    </div>
                    <p className="text-[10px] text-neutral-400 truncate">Petugas Door-to-Door & Peta</p>
                </div>

                {/* KPI 4: Saksi Aktif */}
                <div className="p-3.5 bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 rounded-xl space-y-2">
                    <span className="text-[11px] text-neutral-500 font-medium block">Total Saksi Terdaftar</span>
                    <div className="flex items-baseline gap-1.5">
                        <span className="text-xl sm:text-2xl font-black text-orange-600 dark:text-orange-400 font-mono">
                            {coverageStats.total_saksi}
                        </span>
                        <span className="text-xs text-neutral-400">Petugas TPS</span>
                    </div>
                    <p className="text-[10px] text-neutral-400 truncate">Kawal C1 Plano Hari-H</p>
                </div>
            </div>

            {/* Expandable Breakdown per Kecamatan */}
            {showBreakdown && coverageStats.kecamatan_coverage && (
                <div className="pt-2 border-t border-neutral-100 dark:border-neutral-800">
                    <h4 className="text-xs font-bold text-neutral-800 dark:text-neutral-200 mb-2.5">
                        Radar Keterisian Saksi TPS per Kecamatan ({coverageStats.kecamatan_coverage.length} Kecamatan)
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5 max-h-72 overflow-y-auto pr-1">
                        {coverageStats.kecamatan_coverage.map((k) => (
                            <div 
                                key={k.id}
                                className="p-2.5 bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 rounded-xl text-xs space-y-1.5"
                            >
                                <div className="flex justify-between items-center">
                                    <span className="font-bold text-neutral-900 dark:text-white truncate">{k.nama}</span>
                                    <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded ${
                                        k.coverage_pct >= 90 ? 'text-emerald-500 bg-emerald-500/10' : k.coverage_pct >= 70 ? 'text-amber-500 bg-amber-500/10' : 'text-rose-500 bg-rose-500/10'
                                    }`}>
                                        {k.coverage_pct}%
                                    </span>
                                </div>
                                <div className="flex justify-between text-[11px] text-neutral-500">
                                    <span>Saksi: {k.tps_terisi}/{k.total_tps} TPS</span>
                                    <span>{k.total_desa} Desa</span>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}
