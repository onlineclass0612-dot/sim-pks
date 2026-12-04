<?php

namespace App\Http\Controllers;

use App\Models\HasilTps;
use App\Models\MasterDapil;
use App\Models\MasterPartai;
use App\Models\MasterTps;
use App\Models\SuaraTps;
use App\Services\SainteLagueService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class SimulasiKursiController extends Controller
{
    /**
     * Tampilan Utama Simulasi Sainte-Laguë & Analisis Kursi DPRD Bondowoso
     */
    public function index(Request $request)
    {
        $dapilList = MasterDapil::orderBy('nomor_urut')->get();

        $selectedDapilId = $request->dapil_id ?? $dapilList->first()?->id;
        $dapil = MasterDapil::find($selectedDapilId) ?? $dapilList->first();

        $partaiList = MasterPartai::orderBy('nomor_urut')->get();

        // 1. Ambil Suara Riil dari Quick Count untuk Dapil ini jika ada
        $hasilIds = HasilTps::whereIn('status', ['dikirim', 'terverifikasi'])
            ->whereHas('tps.desa', function ($q) use ($dapil) {
                if ($dapil) {
                    $q->where('dapil_id', $dapil->id);
                }
            })
            ->pluck('id');

        $suaraQcMap = SuaraTps::whereIn('hasil_tps_id', $hasilIds)
            ->select('partai_id', DB::raw('SUM(jumlah_suara) as total_suara'))
            ->groupBy('partai_id')
            ->pluck('total_suara', 'partai_id')
            ->toArray();

        // 2. Siapkan Data Suara Partai (Bisa dioverride dengan input custom manual untuk skenario What-If)
        $partaiVotes = [];
        foreach ($partaiList as $partai) {
            $suaraDefault = (int) ($suaraQcMap[$partai->id] ?? 0);

            // Jika user mengirim custom votes pada query / request body
            if ($request->has('custom_votes') && isset($request->custom_votes[$partai->id])) {
                $suaraPakai = (int) $request->custom_votes[$partai->id];
            } else {
                $suaraPakai = $suaraDefault;
            }

            $partaiVotes[$partai->id] = [
                'partai' => $partai,
                'suara' => $suaraPakai,
            ];
        }

        // 3. Eksekusi Algoritma Murni Sainte-Laguë
        $alokasiKursi = $dapil ? $dapil->alokasi_kursi : 7;
        $hasilSimulasi = $this->hitungSainteLague($partaiVotes, $alokasiKursi);

        return Inertia::render('Simulasi/Kursi', [
            'dapilList' => $dapilList,
            'selectedDapil' => $dapil,
            'partaiList' => $partaiList,
            'suaraQcMap' => $suaraQcMap,
            'hasilSimulasi' => $hasilSimulasi,
            'customVotes' => $request->custom_votes ?? null,
        ]);
    }

    /**
     * Hitung Alokasi Kursi dengan Algoritma Murni Sainte-Laguë (Pembagi Ganjil: 1, 3, 5, 7, ...)
     */
    public function hitungSainteLague(array $partaiVotes, int $alokasiKursi)
    {
        return app(SainteLagueService::class)->calculate($partaiVotes, $alokasiKursi);
    }
}
