import React, { ButtonHTMLAttributes, ReactNode } from 'react';
import { Loader2 } from 'lucide-react';

export type AppButtonVariant = 'primary' | 'secondary' | 'dark' | 'danger' | 'ghost';
export type AppButtonSize = 'xs' | 'sm' | 'md';

interface AppButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
    variant?: AppButtonVariant;
    size?: AppButtonSize;
    icon?: ReactNode;
    loading?: boolean;
    loadingText?: string;
    fullWidth?: boolean;
}

const VARIANT_CLASSES: Record<AppButtonVariant, string> = {
    primary:
        'bg-orange-600 hover:bg-orange-700 text-white border border-transparent shadow-xs',
    secondary:
        'bg-white dark:bg-neutral-800 hover:bg-neutral-100 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-200 border border-neutral-300 dark:border-neutral-700 shadow-xs',
    dark:
        'bg-neutral-900 hover:bg-neutral-800 text-white dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200 border border-transparent shadow-xs',
    danger:
        'bg-red-600 hover:bg-red-700 text-white border border-transparent shadow-xs',
    ghost:
        'bg-transparent hover:bg-orange-50 dark:hover:bg-orange-950/40 text-orange-600 dark:text-orange-400 border border-transparent',
};

const SIZE_CLASSES: Record<AppButtonSize, string> = {
    xs: 'px-2.5 py-1 text-[11px] rounded-lg gap-1',
    sm: 'px-3 py-1.5 text-xs rounded-xl gap-1.5',
    md: 'min-h-[44px] px-4 sm:px-5 py-2.5 text-xs rounded-xl gap-2',
};

export default function AppButton({
    variant = 'primary',
    size = 'md',
    icon,
    loading = false,
    loadingText,
    fullWidth = false,
    disabled,
    className = '',
    type = 'button',
    children,
    ...rest
}: AppButtonProps) {
    const isDisabled = disabled || loading;

    return (
        <button
            type={type}
            disabled={isDisabled}
            className={`inline-flex items-center justify-center font-bold transition active:scale-[0.98] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                VARIANT_CLASSES[variant]
            } ${SIZE_CLASSES[size]} ${fullWidth ? 'w-full' : ''} ${className}`}
            {...rest}
        >
            {loading ? <Loader2 className="w-4 h-4 animate-spin shrink-0" /> : icon}
            {loading && loadingText ? <span>{loadingText}</span> : children}
        </button>
    );
}
