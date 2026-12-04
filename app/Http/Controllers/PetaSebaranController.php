<?php

namespace App\Http\Controllers;

use App\Models\Household;
use App\Models\MasterDapil;
use App\Models\MasterWilayah;
use App\Models\Pemilih;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;

class PetaSebaranController extends Controller
{
    /**
     * Tampilkan Halaman Utama Peta Sebaran Suara & Geospasial Pemilih
     */
    public function index(Request $request)
    {
        $currentUser = Auth::user();

        // 1. Base Query Household yang memiliki titik koordinat GPS
        $baseQuery = Household::query()
            ->whereNotNull('latitude')
            ->whereNotNull('longitude');

        // 2. Terapkan Batasan Wilayah Berdasarkan Hierarki Peran
        if ($currentUser->isRelawan()) {
            $allowedDesaIds = $currentUser->getAssignedDesaIds();
            $baseQuery->where(function ($q) use ($currentUser, $allowedDesaIds) {
                $q->where('relawan_id', $currentUser->id);
                if (!empty($allowedDesaIds)) {
                    $q->orWhereIn('desa_id', $allowedDesaIds);
                }
            });
        } elseif ($currentUser->isAdminDpc()) {
            $kecId = $currentUser->kecamatan_id ?? $currentUser->wilayah_id;
            if ($kecId) {
                $baseQuery->whereHas('desa', fn($d) => $d->where('parent_id', $kecId));
            }
        } elseif ($currentUser->isOperatorDpra()) {
            $desaId = $currentUser->desa_id ?? $currentUser->wilayah_id;
            if ($desaId) {
                $baseQuery->where('desa_id', $desaId);
            }
        }

        // 3. Filter Request Pengguna (Dapil, Kecamatan, Desa, Status Dukungan, Pencarian)
        if ($request->filled('dapil_id')) {
            $dapilId = $request->dapil_id;
            $baseQuery->whereHas('desa', fn($d) => $d->where('dapil_id', $dapilId));
        }

        if ($request->filled('kecamatan_id')) {
            $kecId = $request->kecamatan_id;
            $baseQuery->whereHas('desa', fn($d) => $d->where('parent_id', $kecId));
        }

        if ($request->filled('desa_id')) {
            $baseQuery->where('desa_id', $request->desa_id);
        }

        if ($request->filled('status_dukungan') && $request->status_dukungan !== 'all') {
            $status = $request->status_dukungan;
            $baseQuery->whereHas('pemilih', fn($p) => $p->where('status_dukungan', $status));
        }

        if ($request->filled('search')) {
            $search = trim($request->search);
            $baseQuery->where(function ($q) use ($search) {
                $q->where('kk_sementara', 'like', "%{$search}%")
                  ->orWhere('kepala_keluarga_alias', 'like', "%{$search}%")
                  ->orWhere('alamat_patokan', 'like', "%{$search}%")
                  ->orWhereHas('pemilih', fn($p) => $p->where('nama', 'like', "%{$search}%"));
            });
        }

        // 4. Ambil Data Titik Peta dengan Selective Columns (Hemat Payload)
        $households = (clone $baseQuery)
            ->with([
                'desa' => function ($d) {
                    $d->select('id', 'parent_id', 'tingkat', 'nama', 'dapil_id')
                      ->with(['parent' => fn($p) => $p->select('id', 'nama', 'dapil_id')]);
                },
                'pemilih' => function ($p) {
                    $p->select('id', 'household_id', 'nama', 'jenis_kelamin', 'hubungan_keluarga', 'status_dukungan');
                },
            ])
            ->get([
                'id',
                'kk_sementara',
                'desa_id',
                'rt',
                'rw',
                'alamat_patokan',
                'kepala_keluarga_alias',
                'latitude',
                'longitude',
            ]);

        // 5. Konsolidasi Statistik Ringkasan Sebaran dalam 1 Query Tunggal (Ganti 6 Query whereIn)
        $pemilihStats = Pemilih::whereIn('household_id', (clone $baseQuery)->select('households.id'))
            ->selectRaw("
                COUNT(*) as total_pemilih,
                COALESCE(SUM(CASE WHEN status_dukungan = 'pasti' THEN 1 ELSE 0 END), 0) as pasti,
                COALESCE(SUM(CASE WHEN status_dukungan = 'potensial' THEN 1 ELSE 0 END), 0) as potensial,
                COALESCE(SUM(CASE WHEN status_dukungan = 'ragu' THEN 1 ELSE 0 END), 0) as ragu,
                COALESCE(SUM(CASE WHEN status_dukungan = 'menolak' THEN 1 ELSE 0 END), 0) as menolak,
                COALESCE(SUM(CASE WHEN status_dukungan = 'belum_terpetakan' THEN 1 ELSE 0 END), 0) as belum_terpetakan
            ")
            ->first();

        $stats = [
            'total_rumah' => $households->count(),
            'total_pemilih' => (int) ($pemilihStats->total_pemilih ?? 0),
            'pasti' => (int) ($pemilihStats->pasti ?? 0),
            'potensial' => (int) ($pemilihStats->potensial ?? 0),
            'ragu' => (int) ($pemilihStats->ragu ?? 0),
            'menolak' => (int) ($pemilihStats->menolak ?? 0),
            'belum_terpetakan' => (int) ($pemilihStats->belum_terpetakan ?? 0),
        ];

        // 6. Data Referensi Wilayah untuk Filter Dropdown (Terisolasi Sesuai Peran)
        $kecamatanQuery = MasterWilayah::where('tingkat', 'kecamatan')->orderBy('nama');
        $desaQuery = MasterWilayah::where('tingkat', 'desa')->orderBy('nama');

        if ($currentUser->isRelawan()) {
            $allowedDesaIds = $currentUser->getAssignedDesaIds();
            if (!empty($allowedDesaIds)) {
                $desaQuery->whereIn('id', $allowedDesaIds);
                $allowedKecIds = MasterWilayah::whereIn('id', $allowedDesaIds)->pluck('parent_id')->filter()->unique();
                $kecamatanQuery->whereIn('id', $allowedKecIds);
            } elseif ($currentUser->kecamatan_id) {
                $desaQuery->where('parent_id', $currentUser->kecamatan_id);
                $kecamatanQuery->where('id', $currentUser->kecamatan_id);
            }
        } elseif ($currentUser->isAdminDpc()) {
            $userKecId = $currentUser->kecamatan_id ?? $currentUser->wilayah_id;
            if ($userKecId) {
                $kecamatanQuery->where('id', $userKecId);
                $desaQuery->where('parent_id', $userKecId);
            }
        } elseif ($currentUser->isOperatorDpra()) {
            $userDesaId = $currentUser->desa_id ?? $currentUser->wilayah_id;
            if ($userDesaId) {
                $desaQuery->where('id', $userDesaId);
                $parentKecId = MasterWilayah::where('id', $userDesaId)->value('parent_id');
                if ($parentKecId) {
                    $kecamatanQuery->where('id', $parentKecId);
                }
            }
        }

        $kecamatanList = $kecamatanQuery->get(['id', 'nama', 'dapil_id']);
        $desaList = $desaQuery->get(['id', 'parent_id', 'nama', 'dapil_id']);

        $dapilQuery = MasterDapil::orderBy('nomor_urut');
        if ($currentUser->isAdminDpc() || $currentUser->isOperatorDpra() || $currentUser->isRelawan()) {
            $allowedDapilIds = $kecamatanList->pluck('dapil_id')->filter()->unique();
            if ($allowedDapilIds->isNotEmpty()) {
                $dapilQuery->whereIn('id', $allowedDapilIds);
            }
        }
        $dapilList = $dapilQuery->get(['id', 'nama', 'nomor_urut', 'alokasi_kursi']);

        // 7. Pemetaan Kecamatan -> Dapil untuk Mewarnai Poligon Batas Wilayah secara Dinamis
        $boundaryDapilMap = MasterWilayah::where('tingkat', 'kecamatan')
            ->with('dapil:id,nama,nomor_urut')
            ->get(['id', 'nama', 'dapil_id'])
            ->map(function ($k) {
                return [
                    'kecamatan_id' => $k->id,
                    'nama' => $k->nama,
                    'key' => strtolower(preg_replace('/[^a-zA-Z0-9]/', '', $k->nama)),
                    'dapil_id' => $k->dapil_id,
                    'dapil_nama' => $k->dapil?->nama ?? '',
                    'dapil_nomor' => $k->dapil?->nomor_urut ?? 0,
                ];
            })
            ->values();

        return Inertia::render('Peta/Index', [
            'households' => $households,
            'stats' => $stats,
            'dapilList' => $dapilList,
            'kecamatanList' => $kecamatanList,
            'desaList' => $desaList,
            'boundaryDapilMap' => $boundaryDapilMap,
            'filters' => [
                'dapil_id' => $request->dapil_id ?? '',
                'kecamatan_id' => $request->kecamatan_id ?? '',
                'desa_id' => $request->desa_id ?? '',
                'status_dukungan' => $request->status_dukungan ?? 'all',
                'search' => $request->search ?? '',
            ],
            'userRole' => $currentUser->role,
        ]);
    }
}
