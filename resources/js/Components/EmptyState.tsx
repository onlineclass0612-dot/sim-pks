import React, { ElementType } from 'react';

interface EmptyStateProps {
    icon?: ElementType;
    title: string;
    description?: string;
    action?: React.ReactNode;
    className?: string;
}

export default function EmptyState({
    icon: Icon,
    title,
    description,
    action,
    className = '',
}: EmptyStateProps) {
    return (
        <div 
            className={`py-12 px-4 text-center border-2 border-dashed border-neutral-200 dark:border-neutral-800 rounded-3xl space-y-3 bg-white/40 dark:bg-neutral-900/40 ${className}`}
        >
            {Icon && (
                <div className="w-12 h-12 rounded-2xl bg-orange-500/10 text-orange-600 dark:text-orange-400 flex items-center justify-center mx-auto border border-orange-500/20">
                    <Icon className="w-6 h-6" />
                </div>
            )}
            <div className="space-y-1">
                <h4 className="font-bold text-sm sm:text-base text-neutral-800 dark:text-neutral-200">
                    {title}
                </h4>
                {description && (
                    <p className="text-xs text-neutral-500 dark:text-neutral-400 max-w-md mx-auto leading-relaxed">
                        {description}
                    </p>
                )}
            </div>
            {action && (
                <div className="pt-2 flex justify-center">
                    {action}
                </div>
            )}
        </div>
    );
}
