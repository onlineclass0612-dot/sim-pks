<?php

namespace App\Http\Controllers;

use App\Models\AppSetting;
use App\Models\CheckinSaksi;
use App\Models\HasilTps;
use App\Models\Household;
use App\Models\MasterDapil;
use App\Models\MasterTps;
use App\Models\MasterWilayah;
use App\Models\Pemilih;
use App\Models\User;
use App\Http\Requests\Master\StoreKecamatanRequest;
use App\Http\Requests\Master\StoreDesaRequest;
use App\Http\Requests\Master\StoreTpsRequest;
use App\Http\Requests\Master\ImportWilayahRequest;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class MasterWilayahController extends Controller
{
    /**
     * Helper untuk memastikan Master Data tidak sedang terkunci
     */
    protected function checkLock(): void
    {
        if (AppSetting::isMasterDataLocked()) {
            abort(403, 'Aksi ditolak. Master data wilayah saat ini sedang dikunci untuk mengamankan operasional.');
        }
    }

    public function index(Request $request)
    {
        $dapilList = MasterDapil::with(['kecamatan' => function ($q) {
                $q->select('id', 'nama', 'dapil_id');
            }])
            ->withCount(['kecamatan', 'desa'])
            ->orderBy('nomor_urut')
            ->get();
        
        $kecamatanList = MasterWilayah::where('tingkat', 'kecamatan')
            ->with(['dapil', 'children' => function ($q) {
                $q->withCount('tps')->orderBy('nama');
            }])
            ->orderBy('id')
            ->get();

        $selectedKecId = $request->query('kec_id');
        $selectedDesaId = $request->query('desa_id');
        $activeTab = $request->query('tab', 'kecamatan');

        if ($selectedDesaId && !$selectedKecId) {
            $selectedKecId = MasterWilayah::where('id', $selectedDesaId)->value('parent_id');
        }

        $tpsList = [];

        if ($selectedDesaId) {
            $tpsList = MasterTps::with(['saksiUtama:id,name,phone_number,tps_id'])
                ->where('desa_id', $selectedDesaId)
                ->orderBy('nomor_tps')
                ->get();
        }

        $totalKursiKabupaten = MasterDapil::sum('alokasi_kursi');
        $isMasterDataLocked = AppSetting::isMasterDataLocked();

        return Inertia::render('Master/Wilayah', [
            'dapilList' => $dapilList,
            'kecamatanList' => $kecamatanList,
            'selectedKecId' => $selectedKecId,
            'selectedDesaId' => $selectedDesaId,
            'activeTab' => $activeTab,
            'tpsList' => $tpsList,
            'totalKursiKabupaten' => $totalKursiKabupaten,
            'isMasterDataLocked' => $isMasterDataLocked,
            'importErrors' => session('import_errors'),
        ]);
    }

    /**
     * Saklar Kunci Master Data (Hanya Admin Kabupaten/Kota)
     */
    public function toggleLockMasterData(Request $request)
    {
        $currentUser = Auth::user();
        if (!$currentUser->isAdminKabupaten()) {
            abort(403, 'Hanya Admin Kabupaten/Kota yang dapat mengubah status kunci Master Data.');
        }

        $currentState = AppSetting::isMasterDataLocked();
        $newState = !$currentState;
        AppSetting::set('master_data_locked', $newState);

        $message = $newState 
            ? 'Master Data berhasil dikunci (Mode Operasional Hari-H Aktif). Seluruh modifikasi wilayah dibekukan.'
            : 'Kunci Master Data berhasil dibuka (Mode Pemutakhiran Data Aktif).';

        return back()->with('success', $message);
    }

    /**
     * Tambah Dapil Baru (Khusus Admin Kabupaten/Kota)
     */
    public function storeDapil(Request $request)
    {
        $this->checkLock();

        $currentUser = Auth::user();
        if (!$currentUser->isAdminKabupaten()) {
            abort(403, 'Hanya Admin Kabupaten/Kota yang dapat menambah Daerah Pemilihan.');
        }

        $request->validate([
            'nama' => 'required|string|max:100',
            'nomor_urut' => 'required|integer|min:1|unique:master_dapil,nomor_urut',
            'alokasi_kursi' => 'required|integer|min:3|max:12',
        ], [
            'alokasi_kursi.min' => 'Sesuai UU Pemilu, alokasi kursi minimal per Dapil adalah 3 kursi.',
            'alokasi_kursi.max' => 'Sesuai UU Pemilu, alokasi kursi maksimal per Dapil adalah 12 kursi.',
            'nomor_urut.unique' => 'Nomor urut Dapil ini sudah digunakan.',
        ]);

        $dapil = MasterDapil::create($request->only(['nama', 'nomor_urut', 'alokasi_kursi']));

        return back()->with('success', "Daerah Pemilihan {$dapil->nama} dengan alokasi {$dapil->alokasi_kursi} kursi berhasil ditambahkan.");
    }

    /**
     * Update Nama & Alokasi Kursi Dapil (Khusus Admin Kabupaten/Kota)
     */
    public function updateDapil(Request $request, MasterDapil $dapil)
    {
        $this->checkLock();

        $currentUser = Auth::user();
        if (!$currentUser->isAdminKabupaten()) {
            abort(403, 'Hanya Admin Kabupaten/Kota yang dapat mengubah alokasi kursi Dapil.');
        }

        $request->validate([
            'nama' => 'required|string|max:100',
            'alokasi_kursi' => 'required|integer|min:3|max:12',
        ], [
            'alokasi_kursi.min' => 'Sesuai UU Pemilu, alokasi kursi minimal per Dapil adalah 3 kursi.',
            'alokasi_kursi.max' => 'Sesuai UU Pemilu, alokasi kursi maksimal per Dapil adalah 12 kursi.',
        ]);

        $alokasiLama = $dapil->alokasi_kursi;
        $dapil->update($request->only(['nama', 'alokasi_kursi']));

        return back()->with('success', "Data {$dapil->nama} berhasil diperbarui (Alokasi: {$alokasiLama} -> {$dapil->alokasi_kursi} kursi).");
    }

    /**
     * Hubungkan / Pindahkan Kecamatan ke Dapil Tertentu (Khusus Admin Kabupaten/Kota)
     */
    public function assignKecamatanDapil(Request $request, MasterWilayah $kecamatan)
    {
        $this->checkLock();

        $currentUser = Auth::user();
        if (!$currentUser->isAdminKabupaten()) {
            abort(403, 'Hanya Admin Kabupaten/Kota yang dapat memindahkan wilayah Dapil.');
        }

        if ($kecamatan->tingkat !== 'kecamatan') {
            abort(400, 'Hanya wilayah tingkat kecamatan yang dapat dihubungkan ke Dapil.');
        }

        $request->validate([
            'dapil_id' => 'required|exists:master_dapil,id',
        ], [
            'dapil_id.required' => 'Wajib memilih Dapil tujuan.',
            'dapil_id.exists' => 'Dapil yang dipilih tidak valid.',
        ]);

        DB::transaction(function () use ($kecamatan, $request) {
            $kecamatan->update(['dapil_id' => $request->dapil_id]);
            // Sinkronisasi otomatis seluruh desa di bawah kecamatan ini
            MasterWilayah::where('parent_id', $kecamatan->id)->update(['dapil_id' => $request->dapil_id]);
        });

        $dapilBaru = MasterDapil::find($request->dapil_id);

        return back()->with('success', "Kecamatan {$kecamatan->nama} berhasil dipindahkan ke {$dapilBaru->nama}. Seluruh desa di dalamnya otomatis tersinkronisasi.");
    }

    /**
     * Tambah Kecamatan Baru
     */
    public function storeKecamatan(StoreKecamatanRequest $request)
    {
        $this->checkLock();

        $kecamatan = MasterWilayah::create([
            'id' => $request->id,
            'nama' => $request->nama,
            'tingkat' => 'kecamatan',
            'dapil_id' => $request->dapil_id,
        ]);

        return back()->with('success', "Kecamatan {$kecamatan->nama} berhasil ditambahkan.");
    }

    /**
     * Update Nama Kecamatan
     */
    public function updateKecamatan(Request $request, MasterWilayah $kecamatan)
    {
        $this->checkLock();

        $currentUser = Auth::user();
        if (!$currentUser->isAdminKabupaten()) {
            abort(403, 'Hanya Admin Kabupaten/Kota yang dapat mengubah data Kecamatan.');
        }

        if ($kecamatan->tingkat !== 'kecamatan') {
            abort(400, 'Wilayah yang dipilih bukan tingkat kecamatan.');
        }

        $request->validate([
            'nama' => 'required|string|max:100',
        ]);

        $kecamatan->update(['nama' => $request->nama]);

        return back()->with('success', "Data Kecamatan {$kecamatan->nama} berhasil diperbarui.");
    }

    /**
     * Hapus Kecamatan (Guarded Delete)
     */
    public function destroyKecamatan(MasterWilayah $kecamatan)
    {
        $this->checkLock();

        $currentUser = Auth::user();
        if (!$currentUser->isAdminKabupaten()) {
            abort(403, 'Hanya Admin Kabupaten/Kota yang dapat menghapus Kecamatan.');
        }

        if ($kecamatan->tingkat !== 'kecamatan') {
            abort(400, 'Wilayah yang dipilih bukan tingkat kecamatan.');
        }

        $reasons = [];
        $desaCount = $kecamatan->children()->count();
        if ($desaCount > 0) {
            $reasons[] = "masih menaungi {$desaCount} desa/kelurahan";
        }
        if (User::where('wilayah_id', $kecamatan->id)->exists()) {
            $reasons[] = 'memiliki akun Admin DPC atau pengurus kecamatan';
        }

        if (!empty($reasons)) {
            return back()->with('error', "Kecamatan {$kecamatan->nama} tidak dapat dihapus karena " . implode(', ', $reasons) . '. Bersihkan desa terkait terlebih dahulu.');
        }

        $nama = $kecamatan->nama;
        $kecamatan->delete();

        return back()->with('success', "Kecamatan {$nama} berhasil dihapus.");
    }

    /**
     * Tambah Desa / Kelurahan Baru
     */
    public function storeDesa(StoreDesaRequest $request)
    {
        $this->checkLock();

        $kecamatan = MasterWilayah::findOrFail($request->parent_id);

        $desa = MasterWilayah::create([
            'id' => $request->id,
            'parent_id' => $kecamatan->id,
            'tingkat' => 'desa',
            'nama' => $request->nama,
            'dapil_id' => $kecamatan->dapil_id,
        ]);

        return back()->with('success', "Desa/Kelurahan {$desa->nama} berhasil ditambahkan ke Kecamatan {$kecamatan->nama}.");
    }

    /**
     * Update Nama Desa
     */
    public function updateDesa(Request $request, MasterWilayah $desa)
    {
        $this->checkLock();

        $currentUser = Auth::user();
        if (!$currentUser->isAdminKabupaten()) {
            abort(403, 'Hanya Admin Kabupaten/Kota yang dapat mengubah data Desa.');
        }

        if ($desa->tingkat !== 'desa') {
            abort(400, 'Wilayah yang dipilih bukan tingkat desa.');
        }

        $request->validate([
            'nama' => 'required|string|max:100',
        ]);

        $desa->update(['nama' => $request->nama]);

        return back()->with('success', "Data Desa {$desa->nama} berhasil diperbarui.");
    }

    /**
     * Hapus Desa (Guarded Delete)
     */
    public function destroyDesa(MasterWilayah $desa)
    {
        $this->checkLock();

        $currentUser = Auth::user();
        if (!$currentUser->isAdminKabupaten()) {
            abort(403, 'Hanya Admin Kabupaten/Kota yang dapat menghapus Desa/Kelurahan.');
        }

        if ($desa->tingkat !== 'desa') {
            abort(400, 'Wilayah yang dipilih bukan tingkat desa.');
        }

        $reasons = [];
        $tpsCount = $desa->tps()->count();
        if ($tpsCount > 0) {
            $reasons[] = "masih menaungi {$tpsCount} TPS";
        }
        if (Household::where('desa_id', $desa->id)->exists()) {
            $reasons[] = 'memiliki data pemetaan keluarga / kunjungan relawan';
        }
        if (User::where('wilayah_id', $desa->id)->exists()) {
            $reasons[] = 'memiliki akun Operator DPRa atau relawan terdaftar';
        }

        if (!empty($reasons)) {
            return back()->with('error', "Desa {$desa->nama} tidak dapat dihapus karena " . implode(', ', $reasons) . '. Bersihkan data terkait terlebih dahulu.');
        }

        $nama = $desa->nama;
        $desa->delete();

        return back()->with('success', "Desa {$nama} berhasil dihapus.");
    }

    /**
     * Tambah / Perbarui Data TPS
     */
    public function storeTps(StoreTpsRequest $request)
    {
        $this->checkLock();

        $dptL = (int) $request->input('dpt_l', 0);
        $dptP = (int) $request->input('dpt_p', 0);

        MasterTps::updateOrCreate(
            [
                'desa_id' => $request->desa_id,
                'nomor_tps' => $request->nomor_tps,
            ],
            [
                'dpt_l' => $dptL,
                'dpt_p' => $dptP,
                'total_dpt' => $dptL + $dptP,
                'latitude' => $request->latitude,
                'longitude' => $request->longitude,
            ]
        );

        return back()->with('success', 'Data TPS berhasil disimpan.');
    }

    /**
     * Update Spesifik Data TPS
     */
    public function updateTps(Request $request, MasterTps $tps)
    {
        $this->checkLock();

        $request->validate([
            'nomor_tps' => 'required|integer|min:1|unique:master_tps,nomor_tps,' . $tps->id . ',id,desa_id,' . $tps->desa_id,
            'dpt_l' => 'nullable|integer|min:0',
            'dpt_p' => 'nullable|integer|min:0',
            'latitude' => 'nullable|numeric|between:-8.25,-7.70',
            'longitude' => 'nullable|numeric|between:113.60,114.05',
        ], [
            'nomor_tps.unique' => 'Nomor TPS ini sudah terdaftar di desa yang bersangkutan.',
            'latitude.between' => 'Titik koordinat lintang berada di luar jangkauan Kabupaten Bondowoso (-8.25 s.d -7.70).',
            'longitude.between' => 'Titik koordinat bujur berada di luar jangkauan Kabupaten Bondowoso (113.60 s.d 114.05).',
        ]);

        $dptL = (int) $request->input('dpt_l', 0);
        $dptP = (int) $request->input('dpt_p', 0);

        $tps->update([
            'nomor_tps' => $request->nomor_tps,
            'dpt_l' => $dptL,
            'dpt_p' => $dptP,
            'total_dpt' => $dptL + $dptP,
            'latitude' => $request->latitude,
            'longitude' => $request->longitude,
        ]);

        return back()->with('success', "Data TPS {$tps->nomor_tps} berhasil diperbarui.");
    }

    /**
     * Hapus TPS (Guarded Delete)
     */
    public function destroyTps(MasterTps $tps)
    {
        $this->checkLock();

        $currentUser = Auth::user();
        if (!$currentUser->isAdminKabupaten()) {
            abort(403, 'Hanya Admin Kabupaten/Kota yang berhak menghapus data TPS.');
        }

        $reasons = [];
        if (User::where('tps_id', $tps->id)->exists()) {
            $reasons[] = 'memiliki akun Saksi yang ditugaskan';
        }
        if (CheckinSaksi::where('tps_id', $tps->id)->exists()) {
            $reasons[] = 'memiliki catatan check-in saksi';
        }
        if (HasilTps::where('tps_id', $tps->id)->exists()) {
            $reasons[] = 'memiliki data formulir C1 Plano / perolehan suara';
        }
        if (Pemilih::where('tps_id', $tps->id)->exists()) {
            $reasons[] = 'memiliki data pemilih terdaftar';
        }

        if (!empty($reasons)) {
            return back()->with('error', "TPS {$tps->nomor_tps} tidak dapat dihapus karena " . implode(', ', $reasons) . '. Hapus atau kosongkan dependensi suara/saksi terlebih dahulu.');
        }

        $nomor = $tps->nomor_tps;
        $tps->delete();

        return back()->with('success', "TPS {$nomor} berhasil dihapus.");
    }

    /**
     * Data Lengkap Teritori & TPS untuk Export Excel
     */
    public function exportData(Request $request)
    {
        $user = Auth::user();
        if (!$user->isAdminKabupaten() && !$user->isAdminDpc()) {
            abort(403, 'Akses ekspor ditolak.');
        }

        $query = MasterTps::query()
            ->with([
                'desa.parent.dapil',
                'saksiUtama:id,name,phone_number,tps_id'
            ]);

        $curKecId = $user->kecamatan_id ?? $user->wilayah_id;
        if ($user->isAdminDpc() && $curKecId) {
            $query->whereHas('desa', function ($q) use ($curKecId) {
                $q->where('parent_id', $curKecId);
            });
        }

        $tpsRecords = $query->orderBy('desa_id')->orderBy('nomor_tps')->get();

        $rows = $tpsRecords->map(function ($tps, $idx) {
            $desa = $tps->desa;
            $kecamatan = $desa?->parent;
            $dapil = $kecamatan?->dapil;

            return [
                'no' => $idx + 1,
                'dapil' => $dapil?->nama ?? '-',
                'kecamatan_id' => $kecamatan?->id ?? '-',
                'kecamatan_nama' => $kecamatan?->nama ?? '-',
                'desa_id' => $desa?->id ?? '-',
                'desa_nama' => $desa?->nama ?? '-',
                'nomor_tps' => $tps->nomor_tps,
                'dpt_l' => $tps->dpt_l,
                'dpt_p' => $tps->dpt_p,
                'total_dpt' => $tps->total_dpt,
                'latitude' => $tps->latitude,
                'longitude' => $tps->longitude,
                'saksi_nama' => $tps->saksiUtama?->name ?? 'Belum Ada Saksi',
                'saksi_phone' => $tps->saksiUtama?->phone_number ?? '-',
            ];
        });

        return response()->json([
            'exported_at' => now()->toIso8601String(),
            'total' => $rows->count(),
            'data' => $rows,
        ]);
    }

    /**
     * Import Batch Terpadu (Kecamatan -> Desa -> TPS)
     */
    public function importBatch(ImportWilayahRequest $request)
    {
        $this->checkLock();

        $rows = $request->rows;
        $createdDesaCount = 0;
        $processedTpsCount = 0;
        $errors = [];
        $processedTpsKeys = [];

        // Preload seluruh kecamatan untuk mencocokkan nama / kode
        $allKecamatans = MasterWilayah::where('tingkat', 'kecamatan')->get();
        $kecamatanMap = [];
        foreach ($allKecamatans as $kec) {
            $cleanName = strtolower(trim(str_ireplace(['kecamatan', 'kec.', 'kec'], '', $kec->nama)));
            $kecamatanMap[$cleanName] = $kec;
            $kecamatanMap[strtolower($kec->id)] = $kec;
        }

        DB::beginTransaction();
        try {
            foreach ($rows as $index => $row) {
                $rowNum = $index + 1;
                $rawKec = trim($row['kecamatan'] ?? '');
                $rawDesa = trim($row['desa'] ?? '');
                $nomorTps = (int) ($row['nomor_tps'] ?? 0);
                $dptL = (int) ($row['dpt_l'] ?? 0);
                $dptP = (int) ($row['dpt_p'] ?? 0);
                $lat = !empty($row['latitude']) ? (float) $row['latitude'] : null;
                $lng = !empty($row['longitude']) ? (float) $row['longitude'] : null;

                // 1. Cari Kecamatan
                $cleanKec = strtolower(trim(str_ireplace(['kecamatan', 'kec.', 'kec'], '', $rawKec)));
                $targetKec = $kecamatanMap[$cleanKec] ?? $kecamatanMap[strtolower($rawKec)] ?? null;

                if (!$targetKec) {
                    $errors[] = "Baris #{$rowNum}: Kecamatan '{$rawKec}' tidak ditemukan di sistem.";
                    continue;
                }

                // 2. Cari atau Buat Desa di bawah Kecamatan ini
                $cleanDesa = trim(str_ireplace(['desa', 'kelurahan', 'kel.', 'ds.'], '', $rawDesa));
                
                $desa = MasterWilayah::where('tingkat', 'desa')
                    ->where('parent_id', $targetKec->id)
                    ->where(function ($q) use ($rawDesa, $cleanDesa) {
                        $q->where('nama', 'LIKE', $rawDesa)
                          ->orWhere('nama', 'LIKE', "%{$cleanDesa}%");
                    })
                    ->first();

                if (!$desa) {
                    // Buat ID desa jika diisi dan valid, atau auto-generate
                    $customDesaId = trim($row['desa_id'] ?? '');
                    if (!empty($customDesaId) && !MasterWilayah::where('id', $customDesaId)->exists()) {
                        $newDesaId = $customDesaId;
                    } else {
                        $countDesa = MasterWilayah::where('parent_id', $targetKec->id)->count() + 1;
                        $seq = str_pad($countDesa, 4, '0', STR_PAD_LEFT);
                        $candidateId = "{$targetKec->id}.2{$seq}";
                        while (MasterWilayah::where('id', $candidateId)->exists()) {
                            $countDesa++;
                            $seq = str_pad($countDesa, 4, '0', STR_PAD_LEFT);
                            $candidateId = "{$targetKec->id}.2{$seq}";
                        }
                        $newDesaId = $candidateId;
                    }

                    $desa = MasterWilayah::create([
                        'id' => $newDesaId,
                        'nama' => ucwords(strtolower($cleanDesa)),
                        'tingkat' => 'desa',
                        'parent_id' => $targetKec->id,
                        'dapil_id' => $targetKec->dapil_id,
                    ]);
                    $createdDesaCount++;
                }

                // 3. Validasi Duplikasi TPS dalam file
                $tpsKey = "{$desa->id}_{$nomorTps}";
                if (in_array($tpsKey, $processedTpsKeys)) {
                    $errors[] = "Baris #{$rowNum}: TPS {$nomorTps} Desa {$desa->nama} tercatat ganda di dalam berkas impor.";
                    continue;
                }
                $processedTpsKeys[] = $tpsKey;

                // 4. Update or Create TPS
                MasterTps::updateOrCreate(
                    [
                        'desa_id' => $desa->id,
                        'nomor_tps' => $nomorTps,
                    ],
                    [
                        'dpt_l' => $dptL,
                        'dpt_p' => $dptP,
                        'total_dpt' => $dptL + $dptP,
                        'latitude' => $lat,
                        'longitude' => $lng,
                    ]
                );
                $processedTpsCount++;
            }

            if (!empty($errors)) {
                DB::rollBack();
                return back()->with([
                    'error' => 'Import dibatalkan karena ditemukan kesalahan data.',
                    'import_errors' => $errors,
                ]);
            }

            DB::commit();

            return back()->with('success', "Import berhasil! {$createdDesaCount} desa baru terdaftar dan {$processedTpsCount} TPS berhasil disimpan/disinkronkan.");
        } catch (\Exception $e) {
            DB::rollBack();
            return back()->with('error', 'Gagal memproses import data: ' . $e->getMessage());
        }
    }
}
