<?php

namespace App\Http\Controllers;

use App\Models\CheckinSaksi;
use App\Models\HasilTps;
use App\Models\MasterDapil;
use App\Models\MasterTps;
use App\Models\MasterWilayah;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;

class MonitoringSaksiController extends Controller
{
    /**
     * Dashboard Pusat Kontrol & Monitoring Saksi Hari-H
     * (Log Absensi & Log Pengumpulan C1 per TPS)
     */
    public function index(Request $request)
    {
        $user = Auth::user();

        // Hanya Admin Kabupaten/Kota, Admin DPC, dan Operator DPRa yang berhak
        if (!$user->isAdminKabupaten() && !$user->isAdminDpc() && !$user->isOperatorDpra()) {
            abort(403, 'Anda tidak memiliki hak akses untuk membuka Pusat Kontrol Saksi.');
        }

        $activeTab = $request->input('tab', 'absensi'); // 'absensi' atau 'c1'

        // 1. Base Query TPS dengan Territorial Scoping
        $tpsQuery = MasterTps::query()
            ->with([
                'desa.parent',
                'saksiUtama:id,name,phone_number,tps_id,is_active',
                'latestCheckin',
                'hasil:id,tps_id,saksi_id,suara_sah,suara_tidak_sah,total_pengguna_hak_pilih,status,foto_c1_url,catatan_verifikasi,updated_at',
            ]);

        // Territorial Scoping Berjenjang
        $curKecId = $user->kecamatan_id ?? $user->wilayah_id;
        $curDesaId = $user->desa_id ?? $user->wilayah_id;

        if ($user->isAdminDpc() && $curKecId) {
            $tpsQuery->whereHas('desa', function ($q) use ($curKecId) {
                $q->where('parent_id', $curKecId);
            });
        } elseif ($user->isOperatorDpra() && $curDesaId) {
            $tpsQuery->where('desa_id', $curDesaId);
        }

        // 2. Base Query untuk kalkulasi KPI Ringkasan
        $kpiBaseQuery = clone $tpsQuery;

        // Terapkan filter wilayah tambahan jika diisi
        if ($request->filled('dapil_id') && $user->isAdminKabupaten()) {
            $dapilId = $request->dapil_id;
            $tpsQuery->whereHas('desa', function ($q) use ($dapilId) {
                $q->where('dapil_id', $dapilId);
            });
            $kpiBaseQuery->whereHas('desa', function ($q) use ($dapilId) {
                $q->where('dapil_id', $dapilId);
            });
        }

        if ($request->filled('kecamatan_id') && $user->isAdminKabupaten()) {
            $kecId = $request->kecamatan_id;
            $tpsQuery->whereHas('desa', function ($q) use ($kecId) {
                $q->where('parent_id', $kecId);
            });
            $kpiBaseQuery->whereHas('desa', function ($q) use ($kecId) {
                $q->where('parent_id', $kecId);
            });
        }

        if ($request->filled('desa_id') && ($user->isAdminKabupaten() || $user->isAdminDpc())) {
            $desId = $request->desa_id;
            $tpsQuery->where('desa_id', $desId);
            $kpiBaseQuery->where('desa_id', $desId);
        }

        // 3. Hitung Agregasi Statistik Real-time
        $totalTps = (clone $kpiBaseQuery)->count();
        $totalDpt = (clone $kpiBaseQuery)->sum('total_dpt');
        $saksiTerisi = (clone $kpiBaseQuery)->whereHas('saksiUtama')->count();
        $saksiKosong = max(0, $totalTps - $saksiTerisi);

        // Kehadiran (Fase Pagi)
        $totalHadir = (clone $kpiBaseQuery)->whereHas('latestCheckin')->count();
        $totalBelumHadir = max(0, $totalTps - $totalHadir);
        $persenHadir = $totalTps > 0 ? round(($totalHadir / $totalTps) * 100, 1) : 0;

        // Pengumpulan C1 (Fase Sore)
        $c1Terverifikasi = (clone $kpiBaseQuery)->whereHas('hasil', fn($q) => $q->where('status', 'terverifikasi'))->count();
        $c1Dikirim = (clone $kpiBaseQuery)->whereHas('hasil', fn($q) => $q->where('status', 'dikirim'))->count();
        $c1Ditolak = (clone $kpiBaseQuery)->whereHas('hasil', fn($q) => $q->where('status', 'ditolak'))->count();
        $c1Draft = (clone $kpiBaseQuery)->whereHas('hasil', fn($q) => $q->where('status', 'draft'))->count();
        $c1BelumKirim = (clone $kpiBaseQuery)->whereDoesntHave('hasil')->count();
        $persenC1Terverifikasi = $totalTps > 0 ? round(($c1Terverifikasi / $totalTps) * 100, 1) : 0;

        // 4. Filter Khusus Daftar Data (Search & Status)
        if ($request->filled('search')) {
            $search = trim($request->search);
            $tpsQuery->where(function ($q) use ($search) {
                $q->where('nomor_tps', 'like', "%{$search}%")
                    ->orWhereHas('saksiUtama', function ($sq) use ($search) {
                        $sq->where('name', 'like', "%{$search}%")
                            ->orWhere('phone_number', 'like', "%{$search}%");
                    })
                    ->orWhereHas('desa', function ($dq) use ($search) {
                        $dq->where('nama', 'like', "%{$search}%");
                    });
            });
        }

        // Filter status kehadiran (Tab Absensi)
        if ($request->filled('status_kehadiran')) {
            if ($request->status_kehadiran === 'hadir') {
                $tpsQuery->whereHas('latestCheckin');
            } elseif ($request->status_kehadiran === 'belum_hadir') {
                $tpsQuery->whereDoesntHave('latestCheckin');
            } elseif ($request->status_kehadiran === 'saksi_kosong') {
                $tpsQuery->whereDoesntHave('saksiUtama');
            }
        }

        // Filter status C1 (Tab C1)
        if ($request->filled('status_c1')) {
            $stC1 = $request->status_c1;
            if ($stC1 === 'belum_kirim') {
                $tpsQuery->whereDoesntHave('hasil');
            } elseif (in_array($stC1, ['draft', 'dikirim', 'ditolak', 'terverifikasi'])) {
                $tpsQuery->whereHas('hasil', fn($q) => $q->where('status', $stC1));
            }
        }

        // 5. Sorting & Pagination
        $tpsList = $tpsQuery
            ->join('master_wilayah as d', 'master_tps.desa_id', '=', 'd.id')
            ->orderBy('d.parent_id')
            ->orderBy('d.nama')
            ->orderBy('master_tps.nomor_tps')
            ->select('master_tps.*')
            ->paginate(15)
            ->withQueryString();

        // 6. Master Wilayah untuk Filter Dropdown Bertingkat
        $dapilList = MasterDapil::orderBy('nomor_urut')->get(['id', 'nama', 'nomor_urut']);

        $kecamatanQuery = MasterWilayah::where('tingkat', 'kecamatan')->orderBy('nama');
        if ($user->isAdminDpc() && $curKecId) {
            $kecamatanQuery->where('id', $curKecId);
        }
        $kecamatanList = $kecamatanQuery->get(['id', 'nama', 'dapil_id']);

        $desaQuery = MasterWilayah::where('tingkat', 'desa')->orderBy('nama');
        if ($user->isAdminDpc() && $curKecId) {
            $desaQuery->where('parent_id', $curKecId);
        } elseif ($user->isOperatorDpra() && $curDesaId) {
            $desaQuery->where('id', $curDesaId);
        }
        $desaList = $desaQuery->get(['id', 'nama', 'parent_id', 'dapil_id']);

        return Inertia::render('Monitoring/Saksi', [
            'tpsList' => $tpsList,
            'dapilList' => $dapilList,
            'kecamatanList' => $kecamatanList,
            'desaList' => $desaList,
            'activeTab' => $activeTab,
            'filters' => $request->only([
                'tab',
                'dapil_id',
                'kecamatan_id',
                'desa_id',
                'status_kehadiran',
                'status_c1',
                'search',
            ]),
            'stats' => [
                'total_tps' => $totalTps,
                'total_dpt' => $totalDpt,
                'saksi_terisi' => $saksiTerisi,
                'saksi_kosong' => $saksiKosong,
                'total_hadir' => $totalHadir,
                'total_belum_hadir' => $totalBelumHadir,
                'persen_hadir' => $persenHadir,
                'c1_terverifikasi' => $c1Terverifikasi,
                'c1_dikirim' => $c1Dikirim,
                'c1_ditolak' => $c1Ditolak,
                'c1_draft' => $c1Draft,
                'c1_belum_kirim' => $c1BelumKirim,
                'persen_c1_terverifikasi' => $persenC1Terverifikasi,
            ],
            'userRole' => $user->role,
        ]);
    }
}
