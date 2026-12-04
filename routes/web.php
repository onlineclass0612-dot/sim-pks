<?php

use App\Http\Controllers\DashboardController;
use App\Http\Controllers\MasterPartaiController;
use App\Http\Controllers\MasterWilayahController;
use App\Http\Controllers\ProfileController;
use App\Http\Controllers\QuickCountController;
use App\Http\Controllers\SetupController;
use App\Http\Controllers\UserController;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

// 1. Aktivasi Pertama Kali (/setup)
Route::get('/setup', [SetupController::class, 'show'])->name('setup.index');
Route::post('/setup', [SetupController::class, 'store'])->name('setup.store');

// 2. Beranda Utama (Redirect sesuai status login & role)
Route::get('/', function () {
    if (Auth::check()) {
        $user = Auth::user();
        if ($user->isSaksi()) {
            return redirect()->route('qc.input');
        }
        if ($user->isRelawan()) {
            return redirect()->route('kunjungan.index');
        }
        return redirect()->route('dashboard');
    }
    return redirect()->route('login');
});

// 3. Rute Dalam Login (Umum)
Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('/dashboard', [DashboardController::class, 'index'])->name('dashboard');

    Route::get('/profile', [ProfileController::class, 'edit'])->name('profile.edit');
    Route::patch('/profile', [ProfileController::class, 'update'])->name('profile.update');
    Route::delete('/profile', [ProfileController::class, 'destroy'])->name('profile.destroy');

    // Ganti PIN / Kata Sandi dialihkan ke Halaman Profil
    Route::get('/ganti-pin', function () {
        return redirect()->route('profile.edit');
    })->name('pin.change');

    // Quick Count & Operasional Lapangan (Input C1, Check-in, & Store dikunci khusus Saksi di QuickCountController)
    Route::get('/qc/input', [QuickCountController::class, 'inputC1'])->name('qc.input');
    Route::post('/qc/checkin', [QuickCountController::class, 'checkin'])->name('qc.checkin');
    Route::post('/qc/store', [QuickCountController::class, 'storeC1'])->name('qc.store');
    Route::get('/qc/live', [QuickCountController::class, 'liveDashboard'])->name('qc.live');
    Route::get('/api/qc/realtime', [QuickCountController::class, 'realtimeApi'])->name('api.qc.realtime');
    // Verifikasi C1 Plano (Hanya Admin Kabupaten/Kota, Admin DPC, & Operator DPRa)
    Route::middleware('role:admin_dpk,admin_dpc,operator_dpra')->group(function () {
        Route::get('/qc/verifikasi', [QuickCountController::class, 'verifikasiIndex'])->name('qc.verifikasi');
        Route::post('/qc/verifikasi/{hasilTps}', [QuickCountController::class, 'verifikasiAction'])->name('qc.verifikasi.action');
        Route::get('/monitoring/saksi', [App\Http\Controllers\MonitoringSaksiController::class, 'index'])->name('monitoring.saksi');
    });

    // Simulasi Sainte-Laguë & Analisis Kursi DPRD Bondowoso
    Route::get('/simulasi-kursi', [App\Http\Controllers\SimulasiKursiController::class, 'index'])->name('simulasi.index');

    // Modul Kunjungan Relawan & Household Mapping
    Route::get('/kunjungan', [App\Http\Controllers\KunjunganController::class, 'index'])->name('kunjungan.index');
    Route::post('/kunjungan', [App\Http\Controllers\KunjunganController::class, 'store'])->name('kunjungan.store');
    Route::put('/kunjungan/{household}', [App\Http\Controllers\KunjunganController::class, 'update'])->name('kunjungan.update');
    Route::patch('/pemilih/{pemilih}/status', [App\Http\Controllers\KunjunganController::class, 'updateStatusDukungan'])->name('pemilih.status.update');
    Route::get('/api/peta/households', [App\Http\Controllers\KunjunganController::class, 'mapData'])->name('peta.households');
    Route::get('/peta-sebaran', [App\Http\Controllers\PetaSebaranController::class, 'index'])->name('peta.index');

    // 4. Modul Master Data (Wilayah & Partai: Admin Kabupaten & Admin DPC)
    Route::middleware('role:admin_dpk,admin_dpc')->prefix('master')->name('master.')->group(function () {
        Route::get('/wilayah', [MasterWilayahController::class, 'index'])->name('wilayah.index');
        Route::get('/wilayah/export-data', [MasterWilayahController::class, 'exportData'])->name('wilayah.export');
        Route::post('/tps', [MasterWilayahController::class, 'storeTps'])->name('tps.store');
        Route::get('/partai', [MasterPartaiController::class, 'index'])->name('partai.index');
        Route::post('/partai', [MasterPartaiController::class, 'store'])->name('partai.store');
    });

    // 5. Manajemen Pengguna & Import/Export (Admin Kabupaten, Admin DPC, & Operator DPRa)
    Route::middleware('role:admin_dpk,admin_dpc,operator_dpra')->prefix('master')->name('master.')->group(function () {
        Route::get('/pengguna', [UserController::class, 'index'])->name('pengguna.index');
        Route::get('/pengguna/export', [UserController::class, 'exportData'])->name('pengguna.export');
        Route::post('/pengguna', [UserController::class, 'store'])->name('pengguna.store');
        Route::post('/pengguna/import', [UserController::class, 'importBatch'])->name('pengguna.import');
        Route::post('/pengguna/{user}/reset-pin', [UserController::class, 'resetPin'])->name('pengguna.reset-pin');
        Route::post('/pengguna/{user}/toggle-active', [UserController::class, 'toggleActive'])->name('pengguna.toggle-active');
    });

    // Pengelolaan Tingkat Dapil, Wilayah & Lock Data (Khusus Admin Kabupaten/Kota)
    Route::middleware('role:admin_dpk')->prefix('master')->name('master.')->group(function () {
        Route::post('/lock-toggle', [MasterWilayahController::class, 'toggleLockMasterData'])->name('wilayah.lock-toggle');
        Route::post('/dapil', [MasterWilayahController::class, 'storeDapil'])->name('dapil.store');
        Route::post('/dapil/{dapil}', [MasterWilayahController::class, 'updateDapil'])->name('dapil.update');
        Route::post('/kecamatan', [MasterWilayahController::class, 'storeKecamatan'])->name('kecamatan.store');
        Route::post('/kecamatan/{kecamatan}/update', [MasterWilayahController::class, 'updateKecamatan'])->name('kecamatan.update');
        Route::delete('/kecamatan/{kecamatan}', [MasterWilayahController::class, 'destroyKecamatan'])->name('kecamatan.destroy');
        Route::post('/kecamatan/{kecamatan}/assign-dapil', [MasterWilayahController::class, 'assignKecamatanDapil'])->name('kecamatan.assign-dapil');
        Route::post('/desa', [MasterWilayahController::class, 'storeDesa'])->name('desa.store');
        Route::post('/desa/{desa}/update', [MasterWilayahController::class, 'updateDesa'])->name('desa.update');
        Route::delete('/desa/{desa}', [MasterWilayahController::class, 'destroyDesa'])->name('desa.destroy');
        Route::post('/tps/{tps}/update', [MasterWilayahController::class, 'updateTps'])->name('tps.update');
        Route::delete('/tps/{tps}', [MasterWilayahController::class, 'destroyTps'])->name('tps.destroy');
        Route::post('/wilayah/import-batch', [MasterWilayahController::class, 'importBatch'])->name('wilayah.import');
    });

    // 5. Cadangan & Arsip Terenkripsi (Hanya Admin Kabupaten/Kota)
    Route::middleware('role:admin_dpk')->prefix('pengaturan')->group(function () {
        Route::get('/backup', [\App\Http\Controllers\BackupController::class, 'index'])->name('backup.index');
        Route::get('/backup/export', [\App\Http\Controllers\BackupController::class, 'exportData'])->name('backup.export');
        Route::post('/backup/simpan-arsip', [\App\Http\Controllers\BackupController::class, 'simpanArsipTerenkripsi'])->name('backup.simpan-arsip');
    });
});

require __DIR__.'/auth.php';
