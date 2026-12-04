<?php

namespace App\Http\Controllers;

use App\Models\CheckinSaksi;
use App\Models\HasilTps;
use App\Models\LogPerubahan;
use App\Models\MasterDapil;
use App\Models\MasterPartai;
use App\Models\MasterTps;
use App\Models\MasterWilayah;
use App\Models\SuaraTps;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;

class QuickCountController extends Controller
{
    /**
     * Tampilan Input C1 untuk Saksi TPS
     */
    public function inputC1(Request $request)
    {
        $user = Auth::user();

        // Penginputan C1 dikhususkan hanya untuk Saksi TPS (Maker vs Checker)
        if (!$user->isSaksi()) {
            abort(403, 'Akses formulir Input C1 dikhususkan hanya untuk Saksi TPS.');
        }

        // Cari TPS yang ditugaskan kepada Saksi
        $tps = $user->tps_id ? MasterTps::with(['desa.parent'])->find($user->tps_id) : null;

        // Jika saksi belum memiliki TPS_id, beri peringatan
        if (!$tps) {
            return Inertia::render('QuickCount/InputC1', [
                'hasTps' => false,
                'message' => 'Akun Saksi Anda belum ditugaskan ke TPS manapun. Silakan hubungi koordinator atau admin.',
            ]);
        }

        $partaiList = MasterPartai::orderBy('nomor_urut')->get();

        // Cek riwayat check-in saksi di TPS ini
        $checkin = null;
        $hasilTps = null;
        $suaraPartaiMap = [];

        if ($tps) {
            $checkin = CheckinSaksi::where('tps_id', $tps->id)
                ->where('saksi_id', $user->id)
                ->latest()
                ->first();

            $hasilTps = HasilTps::with('suaraPartai')->where('tps_id', $tps->id)->first();

            if ($hasilTps) {
                foreach ($hasilTps->suaraPartai as $sp) {
                    $suaraPartaiMap[$sp->partai_id] = $sp->jumlah_suara;
                }
            }
        }

        return Inertia::render('QuickCount/InputC1', [
            'hasTps' => (bool)$tps,
            'tps' => $tps,
            'partaiList' => $partaiList,
            'checkin' => $checkin,
            'hasilTps' => $hasilTps,
            'suaraPartaiMap' => $suaraPartaiMap,
        ]);
    }

    /**
     * Check-in Kehadiran Saksi di Lokasi TPS
     */
    public function checkin(Request $request)
    {
        $user = Auth::user();

        if (!$user->isSaksi()) {
            abort(403, 'Check-in kehadiran TPS dikhususkan hanya untuk Saksi TPS.');
        }

        $request->validate([
            'tps_id' => 'required|exists:master_tps,id',
            'metode_checkin' => 'required|in:gps,gmaps_link,darurat_alasan',
            'latitude' => 'required_if:metode_checkin,gps|nullable|numeric|between:-8.25,-7.70',
            'longitude' => 'required_if:metode_checkin,gps|nullable|numeric|between:113.55,114.30',
            'gmaps_url' => 'required_if:metode_checkin,gmaps_link|nullable|url',
            'alasan_darurat' => 'required_if:metode_checkin,darurat_alasan|nullable|string|min:10',
            'waktu_checkin_lokal' => 'nullable|date',
        ], [
            'latitude.between' => 'Koordinat GPS Anda berada di luar batas teritori Kabupaten Bondowoso.',
            'longitude.between' => 'Koordinat GPS Anda berada di luar batas teritori Kabupaten Bondowoso.',
            'alasan_darurat.min' => 'Alasan darurat wajib diisi minimal 10 karakter.',
        ]);

        // Gunakan waktu asli dari HP saat offline (jika valid, tidak di masa depan, & dalam 48 jam terakhir)
        $waktuCheckin = now();
        if ($request->filled('waktu_checkin_lokal')) {
            try {
                $localTime = Carbon::parse($request->waktu_checkin_lokal)->setTimezone(config('app.timezone'));
                if ($localTime->lte(now()->addMinutes(5)) && $localTime->gte(now()->subHours(48))) {
                    $waktuCheckin = $localTime;
                }
            } catch (\Throwable) {
                $waktuCheckin = now();
            }
        }

        $checkin = CheckinSaksi::create([
            'saksi_id' => $user->id,
            'tps_id' => $request->tps_id,
            'metode_checkin' => $request->metode_checkin,
            'latitude' => $request->latitude,
            'longitude' => $request->longitude,
            'gmaps_url' => $request->gmaps_url,
            'alasan_darurat' => $request->alasan_darurat,
            'waktu_checkin' => $waktuCheckin,
        ]);

        if ($request->expectsJson() && !$request->header('X-Inertia')) {
            return response()->json([
                'ok' => true,
                'message' => 'Check-in kehadiran Saksi berhasil disinkronkan.',
                'checkin' => $checkin,
            ]);
        }

        return back()->with('success', 'Check-in kehadiran Saksi berhasil dicatat.');
    }

    /**
     * Simpan Hasil Rekapitulasi C1 Plano dengan Validasi Ketat Matematika
     */
    public function storeC1(Request $request)
    {
        $user = Auth::user();

        if (!$user->isSaksi()) {
            abort(403, 'Penginputan hasil C1 Plano dikhususkan hanya untuk Saksi TPS.');
        }

        // Otorisasi Saksi: Saksi hanya berhak menginput data C1 pada TPS tempat ditugaskan
        if ($user->role === 'saksi') {
            if (!$user->tps_id) {
                abort(403, 'Akun Saksi Anda belum ditugaskan ke TPS manapun. Silakan hubungi Admin.');
            }
            if ((int) $request->tps_id !== (int) $user->tps_id) {
                abort(403, 'Anda hanya memiliki wewenang menginput data C1 pada TPS tempat Anda ditugaskan.');
            }
        }

        $request->validate([
            'tps_id' => 'required|exists:master_tps,id',
            'suara_sah' => 'required|integer|min:0',
            'suara_tidak_sah' => 'required|integer|min:0',
            'total_pengguna_hak_pilih' => 'required|integer|min:0',
            'dpt_hadir' => 'nullable|integer|min:0',
            'dptb_hadir' => 'nullable|integer|min:0',
            'dpk_hadir' => 'nullable|integer|min:0',
            'suara_partai' => 'required|array',
            'suara_partai.*.partai_id' => 'required|exists:master_partai,id',
            'suara_partai.*.jumlah_suara' => 'required|integer|min:0',
            'foto_c1' => 'nullable|image|mimes:jpeg,jpg,png,webp|max:10240',
            'action' => 'required|in:draft,submit',
        ]);

        $tps = MasterTps::findOrFail($request->tps_id);

        $suaraSah = (int) $request->suara_sah;
        $suaraTidakSah = (int) $request->suara_tidak_sah;
        $totalPengguna = (int) $request->total_pengguna_hak_pilih;

        // 1. Validasi Matematika: Suara Sah + Suara Tidak Sah == Total Pengguna Hak Pilih
        if (($suaraSah + $suaraTidakSah) !== $totalPengguna) {
            $hitung = $suaraSah + $suaraTidakSah;
            throw ValidationException::withMessages([
                'total_pengguna_hak_pilih' => "Ketidaksesuaian Matematika C1: Suara Sah ({$suaraSah}) + Suara Tidak Sah ({$suaraTidakSah}) = {$hitung}, tidak sama dengan Total Pengguna Hak Pilih ({$totalPengguna}). Periksa kembali angka plano C1.",
            ]);
        }

        // 2. Validasi Batas Logis: Total Pengguna Hak Pilih <= Total DPT TPS
        if ($totalPengguna > $tps->total_dpt) {
            throw ValidationException::withMessages([
                'total_pengguna_hak_pilih' => "Jumlah Pengguna Hak Pilih ({$totalPengguna}) melampaui Total DPT TPS ({$tps->total_dpt}). Periksa kembali data pemilih hadir.",
            ]);
        }

        // 3. Validasi Konsistensi: Jumlah Seluruh Suara Partai == Suara Sah
        $totalSuaraPartai = 0;
        foreach ($request->suara_partai as $sp) {
            $totalSuaraPartai += (int) $sp['jumlah_suara'];
        }

        if ($totalSuaraPartai !== $suaraSah) {
            throw ValidationException::withMessages([
                'suara_sah' => "Jumlah akumulasi suara seluruh partai ({$totalSuaraPartai}) tidak sama dengan Total Suara Sah yang Anda masukkan ({$suaraSah}). Selisih: " . abs($totalSuaraPartai - $suaraSah) . " suara.",
            ]);
        }

        return DB::transaction(function () use ($request, $user, $tps, $suaraSah, $suaraTidakSah, $totalPengguna) {
            $statusTarget = ($request->action === 'submit') ? 'dikirim' : 'draft';

            // Handle Upload Foto C1 Plano
            $fotoUrl = null;
            if ($request->hasFile('foto_c1')) {
                $path = $request->file('foto_c1')->store('c1_photos', 'public');
                $fotoUrl = '/storage/' . $path;
            }

            // Simpan / Perbarui Hasil TPS
            $hasilTps = HasilTps::where('tps_id', $tps->id)->first();
            $dataPayload = [
                'tps_id' => $tps->id,
                'saksi_id' => $user->id,
                'suara_sah' => $suaraSah,
                'suara_tidak_sah' => $suaraTidakSah,
                'total_pengguna_hak_pilih' => $totalPengguna,
                'dpt_hadir' => $request->dpt_hadir ?? 0,
                'dptb_hadir' => $request->dptb_hadir ?? 0,
                'dpk_hadir' => $request->dpk_hadir ?? 0,
                'status' => $statusTarget,
            ];

            if ($fotoUrl) {
                $dataPayload['foto_c1_url'] = $fotoUrl;
            }

            if ($hasilTps) {
                $hasilTps->update($dataPayload);
            } else {
                $hasilTps = HasilTps::create($dataPayload);
            }

            // Upsert Suara Per Partai
            foreach ($request->suara_partai as $sp) {
                SuaraTps::updateOrCreate(
                    [
                        'hasil_tps_id' => $hasilTps->id,
                        'partai_id' => $sp['partai_id'],
                    ],
                    [
                        'jumlah_suara' => (int) $sp['jumlah_suara'],
                    ]
                );
            }

            // Audit Trail Log Perubahan
            LogPerubahan::create([
                'tabel_nama' => 'hasil_tps',
                'record_id' => $hasilTps->id,
                'user_id' => $user->id,
                'aksi' => $hasilTps->wasRecentlyCreated ? 'INSERT' : 'UPDATE',
                'alasan' => ($request->action === 'submit') ? 'Pengiriman formulir C1 Plano oleh saksi' : 'Penyimpanan draf C1 Plano oleh saksi',
                'data_lama' => null,
                'data_baru' => [
                    'tps_id' => $tps->id,
                    'suara_sah' => $suaraSah,
                    'suara_tidak_sah' => $suaraTidakSah,
                    'status' => $statusTarget,
                ],
            ]);

            $pesan = ($statusTarget === 'dikirim')
                ? 'Data formulir C1 Plano berhasil dikirim ke verifikator!'
                : 'Draf formulir C1 Plano berhasil disimpan di server.';

            if ($request->expectsJson() && !$request->header('X-Inertia')) {
                return response()->json([
                    'ok' => true,
                    'message' => $pesan,
                ]);
            }

            return back()->with('success', $pesan);
        });
    }

    /**
     * Halaman Verifikasi C1 untuk Operator DPRa, Admin DPC, & Admin Kabupaten/Kota
     */
    public function verifikasiIndex(Request $request)
    {
        $user = Auth::user();
        if (!in_array($user->role, ['admin_dpk', 'admin_dpc', 'operator_dpra'])) {
            abort(403, 'Hanya Verifikator dan Admin yang berhak mengakses halaman verifikasi C1.');
        }

        $query = HasilTps::with(['tps.desa.parent', 'saksi', 'suaraPartai.partai', 'verifikator']);

        // Filter wilayah sesuai cakupan peran pengguna
        $curKecId = $user->kecamatan_id ?? $user->wilayah_id;
        $curDesaId = $user->desa_id ?? $user->wilayah_id;

        if ($user->role === 'admin_dpc' && $curKecId) {
            $query->whereHas('tps.desa', function ($q) use ($curKecId) {
                $q->where('parent_id', $curKecId);
            });
        } elseif ($user->role === 'operator_dpra' && $curDesaId) {
            $query->whereHas('tps', function ($q) use ($curDesaId) {
                $q->where('desa_id', $curDesaId);
            });
        }

        $query->orderByRaw("CASE 
                WHEN status = 'dikirim' THEN 1 
                WHEN status = 'ditolak' THEN 2 
                WHEN status = 'terverifikasi' THEN 3 
                ELSE 4 END")
            ->orderByDesc('updated_at');

        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }

        if ($request->filled('dapil_id')) {
            $query->whereHas('tps.desa', function ($q) use ($request) {
                $q->where('dapil_id', $request->dapil_id);
            });
        }

        if ($request->filled('kecamatan_id')) {
            $query->whereHas('tps.desa', function ($q) use ($request) {
                $q->where('parent_id', $request->kecamatan_id);
            });
        }

        $hasilList = $query->paginate(10)->withQueryString();

        $dapilList = MasterDapil::orderBy('nomor_urut')->get();
        $kecamatanList = MasterWilayah::where('tingkat', 'kecamatan')->orderBy('nama')->get();

        $counts = [
            'total' => HasilTps::count(),
            'dikirim' => HasilTps::where('status', 'dikirim')->count(),
            'terverifikasi' => HasilTps::where('status', 'terverifikasi')->count(),
            'ditolak' => HasilTps::where('status', 'ditolak')->count(),
        ];

        return Inertia::render('QuickCount/Verifikasi', [
            'hasilList' => $hasilList,
            'dapilList' => $dapilList,
            'kecamatanList' => $kecamatanList,
            'filters' => $request->only(['status', 'dapil_id', 'kecamatan_id']),
            'counts' => $counts,
        ]);
    }

    /**
     * Aksi Verifikasi: Setujui atau Tolak Form C1
     */
    public function verifikasiAction(Request $request, HasilTps $hasilTps)
    {
        $user = Auth::user();

        if (!in_array($user->role, ['admin_dpk', 'admin_dpc', 'operator_dpra'])) {
            abort(403, 'Anda tidak memiliki hak akses untuk memverifikasi data C1.');
        }

        // Validasi wilayah verifikator
        if ($user->role === 'admin_dpc' && $user->wilayah_id) {
            $kecamatanId = $hasilTps->tps?->desa?->parent_id;
            if ($kecamatanId && $kecamatanId !== $user->wilayah_id) {
                abort(403, 'Anda hanya berhak memverifikasi hasil TPS di kecamatan Anda.');
            }
        } elseif ($user->role === 'operator_dpra' && $user->wilayah_id) {
            $desaId = $hasilTps->tps?->desa_id;
            if ($desaId && $desaId !== $user->wilayah_id) {
                abort(403, 'Anda hanya berhak memverifikasi hasil TPS di desa/kelurahan Anda.');
            }
        }

        $request->validate([
            'action' => 'required|in:setujui,tolak',
            'catatan_verifikasi' => 'required_if:action,tolak|nullable|string|max:500',
        ], [
            'catatan_verifikasi.required_if' => 'Wajib memberikan catatan/alasan jika menolak hasil C1.',
        ]);

        $statusLama = $hasilTps->status;
        $statusBaru = ($request->action === 'setujui') ? 'terverifikasi' : 'ditolak';

        $hasilTps->update([
            'status' => $statusBaru,
            'catatan_verifikasi' => $request->catatan_verifikasi,
            'verified_by' => $user->id,
            'verified_at' => now(),
        ]);

        // Audit Trail
        LogPerubahan::create([
            'tabel_nama' => 'hasil_tps',
            'record_id' => $hasilTps->id,
            'user_id' => $user->id,
            'aksi' => 'UPDATE',
            'alasan' => "Verifikasi C1 TPS {$hasilTps->tps->nomor_tps}: Status {$statusLama} -> {$statusBaru}",
            'data_lama' => ['status' => $statusLama],
            'data_baru' => ['status' => $statusBaru, 'catatan' => $request->catatan_verifikasi],
        ]);

        $pesan = ($statusBaru === 'terverifikasi')
            ? 'Hasil C1 TPS berhasil disetujui dan diverifikasi.'
            : 'Hasil C1 TPS ditolak. Saksi terkait akan menerima notifikasi revisi.';

        return back()->with('success', $pesan);
    }

    /**
     * Dashboard Live Quick Count Real-time
     */
    public function liveDashboard(Request $request)
    {
        $data = $this->aggregateQuickCountData($request->dapil_id, $request->kecamatan_id);

        $dapilList = MasterDapil::orderBy('nomor_urut')->get();
        $kecamatanList = MasterWilayah::where('tingkat', 'kecamatan')->orderBy('nama')->get();

        return Inertia::render('QuickCount/LiveDashboard', [
            'summary' => $data['summary'],
            'partaiStats' => $data['partaiStats'],
            'dapilList' => $dapilList,
            'kecamatanList' => $kecamatanList,
            'filters' => $request->only(['dapil_id', 'kecamatan_id']),
        ]);
    }

    /**
     * API Endpoint Real-time untuk Auto-Polling Quick Count
     */
    public function realtimeApi(Request $request)
    {
        $data = $this->aggregateQuickCountData($request->dapil_id, $request->kecamatan_id);
        return response()->json($data);
    }

    /**
     * Helper Agregasi Hitungan Suara C1
     */
    private function aggregateQuickCountData($dapilId = null, $kecamatanId = null)
    {
        $tpsQuery = MasterTps::query();

        if ($kecamatanId) {
            $tpsQuery->whereHas('desa', function ($q) use ($kecamatanId, $dapilId) {
                $q->where('parent_id', $kecamatanId);
                if ($dapilId) {
                    $q->where('dapil_id', $dapilId);
                }
            });
        } elseif ($dapilId) {
            $tpsQuery->whereHas('desa', function ($q) use ($dapilId) {
                $q->where('dapil_id', $dapilId);
            });
        }

        $totalTps = (clone $tpsQuery)->count();
        $totalDpt = (clone $tpsQuery)->sum('total_dpt');

        // Hasil TPS yang telah dikirim atau terverifikasi
        $hasilQuery = HasilTps::whereIn('status', ['dikirim', 'terverifikasi']);

        if ($kecamatanId) {
            $hasilQuery->whereHas('tps.desa', function ($q) use ($kecamatanId, $dapilId) {
                $q->where('parent_id', $kecamatanId);
                if ($dapilId) {
                    $q->where('dapil_id', $dapilId);
                }
            });
        } elseif ($dapilId) {
            $hasilQuery->whereHas('tps.desa', function ($q) use ($dapilId) {
                $q->where('dapil_id', $dapilId);
            });
        }

        $tpsMasuk = (clone $hasilQuery)->count();
        $tpsTerverifikasi = (clone $hasilQuery)->where('status', 'terverifikasi')->count();
        $totalSuaraSah = (clone $hasilQuery)->sum('suara_sah');
        $totalSuaraTidakSah = (clone $hasilQuery)->sum('suara_tidak_sah');
        $totalPenggunaHakPilih = (clone $hasilQuery)->sum('total_pengguna_hak_pilih');

        $persenTpsMasuk = ($totalTps > 0) ? round(($tpsMasuk / $totalTps) * 100, 2) : 0;
        $partisipasiPemilih = ($totalDpt > 0) ? round(($totalPenggunaHakPilih / $totalDpt) * 100, 2) : 0;

        // Perolehan Suara per Partai
        $partaiList = MasterPartai::orderBy('nomor_urut')->get();
        $partaiStats = [];

        // Ambil ID hasil_tps yang masuk kriteria
        $hasilIds = (clone $hasilQuery)->pluck('id');

        $suaraPerPartai = SuaraTps::whereIn('hasil_tps_id', $hasilIds)
            ->select('partai_id', DB::raw('SUM(jumlah_suara) as total_suara'))
            ->groupBy('partai_id')
            ->pluck('total_suara', 'partai_id');

        foreach ($partaiList as $partai) {
            $suara = (int) ($suaraPerPartai[$partai->id] ?? 0);
            $persen = ($totalSuaraSah > 0) ? round(($suara / $totalSuaraSah) * 100, 2) : 0;

            $partaiStats[] = [
                'partai_id' => $partai->id,
                'nomor_urut' => $partai->nomor_urut,
                'nama_partai' => $partai->nama_partai,
                'singkatan' => $partai->singkatan,
                'warna_hex' => $partai->warna_hex,
                'is_pks' => (bool)$partai->is_pks,
                'total_suara' => $suara,
                'persentase' => $persen,
            ];
        }

        // Urutkan dari suara terbanyak
        usort($partaiStats, fn($a, $b) => $b['total_suara'] <=> $a['total_suara']);

        return [
            'summary' => [
                'total_tps' => $totalTps,
                'tps_masuk' => $tpsMasuk,
                'tps_terverifikasi' => $tpsTerverifikasi,
                'persen_tps_masuk' => $persenTpsMasuk,
                'total_dpt' => $totalDpt,
                'total_suara_sah' => $totalSuaraSah,
                'total_suara_tidak_sah' => $totalSuaraTidakSah,
                'total_pengguna_hak_pilih' => $totalPenggunaHakPilih,
                'partisipasi_pemilih' => $partisipasiPemilih,
            ],
            'partaiStats' => $partaiStats,
        ];
    }
}
