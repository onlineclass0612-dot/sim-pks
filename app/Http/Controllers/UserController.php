<?php

namespace App\Http\Controllers;

use App\Models\MasterTps;
use App\Models\MasterWilayah;
use App\Models\User;
use App\Services\PhoneNumberNormalizer;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;

class UserController extends Controller
{
    public function index(Request $request)
    {
        $currentUser = Auth::user();

        $query = User::with(['kecamatan', 'desa', 'wilayah', 'tps.desa.parent']);

        // Isolasi wilayah untuk Admin DPC
        if ($currentUser->isAdminDpc()) {
            $kecamatanId = $currentUser->kecamatan_id ?? $currentUser->wilayah_id;
            $query->where(function ($q) use ($kecamatanId) {
                $q->where('kecamatan_id', $kecamatanId)
                    ->orWhere('wilayah_id', $kecamatanId)
                    ->orWhereHas('wilayah', function ($w) use ($kecamatanId) {
                        $w->where('parent_id', $kecamatanId);
                    })
                    ->orWhereHas('tps.desa', function ($t) use ($kecamatanId) {
                        $t->where('parent_id', $kecamatanId);
                    });
            })->whereIn('role', ['operator_dpra', 'relawan', 'saksi']);
        }

        // Isolasi wilayah untuk Operator DPRa (hanya Saksi dan Relawan di desanya)
        if ($currentUser->isOperatorDpra()) {
            $desaId = $currentUser->desa_id ?? $currentUser->wilayah_id;
            $query->where(function ($q) use ($desaId) {
                $q->where('desa_id', $desaId)
                    ->orWhere('wilayah_id', $desaId)
                    ->orWhereHas('tps', function ($t) use ($desaId) {
                        $t->where('desa_id', $desaId);
                    });
            })->whereIn('role', ['relawan', 'saksi']);
        }

        if ($request->filled('role')) {
            $query->where('role', $request->role);
        }

        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('phone_number', 'like', "%{$search}%");
            });
        }

        $users = $query->orderByDesc('id')->paginate(15)->withQueryString();

        // Pohon Wilayah Terstruktur (Kecamatan -> Desa -> TPS) untuk Chained Cascading Dropdown
        $desaUser = $currentUser->isOperatorDpra() ? MasterWilayah::find($currentUser->wilayah_id) : null;
        $parentKecId = $desaUser?->parent_id;

        $kecamatanTree = MasterWilayah::where('tingkat', 'kecamatan')
            ->when($currentUser->isAdminDpc(), function ($q) use ($currentUser) {
                $q->where('id', $currentUser->wilayah_id);
            })
            ->when($currentUser->isOperatorDpra(), function ($q) use ($parentKecId) {
                $q->where('id', $parentKecId);
            })
            ->with(['children' => function ($q) use ($currentUser) {
                $q->when($currentUser->isOperatorDpra(), function ($cq) use ($currentUser) {
                    $cq->where('id', $currentUser->wilayah_id);
                })
                ->orderBy('nama')->with(['tps' => function ($t) {
                    $t->orderBy('nomor_tps')->with(['saksi' => function ($s) {
                        $s->where('is_active', true)->select('id', 'name', 'tps_id');
                    }]);
                }]);
            }])
            ->orderBy('nama')
            ->get(['id', 'nama', 'dapil_id']);

        // Metrik Radar Keterisian Personil (Personnel Coverage Radar)
        if ($currentUser->isOperatorDpra()) {
            $desaId = $currentUser->wilayah_id;
            $totalTps = MasterTps::where('desa_id', $desaId)->count();
            $tpsTerisi = MasterTps::where('desa_id', $desaId)->whereHas('saksi', function ($q) {
                $q->where('is_active', true);
            })->count();
            $coverageSaksiPct = $totalTps > 0 ? round(($tpsTerisi / $totalTps) * 100, 1) : 0;

            $totalDesa = 1;
            $desaTerisiOperator = 1;
            $coverageOperatorPct = 100.0;

            $totalRelawan = User::where('role', 'relawan')->where('wilayah_id', $desaId)->where('is_active', true)->count();
            $totalSaksi = User::where('role', 'saksi')->whereHas('tps', fn($t) => $t->where('desa_id', $desaId))->where('is_active', true)->count();
            $kecamatanCoverage = [];
        } elseif ($currentUser->isAdminDpc()) {
            $kecamatanId = $currentUser->wilayah_id;
            $totalTps = MasterTps::whereHas('desa', fn($d) => $d->where('parent_id', $kecamatanId))->count();
            $tpsTerisi = MasterTps::whereHas('desa', fn($d) => $d->where('parent_id', $kecamatanId))
                ->whereHas('saksi', fn($q) => $q->where('is_active', true))
                ->count();
            $coverageSaksiPct = $totalTps > 0 ? round(($tpsTerisi / $totalTps) * 100, 1) : 0;

            $totalDesa = MasterWilayah::where('tingkat', 'desa')->where('parent_id', $kecamatanId)->count();
            $desaTerisiOperator = MasterWilayah::where('tingkat', 'desa')->where('parent_id', $kecamatanId)
                ->whereHas('users', fn($q) => $q->where('role', 'operator_dpra')->where('is_active', true))
                ->count();
            $coverageOperatorPct = $totalDesa > 0 ? round(($desaTerisiOperator / $totalDesa) * 100, 1) : 0;

            $totalRelawan = User::where('role', 'relawan')
                ->whereHas('wilayah', fn($w) => $w->where('parent_id', $kecamatanId))
                ->where('is_active', true)
                ->count();
            $totalSaksi = User::where('role', 'saksi')
                ->whereHas('tps.desa', fn($d) => $d->where('parent_id', $kecamatanId))
                ->where('is_active', true)
                ->count();
            $kecamatanCoverage = [];
        } else {
            // Admin Kabupaten
            $totalTps = MasterTps::count();
            $tpsTerisi = MasterTps::whereHas('saksi', function ($q) {
                $q->where('is_active', true);
            })->count();
            $coverageSaksiPct = $totalTps > 0 ? round(($tpsTerisi / $totalTps) * 100, 1) : 0;

            $totalDesa = MasterWilayah::where('tingkat', 'desa')->count();
            $desaTerisiOperator = MasterWilayah::where('tingkat', 'desa')
                ->whereHas('users', function ($q) {
                    $q->where('role', 'operator_dpra')->where('is_active', true);
                })->count();
            $coverageOperatorPct = $totalDesa > 0 ? round(($desaTerisiOperator / $totalDesa) * 100, 1) : 0;

            $totalRelawan = User::where('role', 'relawan')->where('is_active', true)->count();
            $totalSaksi = User::where('role', 'saksi')->where('is_active', true)->count();

            // Breakdown per Kecamatan untuk Radar Wilayah
            $kecamatanCoverage = MasterWilayah::where('tingkat', 'kecamatan')
                ->withCount(['tpsUnderKecamatan as total_tps'])
                ->withCount(['tpsUnderKecamatan as tps_terisi' => function ($q) {
                    $q->whereHas('saksi', function ($s) {
                        $s->where('is_active', true);
                    });
                }])
                ->withCount(['children as total_desa'])
                ->orderBy('nama')
                ->get(['id', 'nama', 'dapil_id'])
                ->map(function ($k) {
                    $k->coverage_pct = $k->total_tps > 0 ? round(($k->tps_terisi / $k->total_tps) * 100, 1) : 0;
                    return $k;
                });
        }

        return Inertia::render('Master/Pengguna', [
            'users' => $users,
            'filters' => $request->only(['role', 'search']),
            'kecamatanTree' => $kecamatanTree,
            'coverageStats' => [
                'total_tps' => $totalTps,
                'tps_terisi' => $tpsTerisi,
                'coverage_saksi_pct' => $coverageSaksiPct,
                'total_desa' => $totalDesa,
                'desa_terisi_operator' => $desaTerisiOperator,
                'coverage_operator_pct' => $coverageOperatorPct,
                'total_relawan' => $totalRelawan,
                'total_saksi' => $totalSaksi,
                'kecamatan_coverage' => $kecamatanCoverage,
            ],
            'newCredentials' => session('new_credentials'),
            'importSummary' => session('import_summary'),
            'importCredentials' => session('import_credentials'),
            'importErrors' => session('import_errors'),
        ]);
    }

    public function store(Request $request)
    {
        $currentUser = Auth::user();

        // Validasi hierarki wewenang pembuatan akun
        if (!$currentUser->isAdminKabupaten() && !$currentUser->isAdminDpc() && !$currentUser->isOperatorDpra()) {
            abort(403, 'Anda tidak memiliki hak untuk membuat akun pengguna.');
        }

        $allowedRoles = match (true) {
            $currentUser->isAdminKabupaten() => ['admin_dpk', 'admin_dpc', 'operator_dpra', 'saksi', 'relawan'],
            $currentUser->isAdminDpc() => ['operator_dpra', 'saksi', 'relawan'],
            $currentUser->isOperatorDpra() => ['saksi', 'relawan'],
            default => [],
        };

        if ($request->filled('phone_number')) {
            $normalized = PhoneNumberNormalizer::normalize($request->phone_number);
            if ($normalized) {
                $request->merge(['phone_number' => $normalized]);
            }
        }

        $request->validate([
            'name' => 'required|string|max:100',
            'phone_number' => ['required', 'regex:/^08[0-9]{8,13}$/', 'unique:users,phone_number'],
            'role' => ['required', 'in:' . implode(',', $allowedRoles)],
        ], [
            'phone_number.required' => 'Nomor WhatsApp wajib diisi.',
            'phone_number.regex' => 'Format nomor WhatsApp tidak valid (harus diawali 08 dan berjumlah 10-15 digit angka).',
            'phone_number.unique' => 'Nomor WhatsApp ini sudah terdaftar di sistem.',
        ]);

        $wilayahId = null;
        $kecamatanId = null;
        $desaId = null;
        $tpsId = null;

        // Validasi Penugasan Wilayah Wajib Berdasarkan Peran
        if ($request->role === 'admin_dpc') {
            $request->validate([
                'wilayah_id' => 'required|exists:master_wilayah,id',
            ], [
                'wilayah_id.required' => 'Wajib memilih wilayah Kecamatan tugas untuk Admin DPC.',
            ]);

            $wilayah = MasterWilayah::findOrFail($request->wilayah_id);
            if ($wilayah->tingkat !== 'kecamatan') {
                throw ValidationException::withMessages([
                    'wilayah_id' => 'Admin DPC wajib ditugaskan pada wilayah tingkat Kecamatan.',
                ]);
            }
            $kecamatanId = $wilayah->id;
            $wilayahId = $wilayah->id;

        } elseif (in_array($request->role, ['operator_dpra', 'relawan'])) {
            $roleLabel = ($request->role === 'operator_dpra') ? 'Operator DPRa' : 'Relawan';

            $request->validate([
                'wilayah_id' => 'required|exists:master_wilayah,id',
            ], [
                'wilayah_id.required' => "Wajib memilih Desa/Kelurahan tugas untuk {$roleLabel}.",
            ]);

            $desa = MasterWilayah::findOrFail($request->wilayah_id);
            if ($desa->tingkat !== 'desa') {
                throw ValidationException::withMessages([
                    'wilayah_id' => "{$roleLabel} wajib ditugaskan pada wilayah tingkat Desa/Kelurahan.",
                ]);
            }

            // Validasi isolasi wilayah Admin DPC & Operator DPRa
            $curKecId = $currentUser->kecamatan_id ?? $currentUser->wilayah_id;
            $curDesaId = $currentUser->desa_id ?? $currentUser->wilayah_id;

            if ($currentUser->isAdminDpc()) {
                if ($desa->parent_id !== $curKecId) {
                    abort(403, "Anda hanya dapat mendaftarkan {$roleLabel} di desa dalam kecamatan Anda.");
                }
            } elseif ($currentUser->isOperatorDpra()) {
                if ($desa->id !== $curDesaId) {
                    abort(403, "Anda hanya dapat mendaftarkan {$roleLabel} di desa Anda.");
                }
            }
            $desaId = $desa->id;
            $kecamatanId = $desa->parent_id;
            $wilayahId = $desa->id;

        } elseif ($request->role === 'saksi') {
            $request->validate([
                'tps_id' => 'required|exists:master_tps,id',
            ], [
                'tps_id.required' => 'Wajib memilih nomor TPS penugasan untuk Saksi.',
            ]);

            $tps = MasterTps::with('desa')->findOrFail($request->tps_id);

            // Validasi isolasi wilayah Admin DPC & Operator DPRa
            $curKecId = $currentUser->kecamatan_id ?? $currentUser->wilayah_id;
            $curDesaId = $currentUser->desa_id ?? $currentUser->wilayah_id;

            if ($currentUser->isAdminDpc()) {
                if ($tps->desa?->parent_id !== $curKecId) {
                    abort(403, 'Anda hanya dapat mendaftarkan Saksi pada TPS di wilayah kecamatan Anda.');
                }
            } elseif ($currentUser->isOperatorDpra()) {
                if ($tps->desa_id !== $curDesaId) {
                    abort(403, 'Anda hanya dapat mendaftarkan Saksi pada TPS di wilayah desa Anda.');
                }
            }

            // Proteksi Pencegahan Saksi Ganda: 1 TPS hanya boleh 1 Saksi Utama Aktif
            $existingSaksi = User::where('tps_id', $tps->id)
                ->where('role', 'saksi')
                ->where('is_active', true)
                ->first();

            if ($existingSaksi) {
                throw ValidationException::withMessages([
                    'tps_id' => "TPS {$tps->nomor_tps} di Desa {$tps->desa?->nama} sudah memiliki saksi aktif ({$existingSaksi->name}). Satu TPS hanya boleh memiliki satu saksi utama.",
                ]);
            }

            $tpsId = $tps->id;
            $desaId = $tps->desa_id;
            $kecamatanId = $tps->desa?->parent_id;
            $wilayahId = $tps->desa_id; // Set otomatis wilayah_id saksi sesuai desanya

        } elseif ($request->role === 'admin_dpk') {
            // Admin Kabupaten mencakup seluruh kabupaten
            $wilayahId = null;
            $kecamatanId = null;
            $desaId = null;
            $tpsId = null;
        }

        // Generator Kata Sandi Kuat Alfanumerik Ramah HP (8 Karakter)
        $generatedPassword = User::generateSecurePassword();

        $user = User::create([
            'name' => $request->name,
            'phone_number' => $request->phone_number,
            'password' => Hash::make($generatedPassword),
            'pin_hash' => Hash::make($generatedPassword),
            'role' => $request->role,
            'kecamatan_id' => $kecamatanId,
            'desa_id' => $desaId,
            'wilayah_id' => $wilayahId,
            'tps_id' => $tpsId,
            'is_active' => true,
        ]);

        return back()->with([
            'success' => 'Akun pengguna berhasil dibuat dengan penugasan wilayah.',
            'new_credentials' => [
                'name' => $user->name,
                'identifier' => $user->phone_number,
                'secret' => $generatedPassword,
                'type' => 'Kata Sandi Akun',
                'role_label' => $user->role_label,
            ],
        ]);
    }

    /**
     * Import Batch Personil (Saksi TPS atau Relawan Lapangan)
     */
    public function importBatch(Request $request)
    {
        $currentUser = Auth::user();

        if (!$currentUser->isAdminKabupaten() && !$currentUser->isAdminDpc() && !$currentUser->isOperatorDpra()) {
            abort(403, 'Anda tidak memiliki hak untuk mengimpor personil.');
        }

        $request->validate([
            'role' => 'required|in:saksi,relawan',
            'rows' => 'required|array|min:1|max:500',
            'rows.*.name' => 'required|string|max:100',
            'rows.*.phone_number' => 'required|string',
        ]);

        $role = $request->role;
        $rows = $request->rows;

        // Validasi batasan role untuk Operator DPRa
        if ($currentUser->isOperatorDpra() && !in_array($role, ['saksi', 'relawan'])) {
            abort(403, 'Operator DPRa hanya dapat mengimpor Saksi dan Relawan.');
        }

        $createdCredentials = [];
        $errors = [];
        $processedPhones = [];
        $assignedTpsIds = [];

        DB::beginTransaction();
        try {
            foreach ($rows as $index => $row) {
                $rowNum = $index + 1;
                $name = trim($row['name'] ?? '');
                $rawPhone = trim($row['phone_number'] ?? '');

                if (empty($name)) {
                    $errors[] = "Baris #{$rowNum}: Nama petugas tidak boleh kosong.";
                    continue;
                }

                // Normalisasi Nomor WhatsApp (08...)
                $cleanPhone = PhoneNumberNormalizer::normalize($rawPhone) ?? preg_replace('/[^0-9]/', '', $rawPhone);
                if (str_starts_with($cleanPhone, '62') && strlen($cleanPhone) >= 11) {
                    $cleanPhone = '0' . substr($cleanPhone, 2);
                }

                if (strlen($cleanPhone) < 10 || strlen($cleanPhone) > 15) {
                    $errors[] = "Baris #{$rowNum} ({$name}): Format nomor WhatsApp '{$rawPhone}' tidak valid (harus 10-15 digit angka).";
                    continue;
                }

                // Cek duplikasi nomor HP di file import
                if (in_array($cleanPhone, $processedPhones)) {
                    $errors[] = "Baris #{$rowNum} ({$name}): Nomor WhatsApp {$cleanPhone} duplikat di dalam berkas impor.";
                    continue;
                }

                // Cek duplikasi nomor HP di database
                if (User::where('phone_number', $cleanPhone)->exists()) {
                    $errors[] = "Baris #{$rowNum} ({$name}): Nomor WhatsApp {$cleanPhone} sudah terdaftar di sistem.";
                    continue;
                }

                $wilayahId = null;
                $tpsId = null;
                $tpsLabel = '-';
                $desaLabel = '-';

                // Tentukan Desa
                $targetDesaId = null;
                if ($currentUser->isOperatorDpra()) {
                    $targetDesaId = $currentUser->wilayah_id;
                } else {
                    if (!empty($row['desa_id'])) {
                        $targetDesaId = $row['desa_id'];
                    } elseif (!empty($row['desa_nama'])) {
                        $searchDesa = trim($row['desa_nama']);
                        $desaQuery = MasterWilayah::where('tingkat', 'desa')
                            ->where(function ($q) use ($searchDesa) {
                                $q->where('nama', 'like', $searchDesa)
                                    ->orWhere('id', $searchDesa);
                            });
                        if ($currentUser->isAdminDpc()) {
                            $desaQuery->where('parent_id', $currentUser->wilayah_id);
                        }
                        $foundDesa = $desaQuery->first();
                        $targetDesaId = $foundDesa?->id;
                    }
                }

                if (!$targetDesaId) {
                    $errors[] = "Baris #{$rowNum} ({$name}): Desa penugasan tidak ditentukan atau tidak valid.";
                    continue;
                }

                $desa = MasterWilayah::find($targetDesaId);
                if (!$desa || $desa->tingkat !== 'desa') {
                    $errors[] = "Baris #{$rowNum} ({$name}): Wilayah desa '{$targetDesaId}' tidak ditemukan.";
                    continue;
                }

                // Validasi wewenang hierarki desa
                if ($currentUser->isAdminDpc() && $desa->parent_id !== $currentUser->wilayah_id) {
                    $errors[] = "Baris #{$rowNum} ({$name}): Desa '{$desa->nama}' berada di luar wilayah kecamatan Anda.";
                    continue;
                }
                if ($currentUser->isOperatorDpra() && $desa->id !== $currentUser->wilayah_id) {
                    $errors[] = "Baris #{$rowNum} ({$name}): Desa '{$desa->nama}' bukan wilayah desa penugasan Anda.";
                    continue;
                }

                $wilayahId = $desa->id;
                $desaLabel = $desa->nama;

                // Jika Saksi: cari TPS dan validasi ketersediaan saksi
                if ($role === 'saksi') {
                    $targetNomorTps = isset($row['nomor_tps']) && $row['nomor_tps'] !== '' ? (int) $row['nomor_tps'] : null;
                    if (!$targetNomorTps && !empty($row['tps_id'])) {
                        $tpsRecord = MasterTps::find($row['tps_id']);
                    } elseif ($targetNomorTps) {
                        $tpsRecord = MasterTps::where('desa_id', $desa->id)
                            ->where('nomor_tps', $targetNomorTps)
                            ->first();
                    } else {
                        $tpsRecord = null;
                    }

                    if (!$tpsRecord) {
                        $errors[] = "Baris #{$rowNum} ({$name}): TPS {$targetNomorTps} di Desa {$desa->nama} tidak ditemukan.";
                        continue;
                    }

                    // Proteksi ganda di batch import
                    if (in_array($tpsRecord->id, $assignedTpsIds)) {
                        $errors[] = "Baris #{$rowNum} ({$name}): TPS {$tpsRecord->nomor_tps} di Desa {$desa->nama} ditugaskan lebih dari satu kali dalam berkas impor ini.";
                        continue;
                    }

                    // Proteksi saksi aktif di database
                    $existingSaksi = User::where('tps_id', $tpsRecord->id)
                        ->where('role', 'saksi')
                        ->where('is_active', true)
                        ->first();

                    if ($existingSaksi) {
                        $errors[] = "Baris #{$rowNum} ({$name}): TPS {$tpsRecord->nomor_tps} di Desa {$desa->nama} sudah memiliki saksi aktif ({$existingSaksi->name}). Satu TPS hanya boleh memiliki satu saksi utama.";
                        continue;
                    }

                    $tpsId = $tpsRecord->id;
                    $tpsLabel = "TPS " . $tpsRecord->nomor_tps;
                    $assignedTpsIds[] = $tpsRecord->id;
                }

                // Generate Kata Sandi Kuat Alfanumerik unik per personil (8 Karakter)
                $generatedPassword = User::generateSecurePassword();

                $newUser = User::create([
                    'name' => $name,
                    'phone_number' => $cleanPhone,
                    'password' => Hash::make($generatedPassword),
                    'pin_hash' => Hash::make($generatedPassword),
                    'role' => $role,
                    'kecamatan_id' => $desa->parent_id,
                    'desa_id' => $desa->id,
                    'wilayah_id' => $wilayahId,
                    'tps_id' => $tpsId,
                    'is_active' => true,
                ]);

                $processedPhones[] = $cleanPhone;
                $createdCredentials[] = [
                    'id' => $newUser->id,
                    'name' => $newUser->name,
                    'phone_number' => $newUser->phone_number,
                    'secret' => $generatedPassword,
                    'pin' => $generatedPassword, // Fallback alias
                    'password' => $generatedPassword,
                    'role' => $role,
                    'role_label' => $newUser->role_label,
                    'desa' => $desaLabel,
                    'tps' => $tpsLabel,
                ];
            }

            // Jika ada error pada baris mana pun, rollback transaksi untuk integritas data bersih
            if (!empty($errors)) {
                DB::rollBack();
                return back()->with([
                    'error' => 'Import dibatalkan karena ditemukan kesalahan data.',
                    'import_errors' => $errors,
                ]);
            }

            DB::commit();

            return back()->with([
                'success' => "Berhasil mengimpor " . count($createdCredentials) . " personil {$role}.",
                'import_summary' => [
                    'total' => count($createdCredentials),
                    'role' => $role,
                ],
                'import_credentials' => $createdCredentials,
            ]);

        } catch (\Exception $e) {
            DB::rollBack();
            return back()->with('error', 'Gagal memproses import data: ' . $e->getMessage());
        }
    }

    public function resetPin(User $user)
    {
        return $this->resetPassword($user);
    }

    public function resetPassword(User $user)
    {
        $currentUser = Auth::user();

        // Otorisasi hierarki reset Kata Sandi
        if ($currentUser->isAdminKabupaten()) {
            // Admin Kabupaten/Kota berhak mereset siapa saja
        } elseif ($currentUser->isAdminDpc()) {
            if ($user->isAdminKabupaten() || $user->isAdminDpc()) {
                abort(403, 'Anda tidak berhak mereset kata sandi sesama admin atau Admin Kabupaten/Kota.');
            }
            $curKecId = $currentUser->kecamatan_id ?? $currentUser->wilayah_id;
            $targetKecamatanId = $user->kecamatan_id ?? $user->tps?->desa?->parent_id ?? $user->wilayah?->parent_id ?? $user->wilayah_id;
            if ($targetKecamatanId !== $curKecId) {
                abort(403, 'Pengguna berada di luar kecamatan Anda.');
            }
        } elseif ($currentUser->isOperatorDpra()) {
            if (!in_array($user->role, ['saksi', 'relawan'])) {
                abort(403, 'Operator DPRa hanya dapat mereset kata sandi Saksi dan Relawan di desanya.');
            }
            $curDesaId = $currentUser->desa_id ?? $currentUser->wilayah_id;
            $targetDesaId = $user->desa_id ?? $user->tps?->desa_id ?? $user->wilayah_id;
            if ($targetDesaId !== $curDesaId) {
                abort(403, 'Pengguna berada di luar wilayah desa Anda.');
            }
        } else {
            abort(403, 'Anda tidak memiliki hak untuk mereset kata sandi.');
        }

        if (!$user->phone_number) {
            return back()->with('error', 'Pengguna ini tidak memiliki nomor WhatsApp.');
        }

        $newPassword = User::generateSecurePassword();
        $user->update([
            'password' => Hash::make($newPassword),
            'pin_hash' => Hash::make($newPassword),
        ]);

        return back()->with([
            'success' => 'Kata sandi berhasil direset.',
            'new_credentials' => [
                'name' => $user->name,
                'identifier' => $user->phone_number,
                'secret' => $newPassword,
                'type' => 'Kata Sandi Baru',
                'role_label' => $user->role_label,
            ],
        ]);
    }

    public function toggleActive(User $user)
    {
        $currentUser = Auth::user();

        if ($user->id === $currentUser->id) {
            return back()->with('error', 'Anda tidak dapat mengubah status akun Anda sendiri.');
        }

        if ($currentUser->isAdminKabupaten()) {
            // Admin Kabupaten/Kota berhak mengelola seluruh pengguna
        } elseif ($currentUser->isAdminDpc()) {
            if ($user->isAdminKabupaten() || $user->isAdminDpc()) {
                abort(403, 'Anda tidak memiliki hak akses untuk mengubah status sesama Admin atau Admin Kabupaten/Kota.');
            }

            $curKecId = $currentUser->kecamatan_id ?? $currentUser->wilayah_id;
            if ($curKecId) {
                $targetKecamatanId = $user->kecamatan_id;
                if (!$targetKecamatanId) {
                    if ($user->role === 'saksi' && $user->tps) {
                        $targetKecamatanId = $user->tps->desa?->parent_id;
                    } elseif ($user->wilayah) {
                        $targetKecamatanId = ($user->wilayah->tingkat === 'kecamatan')
                            ? $user->wilayah->id
                            : $user->wilayah->parent_id;
                    }
                }

                if ($targetKecamatanId && $targetKecamatanId !== $curKecId) {
                    abort(403, 'Anda hanya berhak mengelola pengguna di wilayah kecamatan Anda.');
                }
            }
        } elseif ($currentUser->isOperatorDpra()) {
            if (!in_array($user->role, ['saksi', 'relawan'])) {
                abort(403, 'Operator DPRa hanya berhak mengelola akun Saksi dan Relawan.');
            }

            $curDesaId = $currentUser->desa_id ?? $currentUser->wilayah_id;
            $targetDesaId = $user->desa_id ?? $user->tps?->desa_id ?? $user->wilayah_id;
            if ($targetDesaId !== $curDesaId) {
                abort(403, 'Anda hanya berhak mengelola pengguna di wilayah desa Anda.');
            }
        } else {
            abort(403, 'Anda tidak memiliki hak akses.');
        }

        $user->update(['is_active' => !$user->is_active]);

        $statusLabel = $user->is_active ? 'diaktifkan' : 'dinonaktifkan';
        return back()->with('success', "Status keaktifan akun {$user->name} berhasil {$statusLabel}.");
    }

    /**
     * Ekspor Daftar Pengguna ke JSON untuk diunduh sebagai Excel (.xlsx) di sisi klien
     */
    public function exportData(Request $request)
    {
        $currentUser = Auth::user();

        if (!$currentUser->isAdminKabupaten() && !$currentUser->isAdminDpc() && !$currentUser->isOperatorDpra()) {
            abort(403, 'Akses ekspor pengguna ditolak.');
        }

        $query = User::with(['kecamatan', 'desa.parent', 'wilayah.parent', 'tps.desa.parent']);

        if ($currentUser->isAdminDpc()) {
            $kecamatanId = $currentUser->kecamatan_id ?? $currentUser->wilayah_id;
            $query->where(function ($q) use ($kecamatanId) {
                $q->where('kecamatan_id', $kecamatanId)
                    ->orWhere('wilayah_id', $kecamatanId)
                    ->orWhereHas('wilayah', function ($w) use ($kecamatanId) {
                        $w->where('parent_id', $kecamatanId);
                    })
                    ->orWhereHas('tps.desa', function ($t) use ($kecamatanId) {
                        $t->where('parent_id', $kecamatanId);
                    });
            })->whereIn('role', ['operator_dpra', 'relawan', 'saksi']);
        }

        if ($currentUser->isOperatorDpra()) {
            $desaId = $currentUser->desa_id ?? $currentUser->wilayah_id;
            $query->where(function ($q) use ($desaId) {
                $q->where('desa_id', $desaId)
                    ->orWhere('wilayah_id', $desaId)
                    ->orWhereHas('tps', function ($t) use ($desaId) {
                        $t->where('desa_id', $desaId);
                    });
            })->whereIn('role', ['relawan', 'saksi']);
        }

        if ($request->filled('role')) {
            $query->where('role', $request->role);
        }

        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('phone_number', 'like', "%{$search}%");
            });
        }

        $records = $query->orderBy('role')->orderBy('name')->get();

        $rows = $records->map(function (User $u, int $idx) {
            $desaObj = $u->desa
                ?? $u->tps?->desa
                ?? ($u->wilayah && $u->wilayah->tingkat === 'desa' ? $u->wilayah : null);

            $kecObj = $u->kecamatan
                ?? $desaObj?->parent
                ?? ($u->wilayah && $u->wilayah->tingkat === 'kecamatan' ? $u->wilayah : null);

            return [
                'no' => $idx + 1,
                'name' => $u->name,
                'phone_number' => $u->phone_number,
                'role_label' => $u->role_label,
                'kecamatan_nama' => $kecObj?->nama ?? '-',
                'desa_nama' => $desaObj?->nama ?? '-',
                'nomor_tps' => $u->tps ? 'TPS ' . $u->tps->nomor_tps : '-',
                'status_aktif' => $u->is_active ? 'Aktif' : 'Nonaktif',
            ];
        });

        return response()->json([
            'exported_at' => now()->toIso8601String(),
            'total' => $rows->count(),
            'data' => $rows,
        ]);
    }
}
