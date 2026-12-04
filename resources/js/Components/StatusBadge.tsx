import React from 'react';
import { ROLE_LABELS, DUKUNGAN_LABELS, VERIFIKASI_LABELS } from '@/constants/roles';

interface StatusBadgeProps {
    type: 'dukungan' | 'verifikasi' | 'role';
    value: string;
    size?: 'sm' | 'md';
}

export default function StatusBadge({ type, value, size = 'sm' }: StatusBadgeProps) {
    const sizeClasses = size === 'sm' ? 'px-2.5 py-0.5 text-[11px]' : 'px-3 py-1 text-xs';

    if (type === 'dukungan') {
        const item = DUKUNGAN_LABELS[value] || DUKUNGAN_LABELS['belum_terpetakan'];
        return (
            <span
                className={`inline-flex items-center gap-1.5 font-bold rounded-full border ${item.bg} ${item.color} ${sizeClasses}`}
            >
                <span className="w-1.5 h-1.5 rounded-full bg-current opacity-80" />
                {item.label}
            </span>
        );
    }

    if (type === 'verifikasi') {
        const item = VERIFIKASI_LABELS[value] || VERIFIKASI_LABELS['draft'];
        return (
            <span
                className={`inline-flex items-center gap-1.5 font-bold rounded-full border ${item.bg} ${item.color} ${sizeClasses}`}
            >
                <span className="w-1.5 h-1.5 rounded-full bg-current opacity-80" />
                {item.label}
            </span>
        );
    }

    if (type === 'role') {
        const label = ROLE_LABELS[value] || value;
        return (
            <span
                className={`inline-flex items-center font-bold uppercase tracking-wider rounded-full bg-orange-100 text-orange-800 dark:bg-orange-950/40 dark:text-orange-300 ${sizeClasses}`}
            >
                {label}
            </span>
        );
    }

    return null;
}
