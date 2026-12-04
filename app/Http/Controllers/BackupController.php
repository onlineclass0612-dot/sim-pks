<?php

namespace App\Http\Controllers;

use App\Models\BackupArsip;
use App\Models\HasilTps;
use App\Models\Household;
use App\Models\Kunjungan;
use App\Models\Pemilih;
use App\Models\SuaraTps;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Response;
use Inertia\Inertia;

class BackupController extends Controller
{
    /**
     * Halaman Manajemen Arsip & Backup Terenkripsi
     */
    public function index()
    {
        $backups = BackupArsip::with('pembuat')
            ->orderByDesc('id')
            ->paginate(10);

        $counts = [
            'households' => Household::count(),
            'pemilih' => Pemilih::count(),
            'kunjungan' => Kunjungan::count(),
            'hasil_tps' => HasilTps::count(),
        ];

        return Inertia::render('Pengaturan/Backup', [
            'backups' => $backups,
            'counts' => $counts,
        ]);
    }

    /**
     * Ekspor Snapshot Database Terkini untuk Arsip / Enkripsi Klien
     */
    public function exportData(Request $request)
    {
        $user = Auth::user();

        // Kumpulkan data operasional lapangan
        $households = Household::with(['pemilih'])->get();
        $kunjungan = Kunjungan::all();
        $hasilTps = HasilTps::with(['suaraPartai'])->get();

        $totalBaris = $households->count() + Pemilih::count() + $kunjungan->count() + $hasilTps->count();

        $snapshot = [
            'app' => 'SIM_PKS_BONDOWOSO',
            'exported_at' => now()->toIso8601String(),
            'exported_by' => $user->name,
            'summary' => [
                'total_households' => $households->count(),
                'total_pemilih' => Pemilih::count(),
                'total_kunjungan' => $kunjungan->count(),
                'total_hasil_tps' => $hasilTps->count(),
                'total_baris' => $totalBaris,
            ],
            'data' => [
                'households' => $households,
                'kunjungan' => $kunjungan,
                'hasil_tps' => $hasilTps,
            ],
        ];

        $jsonString = json_encode($snapshot, JSON_PRETTY_PRINT);
        $checksum = hash('sha256', $jsonString);
        $fileName = 'SIM_PKS_SNAPSHOT_' . now()->format('Ymd_His') . '.json';

        // Catat ke tabel backup_arsip
        BackupArsip::create([
            'nama_file' => $fileName,
            'ukuran_bytes' => strlen($jsonString),
            'checksum_sha256' => $checksum,
            'total_baris' => $totalBaris,
            'dibuat_oleh' => $user->id,
        ]);

        if ($request->wantsJson()) {
            return response()->json([
                'success' => true,
                'fileName' => $fileName,
                'checksum' => $checksum,
                'snapshot' => $snapshot,
            ]);
        }

        return Response::make($jsonString, 200, [
            'Content-Type' => 'application/json',
            'Content-Disposition' => "attachment; filename=\"{$fileName}\"",
        ]);
    }

    /**
     * Simpan Metadata Amplop Terenkripsi Klien (.simpks) ke Server
     */
    public function simpanArsipTerenkripsi(Request $request)
    {
        $user = Auth::user();

        $request->validate([
            'nama_file' => 'required|string|max:255',
            'ukuran_bytes' => 'required|integer',
            'checksum_sha256' => 'required|string|size:64',
            'total_baris' => 'nullable|integer',
        ]);

        $backup = BackupArsip::create([
            'nama_file' => $request->nama_file,
            'ukuran_bytes' => $request->ukuran_bytes,
            'checksum_sha256' => $request->checksum_sha256,
            'total_baris' => $request->total_baris ?? 0,
            'dibuat_oleh' => $user->id,
        ]);

        return back()->with('success', "Arsip cadangan terenkripsi AES-256 {$backup->nama_file} berhasil dicatat.");
    }
}
