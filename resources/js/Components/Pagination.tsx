import React from 'react';
import { Link } from '@inertiajs/react';

interface PaginationLink {
    url: string | null;
    label: string;
    active: boolean;
}

interface PaginationProps {
    links: PaginationLink[];
    className?: string;
}

export default function Pagination({ links, className = '' }: PaginationProps) {
    if (!links || links.length <= 3) {
        return null;
    }

    const cleanLabel = (label: string) => {
        if (label.includes('&laquo;') || label.toLowerCase().includes('previous')) {
            return '« Sebelumnya';
        }
        if (label.includes('&raquo;') || label.toLowerCase().includes('next')) {
            return 'Berikutnya »';
        }
        return label;
    };

    return (
        <div className={`flex flex-wrap items-center justify-center gap-1.5 ${className}`}>
            {links.map((link, idx) => {
                const label = cleanLabel(link.label);

                if (!link.url) {
                    return (
                        <span
                            key={idx}
                            className="px-3 py-1.5 text-xs text-neutral-400 dark:text-neutral-600 bg-neutral-100 dark:bg-neutral-800/40 rounded-xl cursor-not-allowed select-none"
                            dangerouslySetInnerHTML={{ __html: label }}
                        />
                    );
                }

                return (
                    <Link
                        key={idx}
                        href={link.url}
                        preserveScroll
                        className={`px-3 py-1.5 text-xs font-semibold rounded-xl transition ${
                            link.active
                                ? 'bg-orange-600 text-white shadow-sm'
                                : 'bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 hover:border-orange-500'
                        }`}
                        dangerouslySetInnerHTML={{ __html: label }}
                    />
                );
            })}
        </div>
    );
}
