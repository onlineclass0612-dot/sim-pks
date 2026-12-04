import React, { ReactNode } from 'react';

export interface SegmentedTabItem<T extends string> {
    value: T;
    label: string;
    icon?: ReactNode;
    activeTone?: 'orange' | 'neutral' | 'card';
}

interface SegmentedTabsProps<T extends string> {
    value: T;
    onChange: (value: T) => void;
    items: SegmentedTabItem<T>[];
    fullWidth?: boolean;
    size?: 'sm' | 'md';
    className?: string;
}

const ACTIVE_TONE_CLASSES: Record<'orange' | 'neutral' | 'card', string> = {
    orange: 'bg-orange-600 text-white shadow-xs',
    neutral: 'bg-white dark:bg-neutral-700 text-neutral-900 dark:text-white shadow-xs',
    card: 'bg-white dark:bg-neutral-900 text-orange-600 dark:text-orange-400 shadow-xs',
};

export default function SegmentedTabs<T extends string>({
    value,
    onChange,
    items,
    fullWidth = false,
    size = 'sm',
    className = '',
}: SegmentedTabsProps<T>) {
    const sizeClasses =
        size === 'md'
            ? 'min-h-[38px] px-3 py-1.5 text-xs rounded-lg gap-1.5'
            : 'px-3 py-1.5 text-xs rounded-lg gap-1.5';

    return (
        <div
            className={`${
                fullWidth ? 'grid' : 'inline-flex items-center'
            } p-1 bg-neutral-100 dark:bg-neutral-800 rounded-xl gap-1 ${className}`}
            style={fullWidth ? { gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` } : undefined}
        >
            {items.map((item) => {
                const isActive = item.value === value;
                const tone = item.activeTone || 'orange';

                return (
                    <button
                        key={item.value}
                        type="button"
                        onClick={() => onChange(item.value)}
                        className={`flex items-center justify-center font-semibold transition cursor-pointer ${sizeClasses} ${
                            isActive
                                ? ACTIVE_TONE_CLASSES[tone]
                                : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-200/60 dark:hover:bg-neutral-700/60'
                        }`}
                    >
                        {item.icon}
                        <span>{item.label}</span>
                    </button>
                );
            })}
        </div>
    );
}
