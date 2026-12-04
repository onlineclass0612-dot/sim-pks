import React, { useState } from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { Head, router, useForm } from '@inertiajs/react';
import {
    ShieldCheck,
    Lock,
    Key,
    Download,
    Upload,
    FileCheck,
    AlertTriangle,
    AlertCircle,
    Database,
    CheckCircle2,
    HardDrive,
    Server
} from 'lucide-react';
import {
    encryptBackupData,
    decryptBackupData,
    downloadBackupFile,
    EncryptedBackupEnvelope
} from '@/cryptoBackup';

interface BackupRecord {
    id: number;
    nama_file: string;
    ukuran_bytes: number;
    checksum_sha256: string;
    total_baris: number;
    created_at: string;
    pembuat?: {
        name: string;
    };
}

interface Props {
    backups: {
        data: BackupRecord[];
        links: any[];
        total: number;
    };
    counts: {
        households: number;
        pemilih: number;
        kunjungan: number;
        hasil_tps: number;
    };
}

export default function Backup({ backups, counts }: Props) {
    const [passphrase, setPassphrase] = useState('');
    const [confirmPass, setConfirmPass] = useState('');
    const [isEncrypting, setIsEncrypting] = useState(false);
    const [encryptSuccess, setEncryptSuccess] = useState<string | null>(null);
    const [encryptError, setEncryptError] = useState<string | null>(null);

    // State Verifikasi Dekripsi
    const [testFile, setTestFile] = useState<File | null>(null);
    const [decryptPass, setDecryptPass] = useState('');
    const [isDecrypting, setIsDecrypting] = useState(false);
    const [decryptResult, setDecryptResult] = useState<any | null>(null);
    const [decryptError, setDecryptError] = useState<string | null>(null);

    // Eksekusi Ekspor & Enkripsi Klien Zero-Knowledge
    const handleEncryptAndDownload = async (e: React.FormEvent) => {
        e.preventDefault();
        setEncryptSuccess(null);
        setEncryptError(null);

        if (!passphrase || passphrase.length < 6) {
            setEncryptError('Kata sandi enkripsi wajib minimal 6 karakter.');
            return;
        }

        if (passphrase !== confirmPass) {
            setEncryptError('Konfirmasi kata sandi tidak cocok.');
            return;
        }

        setIsEncrypting(true);
        try {
            // 1. Ambil data mentah dari server via endpoint aman
            const res = await fetch(route('backup.export'), {
                headers: {
                    'Accept': 'application/json',
                    'X-Requested-With': 'XMLHttpRequest',
                },
            });

            if (!res.ok) {
                throw new Error('Gagal mengambil data dari server.');
            }

            const json = await res.json();

            // 2. Enkripsi murni di browser menggunakan AES-256-GCM + PBKDF2 (150.000 iterasi)
            const envelope: EncryptedBackupEnvelope = await encryptBackupData(json.snapshot, passphrase);

            // 3. Picu pengunduhan file .simpks di browser
            const exportFileName = `SIM_PKS_BONDOWOSO_BACKUP_${new Date().toISOString().slice(0, 10)}.simpks`;
            downloadBackupFile(envelope, exportFileName);

            setEncryptSuccess(`Berhasil mengenkripsi ${json.snapshot.summary.total_baris} baris data dengan AES-256-GCM. Berkas otomatis diunduh.`);
            setPassphrase('');
            setConfirmPass('');
        } catch (err: any) {
            setEncryptError(`Terjadi kesalahan: ${err.message}`);
        } finally {
            setIsEncrypting(false);
        }
    };

    // Uji Dekripsi Berkas Cadangan
    const handleTestDecrypt = async (e: React.FormEvent) => {
        e.preventDefault();
        setDecryptError(null);
        setDecryptResult(null);

        if (!testFile) {
            setDecryptError('Pilih berkas cadangan (.simpks) terlebih dahulu.');
            return;
        }

        if (!decryptPass) {
            setDecryptError('Masukkan kata sandi untuk mendekripsi berkas.');
            return;
        }

        setIsDecrypting(true);
        try {
            const text = await testFile.text();
            const envelope: EncryptedBackupEnvelope = JSON.parse(text);

            const decrypted = await decryptBackupData(envelope, decryptPass);
            setDecryptResult(decrypted);
        } catch (err: any) {
            setDecryptError(err.message);
        } finally {
            setIsDecrypting(false);
        }
    };

    return (
        <AuthenticatedLayout
            header={
                <h2 className="text-xl font-bold leading-tight text-neutral-800 dark:text-neutral-100 flex items-center gap-2">
                    <ShieldCheck className="w-5 h-5 text-orange-600" />
                    Cadangan Data Terenkripsi Zero-Knowledge
                </h2>
            }
        >
            <Head title="Cadangan Terenkripsi - SIM PKS" />

            <div className="py-6 px-4 max-w-7xl mx-auto space-y-6">
                {/* RINGKASAN DATA DATABASE */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    <div className="p-4 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 shadow-sm">
                        <p className="text-xs text-neutral-500">Keluarga Terdata</p>
                        <p className="text-2xl font-black text-neutral-900 dark:text-white mt-1">
                            {counts.households.toLocaleString('id-ID')}
                        </p>
                    </div>
                    <div className="p-4 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 shadow-sm">
                        <p className="text-xs text-neutral-500">Pemilih Terpetakan</p>
                        <p className="text-2xl font-black text-neutral-900 dark:text-white mt-1">
                            {counts.pemilih.toLocaleString('id-ID')}
                        </p>
                    </div>
                    <div className="p-4 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 shadow-sm">
                        <p className="text-xs text-neutral-500">Riwayat Kunjungan</p>
                        <p className="text-2xl font-black text-neutral-900 dark:text-white mt-1">
                            {counts.kunjungan.toLocaleString('id-ID')}
                        </p>
                    </div>
                    <div className="p-4 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 shadow-sm">
                        <p className="text-xs text-neutral-500">Hasil C1 Plano TPS</p>
                        <p className="text-2xl font-black text-neutral-900 dark:text-white mt-1">
                            {counts.hasil_tps.toLocaleString('id-ID')}
                        </p>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* FORM ENKRIPSI & DOWNLOAD CADANGAN */}
                    <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-3xl p-6 shadow-sm space-y-4">
                        <div className="flex items-center gap-3 text-orange-600 dark:text-orange-500 pb-2 border-b border-neutral-100 dark:border-neutral-800">
                            <Lock className="w-6 h-6" />
                            <div>
                                <h3 className="font-bold text-base text-neutral-900 dark:text-white">
                                    Enkripsi AES-256 & Unduh Cadangan
                                </h3>
                                <p className="text-xs text-neutral-500">
                                    Kunci enkripsi diturunkan langsung dari kata sandi rahasia Anda
                                </p>
                            </div>
                        </div>

                        <div className="p-3.5 rounded-xl bg-orange-50/70 dark:bg-orange-950/20 border border-orange-200 dark:border-orange-900/40 text-xs text-orange-900 dark:text-orange-300">
                            <p className="font-semibold mb-1">Prinsip Zero-Knowledge:</p>
                            Server tidak pernah mengetahui kata sandi Anda. Jika kata sandi hilang, berkas cadangan ini tidak dapat dipulihkan oleh siapapun.
                        </div>

                        {encryptSuccess && (
                            <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-300 text-xs text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
                                <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                                <span>{encryptSuccess}</span>
                            </div>
                        )}

                        {encryptError && (
                            <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-300 text-xs text-red-800 dark:text-red-300 flex items-center gap-2">
                                <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0" />
                                <span>{encryptError}</span>
                            </div>
                        )}

                        <form onSubmit={handleEncryptAndDownload} className="space-y-4">
                            <div className="space-y-1.5">
                                <label className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                                    Kata Sandi Rahasia Cadangan <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="password"
                                    value={passphrase}
                                    onChange={(e) => setPassphrase(e.target.value)}
                                    placeholder="Minimal 6 karakter kuat"
                                    className="w-full px-4 py-2.5 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-sm focus:ring-2 focus:ring-orange-500"
                                    required
                                />
                            </div>

                            <div className="space-y-1.5">
                                <label className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                                    Konfirmasi Kata Sandi <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="password"
                                    value={confirmPass}
                                    onChange={(e) => setConfirmPass(e.target.value)}
                                    placeholder="Ulangi kata sandi di atas"
                                    className="w-full px-4 py-2.5 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-sm focus:ring-2 focus:ring-orange-500"
                                    required
                                />
                            </div>

                            <button
                                type="submit"
                                disabled={isEncrypting}
                                className="w-full py-3 bg-orange-600 hover:bg-orange-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-sm transition"
                            >
                                <Download className="w-4 h-4" />
                                {isEncrypting ? 'Mengekstrak & Mengenkrpsi (PBKDF2)...' : 'Enkripsi & Unduh Berkas (.simpks)'}
                            </button>
                        </form>
                    </div>

                    {/* FORM UJI INTEGRITAS & DEKRIPSI ARSIP */}
                    <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-3xl p-6 shadow-sm space-y-4">
                        <div className="flex items-center gap-3 text-neutral-800 dark:text-neutral-200 pb-2 border-b border-neutral-100 dark:border-neutral-800">
                            <Key className="w-6 h-6 text-orange-600" />
                            <div>
                                <h3 className="font-bold text-base text-neutral-900 dark:text-white">
                                    Verifikasi Integritas & Dekripsi Klien
                                </h3>
                                <p className="text-xs text-neutral-500">
                                    Uji validitas tag otentikasi GCM pada berkas .simpks Anda
                                </p>
                            </div>
                        </div>

                        <form onSubmit={handleTestDecrypt} className="space-y-4">
                            <div className="space-y-1.5">
                                <label className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                                    Pilih Berkas Cadangan (.simpks)
                                </label>
                                <input
                                    type="file"
                                    accept=".simpks,.json"
                                    onChange={(e) => setTestFile(e.target.files ? e.target.files[0] : null)}
                                    className="w-full text-xs text-neutral-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-orange-50 file:text-orange-700 hover:file:bg-orange-100"
                                    required
                                />
                            </div>

                            <div className="space-y-1.5">
                                <label className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                                    Kata Sandi Dekripsi
                                </label>
                                <input
                                    type="password"
                                    value={decryptPass}
                                    onChange={(e) => setDecryptPass(e.target.value)}
                                    placeholder="Masukkan kata sandi berkas"
                                    className="w-full px-4 py-2.5 rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-sm focus:ring-2 focus:ring-orange-500"
                                    required
                                />
                            </div>

                            <button
                                type="submit"
                                disabled={isDecrypting}
                                className="w-full py-3 bg-neutral-900 hover:bg-neutral-800 dark:bg-white dark:text-neutral-900 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-sm transition"
                            >
                                <FileCheck className="w-4 h-4" />
                                {isDecrypting ? 'Memverifikasi Otentikasi GCM...' : 'Uji Validitas & Buka Dekripsi'}
                            </button>
                        </form>

                        {decryptError && (
                            <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-300 text-xs text-red-800 dark:text-red-300 flex items-start gap-2">
                                <AlertTriangle className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />
                                <span>{decryptError}</span>
                            </div>
                        )}

                        {decryptResult && (
                            <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-300 text-xs space-y-1.5 text-emerald-900 dark:text-emerald-300">
                                <p className="font-bold flex items-center gap-1.5">
                                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                                    Otentikasi GCM Valid & Data Utuh!
                                </p>
                                <p>Diekspor Pada: {new Date(decryptResult.exported_at).toLocaleString()}</p>
                                <p>Oleh: {decryptResult.exported_by}</p>
                                <p>Total Baris Data: {decryptResult.summary?.total_baris || 0} entri</p>
                            </div>
                        )}
                    </div>
                </div>

                {/* TABEL LOG RIWAYAT CADANGAN SERVER */}
                <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-3xl overflow-hidden shadow-sm">
                    <div className="p-5 border-b border-neutral-100 dark:border-neutral-800">
                        <h3 className="font-bold text-base text-neutral-900 dark:text-white">
                            Riwayat Snapshot & Cadangan Server
                        </h3>
                        <p className="text-xs text-neutral-500">
                            Log pencatatan berkas arsip yang dihasilkan oleh administrator sistem
                        </p>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                            <thead className="bg-neutral-50 dark:bg-neutral-800/60 text-neutral-500 uppercase tracking-wider font-semibold border-b border-neutral-200 dark:border-neutral-800">
                                <tr>
                                    <th className="px-4 py-3.5">Nama Berkas</th>
                                    <th className="px-4 py-3.5">Ukuran</th>
                                    <th className="px-4 py-3.5">Total Baris</th>
                                    <th className="px-4 py-3.5">Checksum SHA-256</th>
                                    <th className="px-4 py-3.5">Dibuat Oleh</th>
                                    <th className="px-4 py-3.5 text-right">Waktu</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800/60 font-medium">
                                {backups.data.length === 0 ? (
                                    <tr>
                                        <td colSpan={6} className="px-4 py-8 text-center text-neutral-400">
                                            Belum ada log berkas cadangan di server.
                                        </td>
                                    </tr>
                                ) : (
                                    backups.data.map((b) => (
                                        <tr key={b.id} className="hover:bg-neutral-50/50 dark:hover:bg-neutral-800/30">
                                            <td className="px-4 py-3 font-bold text-neutral-900 dark:text-white font-mono">
                                                {b.nama_file}
                                            </td>
                                            <td className="px-4 py-3 text-neutral-500">
                                                {(b.ukuran_bytes / 1024).toFixed(1)} KB
                                            </td>
                                            <td className="px-4 py-3 font-semibold text-neutral-800 dark:text-neutral-200">
                                                {b.total_baris} entri
                                            </td>
                                            <td className="px-4 py-3 font-mono text-[10px] text-neutral-400 truncate max-w-xs">
                                                {b.checksum_sha256}
                                            </td>
                                            <td className="px-4 py-3 text-neutral-600 dark:text-neutral-400">
                                                {b.pembuat?.name || 'Sistem'}
                                            </td>
                                            <td className="px-4 py-3 text-right text-neutral-400">
                                                {new Date(b.created_at).toLocaleString()}
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
