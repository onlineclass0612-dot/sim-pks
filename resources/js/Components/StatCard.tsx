import React, { ElementType } from 'react';

interface StatCardProps {
    title: string;
    value: number | string;
    icon?: ElementType;
    subtitle?: string;
    color?: 'orange' | 'blue' | 'emerald' | 'purple' | 'amber' | 'rose' | 'neutral';
}

const COLOR_MAP = {
    orange: {
        bg: 'bg-orange-100 dark:bg-orange-950/40',
        text: 'text-orange-600 dark:text-orange-400',
        border: 'hover:border-orange-500',
    },
    blue: {
        bg: 'bg-blue-100 dark:bg-blue-950/40',
        text: 'text-blue-600 dark:text-blue-400',
        border: 'hover:border-blue-500',
    },
    emerald: {
        bg: 'bg-emerald-100 dark:bg-emerald-950/40',
        text: 'text-emerald-600 dark:text-emerald-400',
        border: 'hover:border-emerald-500',
    },
    purple: {
        bg: 'bg-purple-100 dark:bg-purple-950/40',
        text: 'text-purple-600 dark:text-purple-400',
        border: 'hover:border-purple-500',
    },
    amber: {
        bg: 'bg-amber-100 dark:bg-amber-950/40',
        text: 'text-amber-600 dark:text-amber-400',
        border: 'hover:border-amber-500',
    },
    rose: {
        bg: 'bg-rose-100 dark:bg-rose-950/40',
        text: 'text-rose-600 dark:text-rose-400',
        border: 'hover:border-rose-500',
    },
    neutral: {
        bg: 'bg-neutral-100 dark:bg-neutral-800',
        text: 'text-neutral-600 dark:text-neutral-400',
        border: 'hover:border-neutral-500',
    },
};

export default function StatCard({
    title,
    value,
    icon: Icon,
    subtitle,
    color = 'orange',
}: StatCardProps) {
    const config = COLOR_MAP[color] || COLOR_MAP.orange;

    return (
        <div
            className={`bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-3xl p-5 shadow-sm transition ${config.border} flex flex-col justify-between`}
        >
            <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-semibold text-neutral-500 uppercase tracking-wider">
                    {title}
                </span>
                {Icon && (
                    <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center ${config.bg} ${config.text}`}
                    >
                        <Icon className="w-4 h-4" />
                    </div>
                )}
            </div>

            <div className="mt-3">
                <div className="text-2xl font-black text-neutral-900 dark:text-white tracking-tight">
                    {typeof value === 'number' ? value.toLocaleString('id-ID') : value}
                </div>
                {subtitle && (
                    <div className="text-[11px] text-neutral-400 mt-0.5">{subtitle}</div>
                )}
            </div>
        </div>
    );
}
