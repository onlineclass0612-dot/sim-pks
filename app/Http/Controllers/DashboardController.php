<?php

namespace App\Http\Controllers;

use App\Models\CheckinSaksi;
use App\Models\HasilTps;
use App\Models\Household;
use App\Models\MasterDapil;
use App\Models\MasterPartai;
use App\Models\MasterTps;
use App\Models\MasterWilayah;
use App\Models\Pemilih;
use App\Models\SuaraTps;
use App\Models\User;
use App\Services\SainteLagueService;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class DashboardController extends Controller
{
    /**
     * Tampilan Pusat Komando Dashboard Berbasis Peran & Wilayah
     */
    public function index(Request $request)
    {
        /** @var User $user */
        $user = Auth::user()->loadMissing(['wilayah.parent', 'tps.desa.parent']);
        $pksPartai = MasterPartai::where('is_pks', true)->first();
        $pksPartaiId = $pksPartai?->id;

        $stats = [];
        $charts = [];
        $greeting = '';
        $reminder = '';
        $territoryLabel = '';

        if ($user->isAdminKabupaten()) {
            // ==========================================
            // 1. ADMIN KABUPATEN / KOTA
            // ==========================================
            $territoryLabel = 'Kabupaten Bondowoso (23 Kecamatan)';
            $greeting = 'Selamat bertugas di Pusat Komando! Tetap semangat mengawal seluruh ikhtiar pemenangan dan tabulasi suara keadilan di Kabupaten Bondowoso.';
            $reminder = 'Pantau keterisian personil di 23 kecamatan dan pastikan alur verifikasi berkas C1 Plano berjalan tertib di seluruh Dapil.';

            $computeAdminDpk = function () use ($pksPartaiId) {
                // 1. Kesiapan Saksi TPS (2 query ringan terindeks)
                $totalTps = MasterTps::count();
                $tpsTerisiSaksi = MasterTps::whereHas('saksi', fn($q) => $q->where('is_active', true))->count();
                $saksiPct = $totalTps > 0 ? round(($tpsTerisiSaksi / $totalTps) * 100, 1) : 0;

                // 2. Progres C1 Masuk & Terverifikasi (1 query agregasi tunggal)
                $c1Agg = HasilTps::whereIn('status', ['dikirim', 'terverifikasi'])
                    ->selectRaw("COUNT(*) as masuk, SUM(CASE WHEN status = 'terverifikasi' THEN 1 ELSE 0 END) as verif")
                    ->first();
                $c1Masuk = (int) ($c1Agg->masuk ?? 0);
                $c1Verif = (int) ($c1Agg->verif ?? 0);
                $c1Pct = $totalTps > 0 ? round(($c1Masuk / $totalTps) * 100, 1) : 0;

                // 3. Suara Partai per Dapil (1 query JOIN tunggal — menggantikan 10 query loop 5 Dapil!)
                $allDapil = MasterDapil::orderBy('nomor_urut')->get();
                $allPartai = MasterPartai::orderBy('nomor_urut')->get();

                $suaraRows = DB::table('suara_tps')
                    ->join('hasil_tps', 'hasil_tps.id', '=', 'suara_tps.hasil_tps_id')
                    ->join('master_tps', 'master_tps.id', '=', 'hasil_tps.tps_id')
                    ->join('master_wilayah', 'master_wilayah.id', '=', 'master_tps.desa_id')
                    ->whereIn('hasil_tps.status', ['dikirim', 'terverifikasi'])
                    ->select('master_wilayah.dapil_id', 'suara_tps.partai_id', DB::raw('SUM(suara_tps.jumlah_suara) as total'))
                    ->groupBy('master_wilayah.dapil_id', 'suara_tps.partai_id')
                    ->get();

                $suaraByDapil = [];
                foreach ($suaraRows as $row) {
                    $suaraByDapil[$row->dapil_id][$row->partai_id] = (int) $row->total;
                }

                $suaraPks = $pksPartaiId ? (int) SuaraTps::where('partai_id', $pksPartaiId)->sum('jumlah_suara') : 0;

                // Hitung estimasi kursi Sainte-Lague se-kabupaten
                $sainteLague = new SainteLagueService();
                $totalKursiPks = 0;
                $dapilChartData = [];

                foreach ($allDapil as $dapil) {
                    $suaraMap = $suaraByDapil[$dapil->id] ?? [];

                    $partaiVotes = [];
                    foreach ($allPartai as $p) {
                        $partaiVotes[$p->id] = [
                            'partai' => $p,
                            'suara' => (int) ($suaraMap[$p->id] ?? 0),
                        ];
                    }

                    $simulasi = $sainteLague->calculate($partaiVotes, $dapil->alokasi_kursi);
                    $kursiDapilPks = 0;
                    foreach ($simulasi['rekap_partai'] as $item) {
                        if ($item['partai_id'] === $pksPartaiId) {
                            $kursiDapilPks = $item['kursi'];
                            break;
                        }
                    }
                    $totalKursiPks += $kursiDapilPks;

                    $dapilChartData[] = [
                        'dapil' => $dapil->nama,
                        'short_name' => 'Dapil ' . $dapil->nomor_urut,
                        'alokasi' => $dapil->alokasi_kursi,
                        'suara_pks' => (int) ($suaraMap[$pksPartaiId] ?? 0),
                        'kursi_pks' => $kursiDapilPks,
                    ];
                }

                // 4. Jangkauan Relawan Lapangan (1 query agregasi pemilih + 1 count KK)
                $totalKk = Household::count();
                $pemilihAgg = Pemilih::selectRaw("COUNT(*) as total, SUM(CASE WHEN status_dukungan = 'pasti' THEN 1 ELSE 0 END) as pasti")
                    ->first();
                $totalPemilih = (int) ($pemilihAgg->total ?? 0);
                $pastiPks = (int) ($pemilihAgg->pasti ?? 0);
                $pastiPct = $totalPemilih > 0 ? round(($pastiPks / $totalPemilih) * 100, 1) : 0;

                return [
                    'stats' => [
                        [
                            'label' => 'Kesiapan Saksi TPS',
                            'value' => "{$tpsTerisiSaksi} / {$totalTps}",
                            'subvalue' => "{$saksiPct}% TPS Tercover Saksi",
                            'progress' => $saksiPct,
                            'color' => 'orange',
                            'icon' => 'Users',
                        ],
                        [
                            'label' => 'Total C1 Plano Masuk',
                            'value' => "{$c1Masuk} TPS",
                            'subvalue' => "{$c1Verif} Terverifikasi ({$c1Pct}%)",
                            'progress' => $c1Pct,
                            'color' => 'blue',
                            'icon' => 'Vote',
                        ],
                        [
                            'label' => 'Total Suara Sah PKS',
                            'value' => number_format($suaraPks, 0, ',', '.') . ' Suara',
                            'subvalue' => "Estimasi {$totalKursiPks} Kursi DPRD",
                            'progress' => min(100, round(($totalKursiPks / 45) * 100, 1)),
                            'color' => 'emerald',
                            'icon' => 'Award',
                        ],
                        [
                            'label' => 'Jangkauan Relawan Lapangan',
                            'value' => number_format($totalKk, 0, ',', '.') . ' KK',
                            'subvalue' => number_format($pastiPks, 0, ',', '.') . " Pemilih Pasti ({$pastiPct}%)",
                            'progress' => $pastiPct,
                            'color' => 'purple',
                            'icon' => 'MapPin',
                        ],
                    ],
                    'charts' => [
                        'type' => 'admin_dpk',
                        'dapil_bars' => $dapilChartData,
                        'c1_donut' => [
                            ['name' => 'Terverifikasi', 'value' => $c1Verif, 'color' => '#10B981'],
                            ['name' => 'Menunggu Verifikasi', 'value' => max(0, $c1Masuk - $c1Verif), 'color' => '#F59E0B'],
                            ['name' => 'Belum Masuk', 'value' => max(0, $totalTps - $c1Masuk), 'color' => '#E5E7EB'],
                        ],
                    ],
                ];
            };

            $payload = app()->runningUnitTests()
                ? $computeAdminDpk()
                : Cache::remember('dashboard:admin_dpk', 30, $computeAdminDpk);

            $stats = $payload['stats'];
            $charts = $payload['charts'];

        } elseif ($user->isAdminDpc()) {
            // ==========================================
            // 2. ADMIN DPC (KECAMATAN)
            // ==========================================
            $kecamatan = $user->wilayah;
            $kecamatanNama = $kecamatan?->nama ?? 'Kecamatan';
            $territoryLabel = "Kecamatan {$kecamatanNama}";
            $greeting = "Selamat bertugas, {$user->name}! Terima kasih telah menjadi garda terdepan penggerak struktur partai di Kecamatan {$kecamatanNama}.";
            $reminder = "Periksa antrean verifikasi C1 Plano yang baru masuk dari saksi desa Anda dan pastikan tidak ada TPS kosong tanpa saksi.";

            $kecamatanId = $user->wilayah_id;

            // 1. Kesiapan Saksi TPS di Kecamatan
            $totalTpsKec = MasterTps::whereHas('desa', fn($q) => $q->where('parent_id', $kecamatanId))->count();
            $tpsTerisiKec = MasterTps::whereHas('desa', fn($q) => $q->where('parent_id', $kecamatanId))
                ->whereHas('saksi', fn($q) => $q->where('is_active', true))->count();
            $saksiPctKec = $totalTpsKec > 0 ? round(($tpsTerisiKec / $totalTpsKec) * 100, 1) : 0;

            // 2. Progres C1 Masuk Kecamatan
            $c1MasukKec = HasilTps::whereIn('status', ['dikirim', 'terverifikasi'])
                ->whereHas('tps.desa', fn($q) => $q->where('parent_id', $kecamatanId))->count();
            $c1PctKec = $totalTpsKec > 0 ? round(($c1MasukKec / $totalTpsKec) * 100, 1) : 0;

            // 3. Antrean Verifikasi C1 Kecamatan
            $antreanVerif = HasilTps::where('status', 'dikirim')
                ->whereHas('tps.desa', fn($q) => $q->where('parent_id', $kecamatanId))->count();

            // 4. Suara PKS di Kecamatan
            $suaraPksKec = 0;
            if ($pksPartaiId) {
                $hasilIdsKec = HasilTps::whereIn('status', ['dikirim', 'terverifikasi'])
                    ->whereHas('tps.desa', fn($q) => $q->where('parent_id', $kecamatanId))
                    ->pluck('id');
                $suaraPksKec = (int) SuaraTps::whereIn('hasil_tps_id', $hasilIdsKec)
                    ->where('partai_id', $pksPartaiId)
                    ->sum('jumlah_suara');
            }

            $stats = [
                [
                    'label' => 'Kesiapan Saksi TPS',
                    'value' => "{$tpsTerisiKec} / {$totalTpsKec}",
                    'subvalue' => "{$saksiPctKec}% TPS Tercover Saksi",
                    'progress' => $saksiPctKec,
                    'color' => 'orange',
                    'icon' => 'Users',
                ],
                [
                    'label' => 'Progres C1 Masuk',
                    'value' => "{$c1MasukKec} / {$totalTpsKec} TPS",
                    'subvalue' => "{$c1PctKec}% Suara TPS Terhimpun",
                    'progress' => $c1PctKec,
                    'color' => 'blue',
                    'icon' => 'Vote',
                ],
                [
                    'label' => 'Antrean Verifikasi C1',
                    'value' => "{$antreanVerif} Berkas",
                    'subvalue' => $antreanVerif > 0 ? 'Perlu Segera Ditinjau' : 'Semua Berkas Sudah Selesai',
                    'progress' => $antreanVerif > 0 ? 100 : 0,
                    'color' => $antreanVerif > 0 ? 'amber' : 'emerald',
                    'icon' => 'CheckCircle2',
                ],
                [
                    'label' => "Suara PKS Kec. {$kecamatanNama}",
                    'value' => number_format($suaraPksKec, 0, ',', '.') . ' Suara',
                    'subvalue' => "Total Suara Masuk Tingkat Kecamatan",
                    'progress' => 100,
                    'color' => 'emerald',
                    'icon' => 'Award',
                ],
            ];

            // Chart Breakdown per Desa di Kecamatan (2 query agregasi tunggal — bebas N+1!)
            $desas = MasterWilayah::where('parent_id', $kecamatanId)->where('tingkat', 'desa')->orderBy('nama')->get();
            $desaIds = $desas->pluck('id');
            $tpsPerDesaMap = MasterTps::whereIn('desa_id', $desaIds)
                ->select('desa_id', DB::raw('COUNT(*) as total'))
                ->groupBy('desa_id')
                ->pluck('total', 'desa_id');
            $tpsTerisiPerDesaMap = MasterTps::whereIn('desa_id', $desaIds)
                ->whereHas('saksi', fn($q) => $q->where('is_active', true))
                ->select('desa_id', DB::raw('COUNT(*) as total'))
                ->groupBy('desa_id')
                ->pluck('total', 'desa_id');

            $desaChartData = [];
            foreach ($desas as $d) {
                $tpsDesa = (int) ($tpsPerDesaMap[$d->id] ?? 0);
                $tpsTerisi = (int) ($tpsTerisiPerDesaMap[$d->id] ?? 0);
                $desaChartData[] = [
                    'desa' => $d->nama,
                    'total_tps' => $tpsDesa,
                    'tps_terisi' => $tpsTerisi,
                    'pct' => $tpsDesa > 0 ? round(($tpsTerisi / $tpsDesa) * 100, 1) : 0,
                ];
            }

            $charts = [
                'type' => 'admin_dpc',
                'desa_bars' => $desaChartData,
                'c1_donut' => [
                    ['name' => 'Terverifikasi', 'value' => max(0, $c1MasukKec - $antreanVerif), 'color' => '#10B981'],
                    ['name' => 'Menunggu Verifikasi', 'value' => $antreanVerif, 'color' => '#F59E0B'],
                    ['name' => 'Belum Masuk', 'value' => max(0, $totalTpsKec - $c1MasukKec), 'color' => '#E5E7EB'],
                ],
            ];

        } elseif ($user->isOperatorDpra()) {
            // ==========================================
            // 3. OPERATOR DPRA (DESA)
            // ==========================================
            $desa = $user->wilayah;
            $desaNama = $desa?->nama ?? 'Desa';
            $kecamatanNama = $desa?->parent?->nama ?? '';
            $territoryLabel = "Desa {$desaNama}" . ($kecamatanNama ? " • Kec. {$kecamatanNama}" : "");
            $greeting = "Ahlan wa Sahlan, {$user->name}! Perjuangan di tingkat ranting Desa {$desaNama} adalah fondasi utama kemenangan kita.";
            $reminder = "Pantau kehadiran saksi di seluruh TPS pagi ini, pastikan semua saksi desa sudah check-in GPS dan siap mengawal formulir C1 Plano.";

            $desaId = $user->wilayah_id;

            // 1. Kesiapan Saksi TPS Desa
            $totalTpsDesa = MasterTps::where('desa_id', $desaId)->count();
            $saksiDesa = MasterTps::where('desa_id', $desaId)
                ->whereHas('saksi', fn($q) => $q->where('is_active', true))->count();
            $saksiDesaPct = $totalTpsDesa > 0 ? round(($saksiDesa / $totalTpsDesa) * 100, 1) : 0;

            // 2. Check-in Saksi Hari-H
            $checkinCount = CheckinSaksi::whereHas('tps', fn($q) => $q->where('desa_id', $desaId))
                ->distinct('saksi_id')
                ->count('saksi_id');

            // 3. C1 Masuk Desa
            $c1MasukDesa = HasilTps::whereIn('status', ['dikirim', 'terverifikasi'])
                ->whereHas('tps', fn($q) => $q->where('desa_id', $desaId))->count();
            $c1DesaPct = $totalTpsDesa > 0 ? round(($c1MasukDesa / $totalTpsDesa) * 100, 1) : 0;

            // 4. Suara PKS Desa
            $suaraPksDesa = 0;
            if ($pksPartaiId) {
                $hasilIdsDesa = HasilTps::whereIn('status', ['dikirim', 'terverifikasi'])
                    ->whereHas('tps', fn($q) => $q->where('desa_id', $desaId))
                    ->pluck('id');
                $suaraPksDesa = (int) SuaraTps::whereIn('hasil_tps_id', $hasilIdsDesa)
                    ->where('partai_id', $pksPartaiId)
                    ->sum('jumlah_suara');
            }

            $stats = [
                [
                    'label' => 'Kesiapan Saksi TPS Desa',
                    'value' => "{$saksiDesa} / {$totalTpsDesa}",
                    'subvalue' => "{$saksiDesaPct}% TPS Terisi Saksi",
                    'progress' => $saksiDesaPct,
                    'color' => 'orange',
                    'icon' => 'Users',
                ],
                [
                    'label' => 'Kehadiran Saksi di TPS',
                    'value' => "{$checkinCount} Saksi",
                    'subvalue' => "Sudah Check-in GPS di Lokasi",
                    'progress' => $saksiDesa > 0 ? round(($checkinCount / $saksiDesa) * 100, 1) : 0,
                    'color' => 'blue',
                    'icon' => 'MapPin',
                ],
                [
                    'label' => 'Progres C1 Masuk Desa',
                    'value' => "{$c1MasukDesa} / {$totalTpsDesa} TPS",
                    'subvalue' => "{$c1DesaPct}% Formulir Terkumpul",
                    'progress' => $c1DesaPct,
                    'color' => 'purple',
                    'icon' => 'Vote',
                ],
                [
                    'label' => "Suara PKS Desa {$desaNama}",
                    'value' => number_format($suaraPksDesa, 0, ',', '.') . ' Suara',
                    'subvalue' => "Perolehan Suara Sah Desa",
                    'progress' => 100,
                    'color' => 'emerald',
                    'icon' => 'Award',
                ],
            ];

            // Chart Suara Partai di Desa
            $partaiVotesDesa = [];
            $allPartai = MasterPartai::orderBy('nomor_urut')->get();
            $hasilIdsDesa = HasilTps::whereIn('status', ['dikirim', 'terverifikasi'])
                ->whereHas('tps', fn($q) => $q->where('desa_id', $desaId))
                ->pluck('id');

            $suaraPartaiMap = SuaraTps::whereIn('hasil_tps_id', $hasilIdsDesa)
                ->select('partai_id', DB::raw('SUM(jumlah_suara) as total'))
                ->groupBy('partai_id')
                ->pluck('total', 'partai_id');

            foreach ($allPartai as $p) {
                $suara = (int) ($suaraPartaiMap[$p->id] ?? 0);
                $partaiVotesDesa[] = [
                    'partai' => $p->singkatan ?: $p->nama_partai,
                    'suara' => $suara,
                    'is_pks' => (bool) $p->is_pks,
                    'color' => $p->is_pks ? '#EA580C' : ($p->warna_hex ?: '#94A3B8'),
                ];
            }

            $charts = [
                'type' => 'operator_dpra',
                'partai_bars' => $partaiVotesDesa,
                'status_tps_donut' => [
                    ['name' => 'C1 Masuk', 'value' => $c1MasukDesa, 'color' => '#10B981'],
                    ['name' => 'Belum Lapor', 'value' => max(0, $totalTpsDesa - $c1MasukDesa), 'color' => '#E5E7EB'],
                ],
            ];

        } elseif ($user->isSaksi()) {
            // ==========================================
            // 4. SAKSI TPS
            // ==========================================
            $tps = $user->tps;
            $tpsNomor = $tps?->nomor_tps ? sprintf('%03d', $tps->nomor_tps) : '-';
            $desaNama = $tps?->desa?->nama ?? ($user->wilayah?->nama ?? 'Desa');
            $kecamatanNama = $tps?->desa?->parent?->nama ?? '';
            $territoryLabel = "TPS {$tpsNomor} • Desa {$desaNama}" . ($kecamatanNama ? " • Kec. {$kecamatanNama}" : "");
            $greeting = "Semangat pagi, Saudara {$user->name}! Selamat bertugas mengawal suara keadilan dan kejujuran di TPS {$tpsNomor}.";
            $reminder = "Lakukan check-in GPS saat tiba di lokasi. Sebelum kirim C1 Plano, pastikan foto tidak buram dan rumus: Suara Sah + Suara Tidak Sah = Total Pengguna Hak Pilih.";

            $tpsId = $user->tps_id;

            // 1. Profil TPS & DPT
            $totalDpt = $tps ? $tps->total_dpt : 0;
            $dptL = $tps ? $tps->dpt_l : 0;
            $dptP = $tps ? $tps->dpt_p : 0;

            // 2. Status Check-in
            $checkin = $tpsId ? CheckinSaksi::where('saksi_id', $user->id)->where('tps_id', $tpsId)->latest()->first() : null;
            $hasCheckedIn = $checkin !== null;
            $waktuCheckin = $hasCheckedIn ? Carbon::parse($checkin->waktu_checkin)->format('H:i') . ' WIB' : 'Belum Check-in';

            // 3. Status C1 Plano
            $hasilTps = $tpsId ? HasilTps::where('tps_id', $tpsId)->first() : null;
            $statusC1Label = 'Belum Diinput';
            $statusC1Color = 'amber';
            if ($hasilTps) {
                if ($hasilTps->status === 'terverifikasi') {
                    $statusC1Label = 'Terverifikasi';
                    $statusC1Color = 'emerald';
                } elseif ($hasilTps->status === 'dikirim') {
                    $statusC1Label = 'Menunggu Verifikasi';
                    $statusC1Color = 'blue';
                }
            }

            // 4. Suara PKS di TPS Ini
            $suaraPksTps = 0;
            if ($hasilTps && $pksPartaiId) {
                $suaraPksTps = (int) SuaraTps::where('hasil_tps_id', $hasilTps->id)
                    ->where('partai_id', $pksPartaiId)
                    ->value('jumlah_suara');
            }

            $stats = [
                [
                    'label' => "Profil TPS {$tpsNomor}",
                    'value' => "{$totalDpt} Pemilih",
                    'subvalue' => "Laki-laki: {$dptL} • Perempuan: {$dptP}",
                    'progress' => 100,
                    'color' => 'blue',
                    'icon' => 'Users',
                ],
                [
                    'label' => 'Check-in Kehadiran TPS',
                    'value' => $waktuCheckin,
                    'subvalue' => $hasCheckedIn ? 'Kehadiran di Lokasi Terverifikasi' : 'Silakan Check-in Setibanya di TPS',
                    'progress' => $hasCheckedIn ? 100 : 0,
                    'color' => $hasCheckedIn ? 'emerald' : 'amber',
                    'icon' => 'MapPin',
                ],
                [
                    'label' => 'Status C1 Plano',
                    'value' => $statusC1Label,
                    'subvalue' => $hasilTps ? "Total Pengguna Hak Pilih: {$hasilTps->total_pengguna_hak_pilih}" : 'Belum Mengirimkan Hasil C1',
                    'progress' => $hasilTps ? ($hasilTps->status === 'terverifikasi' ? 100 : 60) : 0,
                    'color' => $statusC1Color,
                    'icon' => 'Vote',
                ],
                [
                    'label' => 'Perolehan Suara PKS',
                    'value' => "{$suaraPksTps} Suara",
                    'subvalue' => $hasilTps ? 'Di TPS ' . $tpsNomor : 'Menunggu Input Hasil TPS',
                    'progress' => $totalDpt > 0 ? round(($suaraPksTps / $totalDpt) * 100, 1) : 0,
                    'color' => 'orange',
                    'icon' => 'Award',
                ],
            ];

            // Chart Suara Partai di TPS
            $partaiTpsBars = [];
            if ($hasilTps) {
                $allPartai = MasterPartai::orderBy('nomor_urut')->get();
                $suaraMapTps = SuaraTps::where('hasil_tps_id', $hasilTps->id)->pluck('jumlah_suara', 'partai_id');
                foreach ($allPartai as $p) {
                    $partaiTpsBars[] = [
                        'partai' => $p->singkatan ?: $p->nama_partai,
                        'suara' => (int) ($suaraMapTps[$p->id] ?? 0),
                        'is_pks' => (bool) $p->is_pks,
                        'color' => $p->is_pks ? '#EA580C' : ($p->warna_hex ?: '#94A3B8'),
                    ];
                }
            }

            $penggunaHakPilih = $hasilTps ? $hasilTps->total_pengguna_hak_pilih : 0;
            $charts = [
                'type' => 'saksi',
                'has_c1' => $hasilTps !== null,
                'partai_bars' => $partaiTpsBars,
                'partisipasi_donut' => [
                    ['name' => 'Hadir Memilih', 'value' => $penggunaHakPilih, 'color' => '#10B981'],
                    ['name' => 'Tidak Hadir / Golput', 'value' => max(0, $totalDpt - $penggunaHakPilih), 'color' => '#E5E7EB'],
                ],
            ];

        } else {
            // ==========================================
            // 5. RELAWAN LAPANGAN
            // ==========================================
            $desa = $user->wilayah;
            $desaNama = $desa?->nama ?? 'Desa';
            $kecamatanNama = $desa?->parent?->nama ?? '';
            $territoryLabel = "Desa {$desaNama}" . ($kecamatanNama ? " • Kec. {$kecamatanNama}" : "");
            $greeting = "Salam hangat, Pejuang Kebaikan {$user->name}! Setiap senyum dan langkah silaturahmi Anda adalah ikhtiar mengetuk hati warga.";
            $reminder = "Jangan lupa catat hasil kunjungan hari ini dan jaga kerahasiaan data warga sesuai prinsip privasi (UU PDP). Target pekan ini: 50 KK.";

            // 1. Total Keluarga Dikunjungi
            $totalKkRelawan = Household::where('relawan_id', $user->id)->count();

            // 2-3. Agregasi Status Dukungan Pemilih dalam 1 query tunggal
            $statusCounts = Pemilih::whereHas('household', fn($q) => $q->where('relawan_id', $user->id))
                ->select('status_dukungan', DB::raw('count(*) as count'))
                ->groupBy('status_dukungan')
                ->pluck('count', 'status_dukungan');

            $totalPemilihRelawan = (int) $statusCounts->sum();
            $pastiRelawan = (int) ($statusCounts['pasti'] ?? 0);
            $pastiRelawanPct = $totalPemilihRelawan > 0 ? round(($pastiRelawan / $totalPemilihRelawan) * 100, 1) : 0;

            // 4. Target Kunjungan (Misal target standar: 50 KK)
            $targetKk = 50;
            $targetPct = min(100, round(($totalKkRelawan / $targetKk) * 100, 1));

            $stats = [
                [
                    'label' => 'Keluarga Dikunjungi',
                    'value' => "{$totalKkRelawan} KK",
                    'subvalue' => "Silaturahmi Terlaksana",
                    'progress' => $targetPct,
                    'color' => 'orange',
                    'icon' => 'Users',
                ],
                [
                    'label' => 'Total Pemilih Terdata',
                    'value' => "{$totalPemilihRelawan} Jiwa",
                    'subvalue' => "Di Wilayah {$desaNama}",
                    'progress' => 100,
                    'color' => 'blue',
                    'icon' => 'MapPin',
                ],
                [
                    'label' => 'Basis Pemilih Pasti PKS',
                    'value' => "{$pastiRelawan} Pemilih",
                    'subvalue' => "{$pastiRelawanPct}% Respon Positif Memilih PKS",
                    'progress' => $pastiRelawanPct,
                    'color' => 'emerald',
                    'icon' => 'Award',
                ],
                [
                    'label' => 'Pencapaian Target KK',
                    'value' => "{$totalKkRelawan} / {$targetKk} KK",
                    'subvalue' => "{$targetPct}% Target Tercapai",
                    'progress' => $targetPct,
                    'color' => 'purple',
                    'icon' => 'CheckCircle2',
                ],
            ];

            $charts = [
                'type' => 'relawan',
                'dukungan_donut' => [
                    ['name' => 'Pasti PKS', 'value' => (int) ($statusCounts['pasti'] ?? 0), 'color' => '#10B981'],
                    ['name' => 'Potensial', 'value' => (int) ($statusCounts['potensial'] ?? 0), 'color' => '#0EA5E9'],
                    ['name' => 'Ragu-ragu', 'value' => (int) ($statusCounts['ragu'] ?? 0), 'color' => '#F59E0B'],
                    ['name' => 'Menolak', 'value' => (int) ($statusCounts['menolak'] ?? 0), 'color' => '#EF4444'],
                ],
            ];
        }

        return Inertia::render('Dashboard', [
            'territoryLabel' => $territoryLabel,
            'greeting' => $greeting,
            'reminder' => $reminder,
            'stats' => $stats,
            'charts' => $charts,
        ]);
    }
}
