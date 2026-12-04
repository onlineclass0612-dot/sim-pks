import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, Search, Check, X } from 'lucide-react';

export interface SelectOption {
    value: string;
    label: string;
    disabled?: boolean;
    hint?: string;
    className?: string;
}

interface SearchableSelectProps {
    value: string;
    onChange: (value: string) => void;
    options: SelectOption[];
    placeholder?: string;
    disabled?: boolean;
    searchable?: boolean | 'auto';
    searchPlaceholder?: string;
    emptyText?: string;
    size?: 'sm' | 'md';
    className?: string;
    buttonClassName?: string;
    required?: boolean;
}

export default function SearchableSelect({
    value,
    onChange,
    options,
    placeholder = 'Pilih...',
    disabled = false,
    searchable = 'auto',
    searchPlaceholder = 'Ketik untuk mencari...',
    emptyText = 'Data tidak ditemukan',
    size = 'md',
    className = '',
    buttonClassName = '',
    required = false,
}: SearchableSelectProps) {
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState('');
    const [coords, setCoords] = useState<{ top: number; left: number; width: number }>({
        top: 0,
        left: 0,
        width: 220,
    });

    const triggerRef = useRef<HTMLButtonElement | null>(null);
    const menuRef = useRef<HTMLDivElement | null>(null);
    const searchInputRef = useRef<HTMLInputElement | null>(null);
    const activeItemRef = useRef<HTMLButtonElement | null>(null);

    const showSearch = searchable === true || (searchable === 'auto' && options.length > 8);

    const selectedOption = useMemo(
        () => options.find((opt) => String(opt.value) === String(value)),
        [options, value]
    );

    const filteredOptions = useMemo(() => {
        const q = query.trim().toLowerCase();
        if (!q) return options;
        return options.filter(
            (opt) =>
                opt.label.toLowerCase().includes(q) ||
                (opt.hint && opt.hint.toLowerCase().includes(q))
        );
    }, [options, query]);

    const updatePosition = useCallback(() => {
        const el = triggerRef.current;
        if (!el) return;
        const rect = el.getBoundingClientRect();

        // Tutup otomatis jika tombol pemicu ter-scroll keluar dari layar
        if (rect.bottom < 0 || rect.top > window.innerHeight) {
            setOpen(false);
            return;
        }

        const viewportW = window.innerWidth;
        const desiredWidth = Math.max(rect.width, 160);
        const clampedWidth = Math.min(desiredWidth, viewportW - 16);
        let left = rect.left;
        if (left + clampedWidth > viewportW - 8) {
            left = Math.max(8, viewportW - clampedWidth - 8);
        }

        // Selalu posisikan daftar tepat di bawah kotak filter
        setCoords({
            top: rect.bottom + 6,
            left,
            width: clampedWidth,
        });
    }, []);

    useEffect(() => {
        if (!open) {
            setQuery('');
            return;
        }

        updatePosition();

        // Fokus otomatis input cari hanya di perangkat desktop (mouse), bukan HP/layar sentuh agar keyboard virtual tidak menutupi daftar
        if (
            showSearch &&
            typeof window !== 'undefined' &&
            window.innerWidth >= 1024 &&
            window.matchMedia('(hover: hover) and (pointer: fine)').matches
        ) {
            requestAnimationFrame(() => {
                searchInputRef.current?.focus({ preventScroll: true });
            });
        }

        // Gulir halus ke item yang sedang terpilih saat menu dibuka
        requestAnimationFrame(() => {
            activeItemRef.current?.scrollIntoView({ block: 'nearest' });
        });

        const handleOutsideClick = (e: MouseEvent | TouchEvent) => {
            const target = e.target as Node | null;
            if (
                target &&
                !triggerRef.current?.contains(target) &&
                !menuRef.current?.contains(target)
            ) {
                setOpen(false);
            }
        };

        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                setOpen(false);
                triggerRef.current?.focus();
            }
        };

        const handleScrollOrResize = (e: Event) => {
            // Jangan tutup/reposition jika scroll terjadi di dalam daftar dropdown itu sendiri
            if (menuRef.current && e.target instanceof Node && menuRef.current.contains(e.target)) {
                return;
            }
            updatePosition();
        };

        document.addEventListener('mousedown', handleOutsideClick);
        document.addEventListener('touchstart', handleOutsideClick, { passive: true });
        document.addEventListener('keydown', handleKeyDown);
        window.addEventListener('scroll', handleScrollOrResize, true);
        window.addEventListener('resize', handleScrollOrResize);

        return () => {
            document.removeEventListener('mousedown', handleOutsideClick);
            document.removeEventListener('touchstart', handleOutsideClick);
            document.removeEventListener('keydown', handleKeyDown);
            window.removeEventListener('scroll', handleScrollOrResize, true);
            window.removeEventListener('resize', handleScrollOrResize);
        };
    }, [open, showSearch, updatePosition]);

    const handleSelect = (opt: SelectOption) => {
        if (opt.disabled) return;
        onChange(opt.value);
        setOpen(false);
    };

    const sizeClasses =
        size === 'sm'
            ? 'px-2.5 py-1.5 text-xs rounded-xl'
            : 'min-h-[40px] px-3 py-2 text-xs rounded-xl';

    const portalMenu =
        open && typeof document !== 'undefined'
            ? createPortal(
                  <div
                      ref={menuRef}
                      style={{
                          position: 'fixed',
                          top: `${coords.top}px`,
                          left: `${coords.left}px`,
                          width: `${coords.width}px`,
                          zIndex: 9999,
                      }}
                      onMouseDown={(e) => e.stopPropagation()}
                      onClick={(e) => e.stopPropagation()}
                      onDoubleClick={(e) => e.stopPropagation()}
                      onWheel={(e) => e.stopPropagation()}
                      onTouchStart={(e) => e.stopPropagation()}
                      className="rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 shadow-2xl overflow-hidden text-xs"
                  >
                      {/* Search Bar Mini (otomatis tampil untuk daftar panjang > 8 opsi) */}
                      {showSearch && (
                          <div className="p-1.5 border-b border-neutral-200 dark:border-neutral-800 bg-neutral-50/80 dark:bg-neutral-950/60">
                              <div className="relative flex items-center">
                                  <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-2.5 pointer-events-none" />
                                  <input
                                      ref={searchInputRef}
                                      type="text"
                                      value={query}
                                      onChange={(e) => setQuery(e.target.value)}
                                      placeholder={searchPlaceholder}
                                      className="w-full pl-7 pr-7 py-1.5 text-xs rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white placeholder:text-neutral-400 focus:ring-2 focus:ring-orange-500 focus:border-orange-500 focus:outline-hidden"
                                  />
                                  {query && (
                                      <button
                                          type="button"
                                          onClick={() => setQuery('')}
                                          className="absolute right-2 text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200 p-0.5 cursor-pointer"
                                          aria-label="Hapus pencarian"
                                      >
                                          <X className="w-3 h-3" />
                                      </button>
                                  )}
                              </div>
                          </div>
                      )}

                      {/* Daftar Pilihan — Responsif: max-h-48 (~5 baris) di HP, max-h-56 (~6-7 baris) di Desktop */}
                      <div
                          role="listbox"
                          className="max-h-48 sm:max-h-56 overflow-y-auto py-1 divide-y divide-neutral-100/60 dark:divide-neutral-800/40"
                      >
                          {filteredOptions.length === 0 ? (
                              <div className="px-3 py-4 text-center text-[11px] text-neutral-400 dark:text-neutral-500">
                                  {emptyText}
                              </div>
                          ) : (
                              filteredOptions.map((opt) => {
                                  const isSelected = String(opt.value) === String(value);
                                  return (
                                      <button
                                          key={opt.value === '' ? '__empty__' : opt.value}
                                          ref={isSelected ? activeItemRef : null}
                                          type="button"
                                          role="option"
                                          aria-selected={isSelected}
                                          disabled={opt.disabled}
                                          onClick={() => handleSelect(opt)}
                                          className={`w-full flex items-center justify-between gap-2 px-3 py-2 sm:py-1.5 text-left transition ${
                                              opt.disabled
                                                  ? 'opacity-50 cursor-not-allowed bg-neutral-50/50 dark:bg-neutral-900/50'
                                                  : isSelected
                                                    ? 'bg-orange-50 dark:bg-orange-950/50 text-orange-700 dark:text-orange-300 font-bold cursor-pointer'
                                                    : 'text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer'
                                          } ${opt.className || ''}`}
                                      >
                                          <span className="truncate leading-snug">{opt.label}</span>
                                          {isSelected && (
                                              <Check className="w-3.5 h-3.5 text-orange-600 dark:text-orange-400 shrink-0" />
                                          )}
                                      </button>
                                  );
                              })
                          )}
                      </div>
                  </div>,
                  document.body
              )
            : null;

    return (
        <div className={`relative w-full ${className}`}>
            {required && (
                <input
                    tabIndex={-1}
                    aria-hidden="true"
                    required
                    disabled={disabled}
                    value={value}
                    onChange={() => {}}
                    className="sr-only pointer-events-none"
                />
            )}
            <button
                ref={triggerRef}
                type="button"
                disabled={disabled}
                aria-haspopup="listbox"
                aria-expanded={open}
                onClick={() => {
                    if (!disabled) setOpen((prev) => !prev);
                }}
                className={`w-full flex items-center justify-between gap-2 text-left border transition ${sizeClasses} ${
                    open
                        ? 'border-orange-500 ring-2 ring-orange-500/40'
                        : 'border-neutral-200 dark:border-neutral-700'
                } bg-neutral-50 dark:bg-neutral-800 text-neutral-900 dark:text-white focus:outline-hidden disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer ${buttonClassName}`}
            >
                <span className="truncate font-medium">
                    {selectedOption ? selectedOption.label : placeholder}
                </span>
                <ChevronDown
                    className={`w-3.5 h-3.5 text-neutral-400 shrink-0 transition-transform duration-150 ${
                        open ? 'rotate-180 text-orange-500' : ''
                    }`}
                />
            </button>
            {portalMenu}
        </div>
    );
}
