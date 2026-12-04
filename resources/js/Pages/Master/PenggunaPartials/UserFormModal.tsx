import React from 'react';
import BaseModal from '@/Components/BaseModal';
import SearchableSelect from '@/Components/SearchableSelect';
import { UserPlus, MapPin } from 'lucide-react';
import { KecamatanNode } from '@/types/user';

interface UserFormModalProps {
    isOpen: boolean;
    onClose: () => void;
    data: {
        name: string;
        role: string;
        phone_number: string;
        wilayah_id: string;
        tps_id: string;
        auth_type?: string;
        email?: string;
    };
    setData: (key: string, value: any) => void;
    errors: Record<string, string | undefined>;
    processing: boolean;
    submitCreateUser: (e: React.FormEvent) => void;
    isAdminKabupaten: boolean;
    isAdminDpc: boolean;
    isOperatorDpra: boolean;
    kecamatanTree: KecamatanNode[];
    desaList: Array<{
        id: string;
        nama: string;
        tps?: Array<{
            id: number;
            nomor_tps: number;
            saksi?: Array<{ id: number; name: string; tps_id: number }>;
        }>;
    }>;
    tpsList: Array<{
        id: number;
        nomor_tps: number;
        saksi?: Array<{ id: number; name: string; tps_id: number }>;
    }>;
    cascadingKecId: string;
    cascadingDesaId: string;
    cascadingTpsId: string;
    handleKecamatanChange: (kecId: string) => void;
    handleDesaChange: (desaId: string) => void;
    setCascadingTpsId: (tpsId: string) => void;
}

export default function UserFormModal({
    isOpen,
    onClose,
    data,
    setData,
    errors,
    processing,
    submitCreateUser,
    isAdminKabupaten,
    isAdminDpc,
    isOperatorDpra,
    kecamatanTree,
    desaList,
    tpsList,
    cascadingKecId,
    cascadingDesaId,
    cascadingTpsId,
    handleKecamatanChange,
    handleDesaChange,
    setCascadingTpsId,
}: UserFormModalProps) {
    return (
        <BaseModal
            isOpen={isOpen}
            onClose={onClose}
            title="Buat Akun Petugas Baru"
            subtitle="Wajib menyertakan wilayah tugas sesuai hierarki peran."
            icon={<UserPlus className="w-5 h-5 text-orange-600" />}
            maxWidth="lg"
        >
            <form onSubmit={submitCreateUser} className="space-y-3.5">
                <div>
                    <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                        Nama Lengkap Petugas <span className="text-orange-500">*</span>
                    </label>
                    <input
                        type="text"
                        value={data.name}
                        onChange={(e) => setData('name', e.target.value)}
                        placeholder="Contoh: Ahmad Fauzi"
                        className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-800 rounded-xl text-xs text-neutral-900 dark:text-white focus:ring-2 focus:ring-orange-500 focus:outline-none"
                        required
                    />
                    {errors.name && <p className="text-xs text-rose-500 mt-1">{errors.name}</p>}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                        <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                            Peran (Role) <span className="text-orange-500">*</span>
                        </label>
                        <select
                            value={data.role}
                            onChange={(e) => setData('role', e.target.value)}
                            className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-800 rounded-xl text-xs text-neutral-900 dark:text-white focus:ring-2 focus:ring-orange-500 focus:outline-none"
                        >
                            {isAdminKabupaten && <option value="admin_dpk">Admin Kabupaten/Kota</option>}
                            {isAdminKabupaten && <option value="admin_dpc">Admin DPC</option>}
                            {(isAdminKabupaten || isAdminDpc) && <option value="operator_dpra">Operator DPRa (Desa)</option>}
                            <option value="saksi">Saksi TPS</option>
                            <option value="relawan">Relawan Lapangan</option>
                        </select>
                        {errors.role && <p className="text-xs text-rose-500 mt-1">{errors.role}</p>}
                    </div>

                    <div>
                        <label className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-1">
                            Nomor WhatsApp <span className="text-orange-500">*</span>
                        </label>
                        <input
                            type="tel"
                            inputMode="numeric"
                            value={data.phone_number}
                            onChange={(e) => setData('phone_number', e.target.value)}
                            placeholder="Contoh: 081234567890"
                            className="w-full px-3 py-2 bg-neutral-50 dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-800 rounded-xl text-xs text-neutral-900 dark:text-white focus:ring-2 focus:ring-orange-500 focus:outline-none font-mono"
                            required
                        />
                        {errors.phone_number && <p className="text-xs text-rose-500 mt-1">{errors.phone_number}</p>}
                    </div>
                </div>

                {/* CASCADING TERRITORY SELECTION */}
                {data.role !== 'admin_dpk' && (
                    <div className="p-3.5 bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 rounded-2xl space-y-3">
                        <span className="text-xs font-bold text-neutral-800 dark:text-neutral-200 flex items-center gap-1.5">
                            <MapPin className="w-3.5 h-3.5 text-orange-600" />
                            Penugasan Wilayah Kerja Petugas
                        </span>

                        {/* 1. Pilih Kecamatan (Untuk admin_dpc, operator_dpra, relawan, saksi) */}
                        <div>
                            <label className="block text-[11px] font-semibold text-neutral-600 dark:text-neutral-400 mb-1">
                                Kecamatan <span className="text-orange-500">*</span>
                                {(isAdminDpc || isOperatorDpra) && (
                                    <span className="text-[10px] text-neutral-400 ml-1.5">(Terkunci sesuai teritori Anda)</span>
                                )}
                            </label>
                            <SearchableSelect
                                value={cascadingKecId}
                                onChange={(val) => handleKecamatanChange(val)}
                                disabled={isAdminDpc || isOperatorDpra}
                                placeholder="-- Pilih Kecamatan --"
                                searchPlaceholder="Cari kecamatan..."
                                required
                                buttonClassName="bg-white dark:bg-neutral-900 border-neutral-300 dark:border-neutral-800"
                                options={[
                                    { value: '', label: '-- Pilih Kecamatan --' },
                                    ...kecamatanTree.map((k) => ({
                                        value: k.id,
                                        label: `Kec. ${k.nama}`,
                                    })),
                                ]}
                            />
                            {errors.wilayah_id && data.role === 'admin_dpc' && (
                                <p className="text-xs text-rose-500 mt-1">{errors.wilayah_id}</p>
                            )}
                        </div>

                        {/* 2. Pilih Desa (Untuk operator_dpra, relawan, saksi) */}
                        {(data.role === 'operator_dpra' || data.role === 'relawan' || data.role === 'saksi') && (
                            <div>
                                <label className="block text-[11px] font-semibold text-neutral-600 dark:text-neutral-400 mb-1">
                                    Desa / Kelurahan <span className="text-orange-500">*</span>
                                    {isOperatorDpra && (
                                        <span className="text-[10px] text-neutral-400 ml-1.5">(Terkunci sesuai desa Anda)</span>
                                    )}
                                </label>
                                <SearchableSelect
                                    value={cascadingDesaId}
                                    onChange={(val) => handleDesaChange(val)}
                                    disabled={isOperatorDpra || !cascadingKecId}
                                    placeholder="-- Pilih Desa/Kelurahan --"
                                    searchPlaceholder="Cari desa / kelurahan..."
                                    required
                                    buttonClassName="bg-white dark:bg-neutral-900 border-neutral-300 dark:border-neutral-800"
                                    options={[
                                        { value: '', label: '-- Pilih Desa/Kelurahan --' },
                                        ...desaList.map((d) => ({
                                            value: d.id,
                                            label: `Desa ${d.nama} (${d.tps?.length || 0} TPS)`,
                                        })),
                                    ]}
                                />
                                {errors.wilayah_id && (data.role === 'operator_dpra' || data.role === 'relawan') && (
                                    <p className="text-xs text-rose-500 mt-1">{errors.wilayah_id}</p>
                                )}
                            </div>
                        )}

                        {/* 3. Pilih TPS (Khusus Saksi) */}
                        {data.role === 'saksi' && (
                            <div>
                                <label className="block text-[11px] font-semibold text-neutral-600 dark:text-neutral-400 mb-1">
                                    Nomor TPS Saksi <span className="text-orange-500">*</span>
                                </label>
                                <SearchableSelect
                                    value={cascadingTpsId}
                                    onChange={(val) => setCascadingTpsId(val)}
                                    disabled={!cascadingDesaId}
                                    placeholder="-- Pilih TPS Penugasan --"
                                    searchPlaceholder="Cari nomor TPS..."
                                    required
                                    buttonClassName="bg-white dark:bg-neutral-900 border-neutral-300 dark:border-neutral-800"
                                    options={[
                                        { value: '', label: '-- Pilih TPS Penugasan --' },
                                        ...tpsList.map((t) => {
                                            const hasSaksi = Boolean(t.saksi && t.saksi.length > 0);
                                            return {
                                                value: String(t.id),
                                                label: `TPS ${t.nomor_tps} ${hasSaksi ? `(Sudah ada: ${t.saksi![0].name})` : '(Tersedia)'}`,
                                                disabled: hasSaksi,
                                                className: hasSaksi ? 'text-rose-500 dark:text-rose-400' : '',
                                            };
                                        }),
                                    ]}
                                />
                                <span className="text-[10px] text-neutral-400 mt-1 block">
                                    Satu TPS hanya dapat diawasi oleh 1 saksi utama. TPS yang sudah terisi otomatis dinonaktifkan.
                                </span>
                                {errors.tps_id && (
                                    <p className="text-xs text-rose-500 mt-1">{errors.tps_id}</p>
                                )}
                            </div>
                        )}
                    </div>
                )}

                <div className="flex gap-2 pt-3">
                    <button
                        type="button"
                        onClick={onClose}
                        className="flex-1 py-2.5 bg-neutral-100 hover:bg-neutral-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-300 font-medium text-xs rounded-xl transition"
                    >
                        Batal
                    </button>
                    <button
                        type="submit"
                        disabled={processing}
                        className="flex-1 py-2.5 bg-orange-600 hover:bg-orange-500 text-white font-bold text-xs rounded-xl shadow-xs transition disabled:opacity-50"
                    >
                        {processing ? 'Menyimpan...' : 'Simpan Akun Petugas'}
                    </button>
                </div>
            </form>
        </BaseModal>
    );
}
