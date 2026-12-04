<?php

namespace App\Http\Controllers;

use App\Models\Household;
use App\Models\Kunjungan;
use App\Models\MasterDapil;
use App\Models\MasterWilayah;
use App\Models\Pemilih;
use App\Models\SequenceCounter;
use App\Services\HouseholdCodeGenerator;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class KunjunganController extends Controller
{
    public function index(Request $request)
    {
        $currentUser = Auth::user();

        // 1. Base Query Household dengan Territorial Role Scoping
        $baseQuery = Household::query();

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

        // 2. Filter Wilayah Bertingkat (Dapil -> Kecamatan -> Desa) & Pencarian Teks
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

        if ($request->filled('search')) {
            $search = trim($request->search);
            $baseQuery->where(function ($q) use ($search) {
                $q->where('kk_sementara', 'like', "%{$search}%")
                    ->orWhere('kepala_keluarga_alias', 'like', "%{$search}%")
                    ->orWhere('alamat_patokan', 'like', "%{$search}%")
                    ->orWhereHas('pemilih', fn($p) => $p->where('nama', 'like', "%{$search}%"));
            });
        }

        // 3. Query Paginasi dengan Selective Eager Loading (Cegah N+1 & Hemat Payload)
        $households = (clone $baseQuery)
            ->with([
                'desa:id,parent_id,nama,dapil_id',
                'desa.parent:id,nama,dapil_id',
                'relawan:id,name,role,wilayah_id',
                'relawan.wilayah:id,nama',
                'pemilih:id,household_id,nik_sementara,nama,jenis_kelamin,hubungan_keluarga,status_dukungan',
            ])
            ->withCount([
                'pemilih as pasti_count' => fn($q) => $q->where('status_dukungan', 'pasti'),
                'pemilih as potensial_count' => fn($q) => $q->where('status_dukungan', 'potensial'),
                'pemilih as ragu_count' => fn($q) => $q->where('status_dukungan', 'ragu'),
                'pemilih as menolak_count' => fn($q) => $q->where('status_dukungan', 'menolak'),
            ])
            ->orderByDesc('id')
            ->paginate(12)
            ->withQueryString();

        // 4. Konsolidasi Agregasi KPI Statistik Pemilih dalam 1 Query Tunggal (Optimal untuk Puluhan Ribu Baris)
        $pemilihStats = Pemilih::whereIn('household_id', (clone $baseQuery)->select('households.id'))
            ->selectRaw("
                COUNT(*) as total_pemilih,
                COALESCE(SUM(CASE WHEN status_dukungan = 'pasti' THEN 1 ELSE 0 END), 0) as total_pasti,
                COALESCE(SUM(CASE WHEN status_dukungan = 'potensial' THEN 1 ELSE 0 END), 0) as total_potensial,
                COALESCE(SUM(CASE WHEN status_dukungan = 'ragu' THEN 1 ELSE 0 END), 0) as total_ragu,
                COALESCE(SUM(CASE WHEN status_dukungan = 'menolak' THEN 1 ELSE 0 END), 0) as total_menolak
            ")
            ->first();

        // 5. Data Referensi Wilayah (Dapil, Kecamatan, Desa) Terisolasi Sesuai Peran
        $desaQuery = MasterWilayah::where('tingkat', 'desa')->orderBy('nama');
        $kecamatanQuery = MasterWilayah::where('tingkat', 'kecamatan')->orderBy('nama');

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
        } elseif ($currentUser->isOperatorDpra()) {
            $desaId = $currentUser->desa_id ?? $currentUser->wilayah_id;
            if ($desaId) {
                $desaQuery->where('id', $desaId);
                $parentKecId = MasterWilayah::where('id', $desaId)->value('parent_id');
                if ($parentKecId) {
                    $kecamatanQuery->where('id', $parentKecId);
                }
            }
        } elseif ($currentUser->isAdminDpc()) {
            $kecId = $currentUser->kecamatan_id ?? $currentUser->wilayah_id;
            if ($kecId) {
                $desaQuery->where('parent_id', $kecId);
                $kecamatanQuery->where('id', $kecId);
            }
        }

        $desaList = $desaQuery->get(['id', 'parent_id', 'nama', 'dapil_id']);
        $kecamatanList = $kecamatanQuery->get(['id', 'nama', 'dapil_id']);

        $dapilQuery = MasterDapil::orderBy('nomor_urut');
        if ($currentUser->isAdminDpc() || $currentUser->isOperatorDpra() || $currentUser->isRelawan()) {
            $allowedDapilIds = $kecamatanList->pluck('dapil_id')->filter()->unique();
            if ($allowedDapilIds->isNotEmpty()) {
                $dapilQuery->whereIn('id', $allowedDapilIds);
            }
        }
        $dapilList = $dapilQuery->get(['id', 'nama', 'nomor_urut']);

        return Inertia::render('Kunjungan/Index', [
            'households' => $households,
            'dapilList' => $dapilList,
            'kecamatanList' => $kecamatanList,
            'desaList' => $desaList,
            'userRole' => $currentUser->role,
            'filters' => [
                'dapil_id' => $request->dapil_id ?? '',
                'kecamatan_id' => $request->kecamatan_id ?? '',
                'desa_id' => $request->desa_id ?? '',
                'search' => $request->search ?? '',
            ],
            'stats' => [
                'total_keluarga' => $households->total(),
                'total_pemilih' => (int) ($pemilihStats->total_pemilih ?? 0),
                'total_pasti' => (int) ($pemilihStats->total_pasti ?? 0),
                'total_potensial' => (int) ($pemilihStats->total_potensial ?? 0),
                'total_ragu' => (int) ($pemilihStats->total_ragu ?? 0),
                'total_menolak' => (int) ($pemilihStats->total_menolak ?? 0),
            ],
        ]);
    }

    public function store(Request $request)
    {
        $currentUser = Auth::user();

        $request->validate([
            'desa_id' => 'required|exists:master_wilayah,id',
            'latitude' => 'required|numeric|between:-8.25,-7.70',
            'longitude' => 'required|numeric|between:113.60,114.05',
            'kepala_keluarga_alias' => 'nullable|string|max:100',
            'rt' => 'nullable|string|max:10',
            'rw' => 'nullable|string|max:10',
            'alamat_patokan' => 'nullable|string|max:255',
            'catatan' => 'nullable|string',
            'anggota' => 'required|array|min:1',
            'anggota.*.nama' => 'required|string|max:100',
            'anggota.*.jenis_kelamin' => 'required|in:L,P',
            'anggota.*.hubungan_keluarga' => 'required|in:kepala_keluarga,istri,anak,orang_tua,lainnya',
            'anggota.*.status_dukungan' => 'required|in:pasti,potensial,ragu,menolak,belum_terpetakan',
        ], [
            'latitude.between' => 'Titik koordinat GPS rumah berada di luar wilayah Kabupaten Bondowoso (-8.25 s.d -7.70).',
            'longitude.between' => 'Titik koordinat GPS rumah berada di luar wilayah Kabupaten Bondowoso (113.60 s.d 114.05).',
            'anggota.min' => 'Wajib mendaftarkan minimal 1 anggota keluarga yang memiliki hak pilih.',
        ]);

        // Validasi batasan penugasan desa
        if ($currentUser->isRelawan()) {
            $allowedDesaIds = $currentUser->getAssignedDesaIds();
            if (!empty($allowedDesaIds) && !in_array($request->desa_id, $allowedDesaIds)) {
                abort(403, 'Anda hanya berwenang mencatat kunjungan di desa/kelurahan wilayah penugasan Anda.');
            }
        } elseif ($currentUser->isOperatorDpra()) {
            $desId = $currentUser->desa_id ?? $currentUser->wilayah_id;
            if ($desId && $request->desa_id !== $desId) {
                abort(403, 'Anda hanya berwenang mencatat kunjungan di desa penugasan Anda.');
            }
        } elseif ($currentUser->isAdminDpc()) {
            $kecId = $currentUser->kecamatan_id ?? $currentUser->wilayah_id;
            $desaRecord = MasterWilayah::find($request->desa_id);
            if ($kecId && $desaRecord?->parent_id !== $kecId) {
                abort(403, 'Anda hanya berwenang mencatat kunjungan di desa dalam kecamatan Anda.');
            }
        }

        return DB::transaction(function () use ($request, $currentUser) {
            // 1. Generate KK Sementara Atomik via HouseholdCodeGenerator
            $kkData = HouseholdCodeGenerator::generateKk($request->desa_id);
            $kkCode = $kkData['code'];
            $counterVal = $kkData['counter'];

            // 2. Buat Record Household (Unit Rumah Tangga)
            $household = Household::create([
                'kk_sementara' => $kkCode,
                'desa_id' => $request->desa_id,
                'rt' => $request->rt,
                'rw' => $request->rw,
                'alamat_patokan' => $request->alamat_patokan,
                'kepala_keluarga_alias' => $request->kepala_keluarga_alias,
                'latitude' => $request->latitude,
                'longitude' => $request->longitude,
                'relawan_id' => $currentUser->id,
            ]);

            // 3. Catat Riwayat Kunjungan
            Kunjungan::create([
                'relawan_id' => $currentUser->id,
                'household_id' => $household->id,
                'latitude_checkin' => $request->latitude,
                'longitude_checkin' => $request->longitude,
                'waktu_kunjungan' => now(),
                'catatan' => $request->catatan,
            ]);

            // 4. Tambahkan Anggota Keluarga dengan NIK Sementara Atomik
            foreach ($request->anggota as $index => $item) {
                $nikIndex = $index + 1;
                $nikCode = HouseholdCodeGenerator::generateNik($request->desa_id, $counterVal, $nikIndex);

                Pemilih::create([
                    'household_id' => $household->id,
                    'nik_sementara' => $nikCode,
                    'nama' => $item['nama'],
                    'jenis_kelamin' => $item['jenis_kelamin'],
                    'hubungan_keluarga' => $item['hubungan_keluarga'],
                    'status_dukungan' => $item['status_dukungan'],
                ]);
            }

            return back()->with('success', "Data kunjungan dan keluarga {$kkCode} berhasil disimpan.");
        });
    }

    public function update(Request $request, Household $household)
    {
        $currentUser = Auth::user();

        // Validasi Otorisasi: Relawan hanya dapat mengedit KK miliknya/wilayahnya
        if ($currentUser->isRelawan()) {
            if ($household->relawan_id !== $currentUser->id && $household->desa_id !== $currentUser->wilayah_id) {
                abort(403, 'Anda hanya dapat memperbarui data keluarga yang Anda catat.');
            }
        } elseif ($currentUser->isAdminDpc()) {
            $kecamatanId = $household->desa?->parent_id;
            if ($currentUser->wilayah_id && $kecamatanId && $kecamatanId !== $currentUser->wilayah_id) {
                abort(403, 'Anda hanya dapat memperbarui data keluarga di kecamatan Anda.');
            }
        } elseif ($currentUser->isOperatorDpra()) {
            if ($currentUser->wilayah_id && $household->desa_id !== $currentUser->wilayah_id) {
                abort(403, 'Anda hanya dapat memperbarui data keluarga di desa Anda.');
            }
        }

        $request->validate([
            'kepala_keluarga_alias' => 'nullable|string|max:100',
            'alamat_patokan' => 'nullable|string|max:255',
            'anggota' => 'required|array|min:1',
            'anggota.*.id' => 'nullable|integer',
            'anggota.*.nama' => 'required|string|max:100',
            'anggota.*.jenis_kelamin' => 'required|in:L,P',
            'anggota.*.hubungan_keluarga' => 'required|in:kepala_keluarga,istri,anak,orang_tua,lainnya',
            'anggota.*.status_dukungan' => 'required|in:pasti,potensial,ragu,menolak,belum_terpetakan',
        ], [
            'anggota.min' => 'Wajib mendaftarkan minimal 1 anggota keluarga yang memiliki hak pilih.',
            'anggota.*.nama.required' => 'Nama setiap anggota keluarga wajib diisi.',
        ]);

        return DB::transaction(function () use ($request, $household) {
            $household->update([
                'kepala_keluarga_alias' => $request->kepala_keluarga_alias,
                'alamat_patokan' => $request->alamat_patokan,
            ]);

            $existingMembers = $household->pemilih()->get()->keyBy('id');
            $keptIds = [];

            // Ekstrak counter dari KK Sementara (format: KK-35.11.xx.xxxx-00001)
            if (preg_match('/KK-(.+)-(\d+)/', $household->kk_sementara, $matches)) {
                $desaId = $matches[1];
                $counterVal = (int) $matches[2];
            } else {
                $desaId = $household->desa_id;
                $counterVal = $household->id;
            }

            $nextIndex = $household->pemilih()->count();

            foreach ($request->anggota as $item) {
                if (!empty($item['id']) && $existingMembers->has($item['id'])) {
                    $pemilih = $existingMembers->get($item['id']);
                    $pemilih->update([
                        'nama' => $item['nama'],
                        'jenis_kelamin' => $item['jenis_kelamin'],
                        'hubungan_keluarga' => $item['hubungan_keluarga'],
                        'status_dukungan' => $item['status_dukungan'],
                    ]);
                    $keptIds[] = $pemilih->id;
                } else {
                    $nextIndex++;
                    $nikCode = HouseholdCodeGenerator::generateNik($desaId, $counterVal, $nextIndex);
                    $newPemilih = Pemilih::create([
                        'household_id' => $household->id,
                        'nik_sementara' => $nikCode,
                        'nama' => $item['nama'],
                        'jenis_kelamin' => $item['jenis_kelamin'],
                        'hubungan_keluarga' => $item['hubungan_keluarga'],
                        'status_dukungan' => $item['status_dukungan'],
                    ]);
                    $keptIds[] = $newPemilih->id;
                }
            }

            // Hapus anggota yang dikeluarkan (jika ada)
            $household->pemilih()->whereNotIn('id', $keptIds)->delete();

            return back()->with('success', "Data anggota keluarga {$household->kk_sementara} berhasil diperbarui.");
        });
    }

    public function updateStatusDukungan(Request $request, Pemilih $pemilih)
    {
        $user = Auth::user();

        // Validasi batasan wilayah tugas relawan / admin DPC
        $pemilih->loadMissing('household.desa');
        if ($user->role === 'admin_dpc' && $user->wilayah_id) {
            $kecamatanId = $pemilih->household?->desa?->parent_id;
            if ($kecamatanId && $kecamatanId !== $user->wilayah_id) {
                abort(403, 'Anda hanya dapat memperbarui data pemilih di kecamatan Anda.');
            }
        } elseif (in_array($user->role, ['operator_dpra', 'relawan']) && $user->wilayah_id) {
            $desaId = $pemilih->household?->desa_id;
            $isCreator = $pemilih->household?->relawan_id === $user->id;
            if ($desaId && $desaId !== $user->wilayah_id && !$isCreator) {
                abort(403, 'Anda hanya dapat memperbarui status dukungan pemilih di wilayah tugas Anda.');
            }
        }

        $request->validate([
            'status_dukungan' => 'required|in:pasti,potensial,ragu,menolak,belum_terpetakan',
        ]);

        $pemilih->update([
            'status_dukungan' => $request->status_dukungan,
        ]);

        return back()->with('success', 'Status dukungan pemilih berhasil diperbarui.');
    }

    public function mapData()
    {
        // Cegah kebocoran data sensitif (NIK resmi/sementara, catatan aspirasi) ke endpoint publik geospasial
        $households = Household::with([
            'pemilih' => function ($query) {
                $query->select('id', 'household_id', 'nama', 'jenis_kelamin', 'status_dukungan');
            }
        ])->get(['id', 'kk_sementara', 'kepala_keluarga_alias', 'latitude', 'longitude', 'desa_id']);

        return response()->json($households);
    }
}
