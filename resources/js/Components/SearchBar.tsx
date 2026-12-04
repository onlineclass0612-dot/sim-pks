import React from 'react';
import { Search, X } from 'lucide-react';

interface SearchBarProps {
    value: string;
    onChange: (value: string) => void;
    onSubmit?: (e: React.FormEvent) => void;
    placeholder?: string;
    onClear?: () => void;
    className?: string;
    inputClassName?: string;
    showSubmitButton?: boolean;
    submitButtonText?: string;
}

export default function SearchBar({
    value,
    onChange,
    onSubmit,
    placeholder = 'Cari data...',
    onClear,
    className = '',
    inputClassName = '',
    showSubmitButton = false,
    submitButtonText = 'Cari',
}: SearchBarProps) {
    const handleFormSubmit = (e: React.FormEvent) => {
        if (onSubmit) {
            onSubmit(e);
        } else {
            e.preventDefault();
        }
    };

    const handleClear = () => {
        onChange('');
        if (onClear) onClear();
    };

    return (
        <form onSubmit={handleFormSubmit} className={`relative flex items-center gap-2 ${className}`}>
            <div className="relative flex-1">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400 pointer-events-none" />
                <input
                    type="text"
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                    placeholder={placeholder}
                    className={`w-full pl-9 pr-9 py-2 rounded-xl text-xs font-medium border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white placeholder:text-neutral-400 focus:ring-2 focus:ring-orange-500 focus:outline-none transition ${inputClassName}`}
                />
                {value && (
                    <button
                        type="button"
                        onClick={handleClear}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-lg text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-700 transition"
                        title="Hapus pencarian"
                    >
                        <X className="w-3.5 h-3.5" />
                    </button>
                )}
            </div>

            {showSubmitButton && (
                <button
                    type="submit"
                    className="px-3.5 py-2 bg-orange-600 hover:bg-orange-500 text-white text-xs font-bold rounded-xl transition shadow-xs cursor-pointer shrink-0"
                >
                    {submitButtonText}
                </button>
            )}
        </form>
    );
}
