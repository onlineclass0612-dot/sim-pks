export const ROLE_LABELS: Record<string, string> = {
    admin_dpk: 'Admin Kabupaten/Kota',
    admin_dpc: 'Admin DPC (Tingkat Kecamatan)',
    operator_dpra: 'Operator DPRa (Tingkat Desa)',
    saksi: 'Saksi TPS',
    relawan: 'Relawan Lapangan',
};

export const DUKUNGAN_LABELS: Record<string, { label: string; color: string; bg: string }> = {
    pasti: {
        label: 'Pasti Memilih PKS',
        color: 'text-emerald-700 dark:text-emerald-300',
        bg: 'bg-emerald-100 dark:bg-emerald-950/60 border-emerald-300 dark:border-emerald-800',
    },
    potensial: {
        label: 'Potensial Mendukung',
        color: 'text-blue-700 dark:text-blue-300',
        bg: 'bg-blue-100 dark:bg-blue-950/60 border-blue-300 dark:border-blue-800',
    },
    ragu: {
        label: 'Ragu-ragu / Swing',
        color: 'text-amber-700 dark:text-amber-300',
        bg: 'bg-amber-100 dark:bg-amber-950/60 border-amber-300 dark:border-amber-800',
    },
    menolak: {
        label: 'Menolak / Oposisi',
        color: 'text-rose-700 dark:text-rose-300',
        bg: 'bg-rose-100 dark:bg-rose-950/60 border-rose-300 dark:border-rose-800',
    },
    belum_terpetakan: {
        label: 'Belum Terpetakan',
        color: 'text-neutral-700 dark:text-neutral-300',
        bg: 'bg-neutral-100 dark:bg-neutral-800 border-neutral-300 dark:border-neutral-700',
    },
};

export const VERIFIKASI_LABELS: Record<string, { label: string; color: string; bg: string }> = {
    draft: {
        label: 'Draf Lokal',
        color: 'text-neutral-700 dark:text-neutral-300',
        bg: 'bg-neutral-100 dark:bg-neutral-800 border-neutral-300 dark:border-neutral-700',
    },
    dikirim: {
        label: 'Menunggu Verifikasi',
        color: 'text-amber-700 dark:text-amber-300',
        bg: 'bg-amber-100 dark:bg-amber-950/60 border-amber-300 dark:border-amber-800',
    },
    terverifikasi: {
        label: 'Terverifikasi Sah',
        color: 'text-emerald-700 dark:text-emerald-300',
        bg: 'bg-emerald-100 dark:bg-emerald-950/60 border-emerald-300 dark:border-emerald-800',
    },
    ditolak: {
        label: 'Ditolak / Perlu Revisi',
        color: 'text-rose-700 dark:text-rose-300',
        bg: 'bg-rose-100 dark:bg-rose-950/60 border-rose-300 dark:border-rose-800',
    },
};
