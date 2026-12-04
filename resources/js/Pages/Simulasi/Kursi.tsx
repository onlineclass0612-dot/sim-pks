import React, { useState, useMemo, useEffect } from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import AppButton from '@/Components/AppButton';
import SegmentedTabs from '@/Components/SegmentedTabs';
import { Head, router } from '@inertiajs/react';
import {
    Calculator,
    Award,
    TrendingUp,
    Save,
    RotateCcw,
    Layers,
    AlertCircle,
    ArrowUpRight,
    HelpCircle,
    Download,
    CheckCircle2
} from 'lucide-react';

interface Dapil {
    id: number;
    nama: string;
    nomor_urut: number;
    alokasi_kursi: number;
}

interface Partai {
    id: number;
    nomor_urut: number;
    nama_partai: string;
    singkatan: string;
    warna_hex: string;
    is_pks: boolean;
}

interface KursiMenang {
    nomor_kursi: number;
    partai_id: number;
    partai: Partai;
    nilai_pembagi: number;
    nilai_akhir: number;
}

interface RekapPartai {
    partai_id: number;
    nomor_urut: number;
    nama_partai: string;
    singkatan: string;
    warna_hex: string;
    is_pks: boolean;
    suara: number;
    kursi: number;
}

interface AnalisisKursiTerakhir {
    pemenang_kursi_terakhir: Partai;
    nilai_pembagi_pemenang: number;
    nilai_pemenang: number;
    runner_up_partai: Partai | null;
    nilai_runner_up: number;
    margin_suara_butuh: number;
}

interface Props {
    dapilList: Dapil[];
    selectedDapil: Dapil;
    partaiList: Partai[];
    suaraQcMap: Record<number, number>;
    hasilSimulasi: {
        alokasi_kursi: number;
        kursi_menang: KursiMenang[];
        rekap_partai: RekapPartai[];
        analisis_kursi_terakhir: AnalisisKursiTerakhir | null;
    };
    customVotes?: Record<number, number> | null;
}

export default function Kursi({
    dapilList,
    selectedDapil,
    partaiList,
    suaraQcMap,
    hasilSimulasi: initialHasil,
    customVotes,
}: Props) {
    // Mode Simulasi: 'qc' (Data Real Quick Count) atau 'custom' (Uji Skenario What-If)
    const [mode, setMode] = useState<'qc' | 'custom'>(customVotes ? 'custom' : 'qc');

    // State Suara Tiap Partai (Client-Side Reactive)
    const [votesState, setVotesState] = useState<Record<number, number>>(() => {
        const initial: Record<number, number> = {};
        partaiList.forEach((p) => {
            if (customVotes && customVotes[p.id] !== undefined) {
                initial[p.id] = Number(customVotes[p.id]);
            } else {
                initial[p.id] = Number(suaraQcMap[p.id] ?? 0);
            }
        });
        return initial;
    });

    const [savedOfflineMsg, setSavedOfflineMsg] = useState(false);
    const [offlineNotice, setOfflineNotice] = useState<string | null>(null);

    // Hitung Ulang Algoritma Murni Sainte-Laguë di Client-Side (100% Offline Capable)
    const clientHasil = useMemo(() => {
        const alokasi = selectedDapil.alokasi_kursi || 7;
        const partaiState: Record<
            number,
            {
                partai: Partai;
                suara_asli: number;
                kursi_diperoleh: number;
            }
        > = {};

        partaiList.forEach((p) => {
            partaiState[p.id] = {
                partai: p,
                suara_asli: mode === 'qc' ? (suaraQcMap[p.id] ?? 0) : (votesState[p.id] ?? 0),
                kursi_diperoleh: 0,
            };
        });

        const kursiMenang: KursiMenang[] = [];

        for (let k = 1; k <= alokasi; k++) {
            let highestQuotient = -1;
            let winningId: number | null = null;
            let usedDivisor = 1;

            partaiList.forEach((p) => {
                const st = partaiState[p.id];
                if (st.suara_asli <= 0) return;

                const divisor = 2 * st.kursi_diperoleh + 1; // 1, 3, 5, 7, ...
                const quotient = st.suara_asli / divisor;

                if (quotient > highestQuotient) {
                    highestQuotient = quotient;
                    winningId = p.id;
                    usedDivisor = divisor;
                } else if (quotient === highestQuotient && winningId !== null) {
                    if (st.suara_asli > partaiState[winningId].suara_asli) {
                        highestQuotient = quotient;
                        winningId = p.id;
                        usedDivisor = divisor;
                    }
                }
            });

            if (winningId !== null) {
                partaiState[winningId].kursi_diperoleh++;
                kursiMenang.push({
                    nomor_kursi: k,
                    partai_id: winningId,
                    partai: partaiState[winningId].partai,
                    nilai_pembagi: usedDivisor,
                    nilai_akhir: Math.round(highestQuotient * 100) / 100,
                });
            }
        }

        // Analisis Kursi Terakhir & Runner Up
        let analisisKursiTerakhir: AnalisisKursiTerakhir | null = null;
        if (kursiMenang.length === alokasi) {
            const kursiTerakhir = kursiMenang[kursiMenang.length - 1];
            const pemenangId = kursiTerakhir.partai_id;
            const nilaiPemenang = kursiTerakhir.nilai_akhir;

            let runnerUpQuotient = -1;
            let runnerUpPartai: Partai | null = null;
            let runnerUpDivisor = 1;

            partaiList.forEach((p) => {
                if (p.id === pemenangId) return;
                const st = partaiState[p.id];
                if (st.suara_asli <= 0) return;

                const div = 2 * st.kursi_diperoleh + 1;
                const q = st.suara_asli / div;

                if (q > runnerUpQuotient) {
                    runnerUpQuotient = q;
                    runnerUpPartai = st.partai;
                    runnerUpDivisor = div;
                }
            });

            let marginButuh = 0;
            if (runnerUpPartai) {
                const target = Math.ceil(nilaiPemenang * runnerUpDivisor);
                marginButuh = Math.max(1, target - partaiState[(runnerUpPartai as Partai).id].suara_asli + 1);
            }

            analisisKursiTerakhir = {
                pemenang_kursi_terakhir: kursiTerakhir.partai,
                nilai_pembagi_pemenang: kursiTerakhir.nilai_pembagi,
                nilai_pemenang: nilaiPemenang,
                runner_up_partai: runnerUpPartai,
                nilai_runner_up: Math.round(runnerUpQuotient * 100) / 100,
                margin_suara_butuh: marginButuh,
            };
        }

        const rekapPartai: RekapPartai[] = partaiList.map((p) => ({
            partai_id: p.id,
            nomor_urut: p.nomor_urut,
            nama_partai: p.nama_partai,
            singkatan: p.singkatan,
            warna_hex: p.warna_hex,
            is_pks: p.is_pks,
            suara: partaiState[p.id].suara_asli,
            kursi: partaiState[p.id].kursi_diperoleh,
        }));

        rekapPartai.sort((a, b) => {
            if (b.kursi !== a.kursi) return b.kursi - a.kursi;
            return b.suara - a.suara;
        });

        return {
            alokasi_kursi: alokasi,
            kursi_menang: kursiMenang,
            rekap_partai: rekapPartai,
            analisis_kursi_terakhir: analisisKursiTerakhir,
        };
    }, [selectedDapil, partaiList, suaraQcMap, votesState, mode]);

    // Ganti Dapil
    const handleSelectDapil = (dapilId: number) => {
        router.get(route('simulasi.index'), { dapil_id: dapilId }, { preserveState: false, preserveScroll: true, replace: true });
    };

    // Ubah Suara Partai (What-If)
    const handleVoteChange = (partaiId: number, val: string) => {
        const num = Math.max(0, parseInt(val) || 0);
        setVotesState((prev) => ({
            ...prev,
            [partaiId]: num,
        }));
    };

    // Quick Swing Suara (+500, +1000, -1000)
    const applySwing = (partaiId: number, delta: number) => {
        setVotesState((prev) => ({
            ...prev,
            [partaiId]: Math.max(0, (prev[partaiId] || 0) + delta),
        }));
    };

    // Simpan ke LocalStorage untuk Penggunaan Offline
    const saveToLocalStorage = () => {
        const payload = {
            dapil_id: selectedDapil.id,
            dapil_nama: selectedDapil.nama,
            votes: votesState,
            updated_at: new Date().toISOString(),
        };
        localStorage.setItem(`simpks_simulasi_dapil_${selectedDapil.id}`, JSON.stringify(payload));
        setSavedOfflineMsg(true);
        setTimeout(() => setSavedOfflineMsg(false), 3000);
    };

    // Muat dari LocalStorage
    const loadFromLocalStorage = () => {
        const raw = localStorage.getItem(`simpks_simulasi_dapil_${selectedDapil.id}`);
        if (raw) {
            try {
                const parsed = JSON.parse(raw);
                if (parsed.votes) {
                    setVotesState(parsed.votes);
                    setMode('custom');
                    setOfflineNotice('Skenario dimuat!');
                    setTimeout(() => setOfflineNotice(null), 3000);
                }
            } catch (e) {
                setOfflineNotice('Gagal memuat!');
                setTimeout(() => setOfflineNotice(null), 3000);
            }
        } else {
            setOfflineNotice('Belum ada skenario!');
            setTimeout(() => setOfflineNotice(null), 3000);
        }
    };

    // Reset ke Suara Quick Count Asli
    const resetToQc = () => {
        const initial: Record<number, number> = {};
        partaiList.forEach((p) => {
            initial[p.id] = Number(suaraQcMap[p.id] ?? 0);
        });
        setVotesState(initial);
        setMode('qc');
    };

    // Temukan hasil PKS
    const pksRekap = clientHasil.rekap_partai.find((r) => r.is_pks);

    return (
        <AuthenticatedLayout
            header={
                <h2 className="text-xl font-bold leading-tight text-neutral-800 dark:text-neutral-100 flex items-center gap-2">
                    <Calculator className="w-5 h-5 text-orange-600" />
                    Simulasi Kursi Sainte-Laguë DPRD Bondowoso
                </h2>
            }
        >
            <Head title={`Simulasi Kursi ${selectedDapil.nama} - SIM PKS`} />

            <div className="py-6 px-4 max-w-7xl mx-auto space-y-6">
                {/* TABS PEMILIHAN DAPIL BONDOWOSO (Responsive Grid 5 Kolom, Fit Layar 360px tanpa scroll) */}
                <div className="grid grid-cols-5 gap-1 sm:gap-2">
                    {dapilList.map((dapil) => {
                        const numMatch = dapil.nama.match(/\d+/);
                        const dapilNum = numMatch ? numMatch[0] : (dapil.nomor_urut || dapil.id);
                        const isSelected = dapil.id === selectedDapil.id;

                        return (
                            <button
                                key={dapil.id}
                                onClick={() => handleSelectDapil(dapil.id)}
                                title={`${dapil.nama} (${dapil.alokasi_kursi} Kursi)`}
                                className={`py-2 px-1 sm:px-3 sm:py-2.5 rounded-xl sm:rounded-2xl transition flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 min-w-0 ${
                                    isSelected
                                        ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 shadow-sm ring-2 ring-orange-500'
                                        : 'bg-white dark:bg-neutral-900 text-neutral-600 dark:text-neutral-400 border border-neutral-200 dark:border-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-800'
                                }`}
                            >
                                <span className="font-extrabold text-[11px] sm:text-xs leading-none">
                                    <span className="sm:hidden">D{dapilNum}</span>
                                    <span className="hidden sm:inline">Dapil {dapilNum}</span>
                                </span>
                                <span
                                    className={`px-1.5 py-0.5 rounded-full text-[9px] sm:text-[10px] font-black leading-none ${
                                        isSelected
                                            ? 'bg-orange-600 text-white'
                                            : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-500'
                                    }`}
                                >
                                    {dapil.alokasi_kursi} <span className="hidden md:inline">Kursi</span>
                                </span>
                            </button>
                        );
                    })}
                </div>

                {/* MODE TOGGLE: QUICK COUNT TERKINI VS SIMULASI WHAT-IF */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-4 shadow-sm">
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold text-neutral-500 uppercase tracking-wider">Sumber Data:</span>
                        <SegmentedTabs
                            value={mode}
                            onChange={(nextMode) => {
                                if (nextMode === 'qc') {
                                    resetToQc();
                                } else {
                                    setMode('custom');
                                }
                            }}
                            items={[
                                { value: 'qc', label: 'Suara Real C1 Masuk', activeTone: 'neutral' },
                                { value: 'custom', label: 'Simulasi Manual / Uji Skenario', activeTone: 'orange' },
                            ]}
                        />

                        {mode === 'custom' && (
                            <div className="text-xs text-orange-600 dark:text-orange-400 font-semibold flex items-center gap-1.5 ml-1">
                                <span className="w-2 h-2 rounded-full bg-orange-500 animate-ping" />
                                Mode Uji Skenario Aktif
                            </div>
                        )}
                    </div>

                    <div className="flex items-center gap-2 self-start sm:self-auto">
                        <AppButton
                            variant="secondary"
                            size="sm"
                            onClick={saveToLocalStorage}
                            icon={<Save className="w-3.5 h-3.5" />}
                        >
                            <span>{savedOfflineMsg ? 'Tersimpan Offline!' : 'Simpan Offline'}</span>
                        </AppButton>

                        <AppButton
                            variant="secondary"
                            size="sm"
                            onClick={loadFromLocalStorage}
                            icon={<RotateCcw className="w-3.5 h-3.5" />}
                        >
                            <span>{offlineNotice ? offlineNotice : 'Muat Skenario'}</span>
                        </AppButton>
                    </div>
                </div>

                {/* RINGKASAN PEROLEHAN KURSI PKS & ANALISIS KURSI TERAKHIR */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {/* Hasil PKS di Dapil Ini */}
                    <div className="bg-orange-50/70 dark:bg-orange-950/20 border-2 border-orange-400 dark:border-orange-700 rounded-3xl p-6 shadow-sm space-y-3">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-black text-orange-700 dark:text-orange-300 uppercase tracking-wider">
                                Prediksi Kursi PKS Bondowoso
                            </span>
                            <Award className="w-5 h-5 text-orange-600" />
                        </div>
                        <div className="flex items-baseline gap-2">
                            <span className="text-5xl font-black text-orange-600 dark:text-orange-400">
                                {pksRekap?.kursi || 0}
                            </span>
                            <span className="text-sm font-bold text-neutral-600 dark:text-neutral-300">
                                dari {selectedDapil.alokasi_kursi} Kursi Tersedia
                            </span>
                        </div>
                        <p className="text-xs text-orange-800 dark:text-orange-300">
                            Total Suara PKS: <span className="font-bold font-mono">{(pksRekap?.suara || 0).toLocaleString('id-ID')} suara</span>
                        </p>
                    </div>

                    {/* Analisis Kursi Terakhir & Margin Rapuh (Fragile Seat) */}
                    <div className="md:col-span-2 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-3xl p-6 shadow-sm space-y-3">
                        <div className="flex items-center justify-between border-b border-neutral-100 dark:border-neutral-800 pb-3">
                            <div className="flex items-center gap-2 text-neutral-800 dark:text-neutral-200">
                                <TrendingUp className="w-5 h-5 text-orange-600" />
                                <h3 className="font-bold text-sm">Analisis Kursi Terakhir & Margin Perebutan</h3>
                            </div>
                            <span className="text-[11px] font-semibold text-neutral-400">
                                Kursi Ke-{selectedDapil.alokasi_kursi} (Kursi Kunci)
                            </span>
                        </div>

                        {clientHasil.analisis_kursi_terakhir ? (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs pt-1">
                                <div className="p-3.5 rounded-2xl bg-neutral-50 dark:bg-neutral-800/50 border border-neutral-200 dark:border-neutral-700/60 space-y-1.5">
                                    <span className="text-[11px] text-neutral-500 block">Pemenang Kursi Terakhir:</span>
                                    <div className="flex items-center gap-2">
                                        <div
                                            className="w-5 h-5 rounded-md flex items-center justify-center text-[10px] font-bold text-white"
                                            style={{
                                                backgroundColor:
                                                    clientHasil.analisis_kursi_terakhir.pemenang_kursi_terakhir.warna_hex ||
                                                    '#ea580c',
                                            }}
                                        >
                                            {clientHasil.analisis_kursi_terakhir.pemenang_kursi_terakhir.nomor_urut}
                                        </div>
                                        <span className="font-bold text-sm text-neutral-900 dark:text-white">
                                            {clientHasil.analisis_kursi_terakhir.pemenang_kursi_terakhir.singkatan}
                                        </span>
                                    </div>
                                    <p className="text-[11px] text-neutral-500 font-mono">
                                        Nilai Quotient: {clientHasil.analisis_kursi_terakhir.nilai_pemenang} (Dibagi {clientHasil.analisis_kursi_terakhir.nilai_pembagi_pemenang})
                                    </p>
                                </div>

                                <div className="p-3.5 rounded-2xl bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/40 space-y-1.5">
                                    <span className="text-[11px] text-amber-700 dark:text-amber-400 block">
                                        Pesaing Terdekat (Runner-Up Kursi):
                                    </span>
                                    <div className="flex items-center gap-2">
                                        <span className="font-bold text-sm text-amber-900 dark:text-amber-200">
                                            {clientHasil.analisis_kursi_terakhir.runner_up_partai?.singkatan || 'N/A'}
                                        </span>
                                    </div>
                                    <p className="text-[11px] text-amber-800 dark:text-amber-300 font-semibold">
                                        Margin perebutan: Butuh tambahan{' '}
                                        <span className="font-bold font-mono underline">
                                            +{clientHasil.analisis_kursi_terakhir.margin_suara_butuh.toLocaleString('id-ID')} suara
                                        </span>{' '}
                                        untuk merebut kursi ini!
                                    </p>
                                </div>
                            </div>
                        ) : (
                            <p className="text-xs text-neutral-400">Data suara belum mencukupi untuk simulasi kursi.</p>
                        )}
                    </div>
                </div>

                {/* ALOKASI KURSI STEP BY STEP (KURSI KE-1 S/D KE-N) */}
                <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6 shadow-sm space-y-4">
                    <div className="flex items-center justify-between border-b border-neutral-100 dark:border-neutral-800 pb-4">
                        <div>
                            <h3 className="font-bold text-base text-neutral-900 dark:text-white flex items-center gap-2">
                                <Layers className="w-5 h-5 text-orange-600" />
                                Urutan Penetapan Kursi Sainte-Laguë ({selectedDapil.nama})
                            </h3>
                            <p className="text-xs text-neutral-500">
                                Setiap perolehan kursi membagi suara asli partai dengan pembagi berikutnya (+2)
                            </p>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                        {clientHasil.kursi_menang.map((km) => {
                            const isPks = km.partai.is_pks;

                            return (
                                <div
                                    key={km.nomor_kursi}
                                    className={`p-4 rounded-2xl border transition relative overflow-hidden ${
                                        isPks
                                            ? 'bg-orange-50/80 dark:bg-orange-950/30 border-orange-400 dark:border-orange-700 ring-2 ring-orange-500/20'
                                            : 'bg-white dark:bg-neutral-800/40 border-neutral-200 dark:border-neutral-700/80'
                                    }`}
                                >
                                    <div className="flex items-center justify-between mb-3">
                                        <span className="px-2.5 py-1 rounded-lg text-xs font-black bg-neutral-900 text-white dark:bg-white dark:text-neutral-900 shadow-xs">
                                            Kursi #{km.nomor_kursi}
                                        </span>

                                        <span className="text-[11px] text-neutral-500 font-mono">
                                            Dibagi {km.nilai_pembagi}
                                        </span>
                                    </div>

                                    <div className="flex items-center gap-2.5">
                                        <div
                                            className="w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold text-white shadow-xs flex-shrink-0"
                                            style={{ backgroundColor: km.partai.warna_hex || '#4b5563' }}
                                        >
                                            {km.partai.nomor_urut}
                                        </div>
                                        <div className="truncate">
                                            <p className="text-sm font-bold text-neutral-900 dark:text-white truncate">
                                                {km.partai.singkatan || km.partai.nama_partai}
                                            </p>
                                            <p className="text-[11px] text-neutral-500 font-mono">
                                                Quotient: {km.nilai_akhir.toLocaleString('id-ID')}
                                            </p>
                                        </div>
                                    </div>

                                    {isPks && (
                                        <span className="absolute top-0 right-0 transform translate-x-2 -translate-y-2 w-6 h-6 bg-orange-600 rounded-full" />
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* TABEL SUARA PARTAI & KONTROL WHAT-IF (EDIT SUARA LIVE) */}
                <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-4 sm:p-6 shadow-sm space-y-4">
                    <div className="flex items-center justify-between border-b border-neutral-100 dark:border-neutral-800 pb-3 sm:pb-4">
                        <div>
                            <h3 className="font-bold text-sm sm:text-base text-neutral-900 dark:text-white">
                                Klasemen Perolehan Kursi & Simulasi Suara Partai
                            </h3>
                            <p className="text-[11px] sm:text-xs text-neutral-500">
                                Gunakan tombol (+500, +1000) untuk menguji skenario penambahan suara terhadap perolehan kursi
                            </p>
                        </div>
                    </div>

                    {/* Tampilan Mobile Card (< 640px, Fit 360px Tanpa Terpotong) */}
                    <div className="sm:hidden divide-y divide-neutral-100 dark:divide-neutral-800">
                        {clientHasil.rekap_partai.map((item) => {
                            const isPks = item.is_pks;

                            return (
                                <div
                                    key={item.partai_id}
                                    className={`py-2.5 space-y-2 transition ${
                                        isPks
                                            ? 'bg-orange-50/60 dark:bg-orange-950/20 -mx-4 px-4 rounded-xl'
                                            : ''
                                    }`}
                                >
                                    {/* Baris 1: Info Partai, Kursi, dan Suara */}
                                    <div className="flex items-center justify-between gap-2">
                                        <div className="flex items-center gap-2 min-w-0 flex-1">
                                            <div
                                                className="w-5 h-5 rounded-md flex items-center justify-center text-[10px] font-bold text-white shadow-xs shrink-0"
                                                style={{ backgroundColor: item.warna_hex || '#4b5563' }}
                                            >
                                                {item.nomor_urut}
                                            </div>
                                            <div className="flex items-center gap-1.5 min-w-0">
                                                <span className="font-bold text-xs text-neutral-900 dark:text-white truncate">
                                                    {item.singkatan || item.nama_partai}
                                                </span>
                                                {isPks && (
                                                    <span className="text-[9px] text-orange-600 dark:text-orange-400 font-black shrink-0">
                                                        (PKS)
                                                    </span>
                                                )}
                                            </div>
                                        </div>

                                        <div className="flex items-center gap-2 shrink-0">
                                            <span
                                                className={`px-2 py-0.5 rounded-full text-[10px] font-black whitespace-nowrap ${
                                                    item.kursi > 0
                                                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300 border border-emerald-300'
                                                        : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-400'
                                                }`}
                                            >
                                                {item.kursi} Kursi
                                            </span>

                                            {mode !== 'custom' && (
                                                <span className="font-mono font-bold text-xs text-neutral-900 dark:text-white min-w-[55px] text-right">
                                                    {item.suara.toLocaleString('id-ID')}
                                                </span>
                                            )}
                                        </div>
                                    </div>

                                    {/* Baris 2 (Khusus Mode Simulasi What-If): Input Suara & Kontrol Swing */}
                                    {mode === 'custom' && (
                                        <div className="flex items-center gap-1.5 pt-0.5">
                                            <div className="w-24 shrink-0">
                                                <input
                                                    type="number"
                                                    min="0"
                                                    value={votesState[item.partai_id] || ''}
                                                    onChange={(e) => handleVoteChange(item.partai_id, e.target.value)}
                                                    placeholder="0"
                                                    className="w-full px-2 py-1 text-right text-xs font-mono font-bold rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white"
                                                />
                                            </div>
                                            <div className="flex-1 grid grid-cols-3 gap-1">
                                                <button
                                                    type="button"
                                                    onClick={() => applySwing(item.partai_id, 500)}
                                                    className="py-1 px-1 rounded-md bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-[10px] font-bold text-emerald-600 text-center"
                                                >
                                                    +500
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => applySwing(item.partai_id, 1000)}
                                                    className="py-1 px-1 rounded-md bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-[10px] font-bold text-emerald-600 text-center"
                                                >
                                                    +1rb
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => applySwing(item.partai_id, -1000)}
                                                    className="py-1 px-1 rounded-md bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-[10px] font-bold text-rose-500 text-center"
                                                >
                                                    -1rb
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>

                    {/* Tampilan Desktop Table (>= 640px) */}
                    <div className="hidden sm:block overflow-x-auto">
                        <table className="w-full min-w-[620px] text-left text-xs">
                            <thead className="bg-neutral-50 dark:bg-neutral-800/60 text-neutral-500 uppercase tracking-wider font-semibold border-b border-neutral-200 dark:border-neutral-800">
                                <tr>
                                    <th className="px-4 py-3.5">No & Partai</th>
                                    <th className="px-4 py-3.5 text-center whitespace-nowrap">Total Kursi</th>
                                    <th className="px-4 py-3.5 text-right whitespace-nowrap">Suara Dapil</th>
                                    {mode === 'custom' && (
                                        <th className="px-4 py-3.5 text-center whitespace-nowrap">Simulasi Ayunan Suara (Swing)</th>
                                    )}
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800/60 font-medium">
                                {clientHasil.rekap_partai.map((item) => {
                                    const isPks = item.is_pks;

                                    return (
                                        <tr
                                            key={item.partai_id}
                                            className={`transition ${
                                                isPks
                                                    ? 'bg-orange-50/50 dark:bg-orange-950/20 font-bold'
                                                    : 'hover:bg-neutral-50/50 dark:hover:bg-neutral-800/30'
                                            }`}
                                        >
                                            <td className="px-4 py-3">
                                                <div className="flex items-center gap-2.5">
                                                    <div
                                                        className="w-6 h-6 rounded-md flex items-center justify-center text-[11px] font-bold text-white shadow-xs shrink-0"
                                                        style={{ backgroundColor: item.warna_hex || '#4b5563' }}
                                                    >
                                                        {item.nomor_urut}
                                                    </div>
                                                    <div className="flex items-center gap-1.5">
                                                        <span className="font-bold text-neutral-900 dark:text-white">
                                                            {item.singkatan || item.nama_partai}
                                                        </span>
                                                        {isPks && (
                                                            <span className="text-[10px] text-orange-600 dark:text-orange-400 uppercase font-black">
                                                                (PKS)
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                            </td>

                                            <td className="px-4 py-3 text-center whitespace-nowrap">
                                                <span
                                                    className={`px-3 py-1 rounded-full text-xs font-black whitespace-nowrap inline-flex items-center justify-center ${
                                                        item.kursi > 0
                                                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300 border border-emerald-300'
                                                            : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-400'
                                                    }`}
                                                >
                                                    {item.kursi} Kursi
                                                </span>
                                            </td>

                                            <td className="px-4 py-3 text-right whitespace-nowrap">
                                                {mode === 'custom' ? (
                                                    <input
                                                        type="number"
                                                        min="0"
                                                        value={votesState[item.partai_id] || ''}
                                                        onChange={(e) => handleVoteChange(item.partai_id, e.target.value)}
                                                        className="w-28 px-3 py-1 text-right text-xs font-mono font-bold rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800"
                                                    />
                                                ) : (
                                                    <span className="font-mono font-bold text-neutral-900 dark:text-white">
                                                        {item.suara.toLocaleString('id-ID')}
                                                    </span>
                                                )}
                                            </td>

                                            {mode === 'custom' && (
                                                <td className="px-4 py-3 text-center whitespace-nowrap">
                                                    <div className="flex items-center justify-center gap-1.5">
                                                        <button
                                                            onClick={() => applySwing(item.partai_id, 500)}
                                                            className="px-2 py-0.5 rounded-md bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-[11px] font-semibold text-emerald-600"
                                                        >
                                                            +500
                                                        </button>
                                                        <button
                                                            onClick={() => applySwing(item.partai_id, 1000)}
                                                            className="px-2 py-0.5 rounded-md bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-[11px] font-semibold text-emerald-600"
                                                        >
                                                            +1.000
                                                        </button>
                                                        <button
                                                            onClick={() => applySwing(item.partai_id, -1000)}
                                                            className="px-2 py-0.5 rounded-md bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-[11px] font-semibold text-red-500"
                                                        >
                                                            -1.000
                                                        </button>
                                                    </div>
                                                </td>
                                            )}
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
