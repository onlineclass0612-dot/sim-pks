import React, { useEffect, Fragment } from 'react';
import { X } from 'lucide-react';

export interface BaseModalProps {
    isOpen: boolean;
    onClose: () => void;
    title?: React.ReactNode;
    subtitle?: React.ReactNode;
    icon?: React.ReactNode;
    children: React.ReactNode;
    footer?: React.ReactNode;
    maxWidth?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl' | '4xl' | '5xl';
    closeOnEscape?: boolean;
    closeOnOverlayClick?: boolean;
    className?: string;
}

export default function BaseModal({
    isOpen,
    onClose,
    title,
    subtitle,
    icon,
    children,
    footer,
    maxWidth = 'md',
    closeOnEscape = true,
    closeOnOverlayClick = true,
    className = '',
}: BaseModalProps) {
    useEffect(() => {
        if (!isOpen) return;

        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape' && closeOnEscape) {
                onClose();
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        // Lock body scroll
        const originalOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';

        return () => {
            window.removeEventListener('keydown', handleKeyDown);
            document.body.style.overflow = originalOverflow;
        };
    }, [isOpen, closeOnEscape, onClose]);

    if (!isOpen) return null;

    const maxWidthClass = {
        sm: 'max-w-sm',
        md: 'max-w-md',
        lg: 'max-w-lg',
        xl: 'max-w-xl',
        '2xl': 'max-w-2xl',
        '3xl': 'max-w-3xl',
        '4xl': 'max-w-4xl',
        '5xl': 'max-w-5xl',
    }[maxWidth];

    return (
        <div 
            className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex justify-center items-center px-4 py-6 overflow-y-auto animate-in fade-in duration-150"
            onClick={(e) => {
                if (closeOnOverlayClick && e.target === e.currentTarget) {
                    onClose();
                }
            }}
        >
            <div 
                className={`w-full ${maxWidthClass} bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-3xl p-6 shadow-2xl space-y-4 my-auto relative text-neutral-900 dark:text-neutral-100 ${className}`}
                role="dialog"
                aria-modal="true"
            >
                {(title || icon) && (
                    <div className="flex items-start justify-between border-b border-neutral-100 dark:border-neutral-800 pb-3 gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                            {icon && (
                                <div className="p-2 rounded-xl bg-orange-500/10 text-orange-600 dark:text-orange-400 shrink-0 border border-orange-500/20">
                                    {icon}
                                </div>
                            )}
                            <div className="min-w-0">
                                {title && (
                                    <h3 className="font-bold text-base sm:text-lg text-neutral-900 dark:text-white truncate">
                                        {title}
                                    </h3>
                                )}
                                {subtitle && (
                                    <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5 truncate">
                                        {subtitle}
                                    </p>
                                )}
                            </div>
                        </div>

                        <button
                            type="button"
                            onClick={onClose}
                            className="p-1.5 rounded-xl text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition"
                            aria-label="Tutup Modal"
                        >
                            <X className="w-5 h-5" />
                        </button>
                    </div>
                )}

                <div className="space-y-4 max-h-[75vh] overflow-y-auto pr-1">
                    {children}
                </div>

                {footer && (
                    <div className="pt-3 border-t border-neutral-100 dark:border-neutral-800 flex items-center justify-end gap-2">
                        {footer}
                    </div>
                )}
            </div>
        </div>
    );
}
