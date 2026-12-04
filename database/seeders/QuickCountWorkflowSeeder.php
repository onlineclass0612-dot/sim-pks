<?php

namespace Database\Seeders;

use App\Models\CheckinSaksi;
use App\Models\HasilTps;
use App\Models\LogPerubahan;
use App\Models\MasterPartai;
use App\Models\MasterTps;
use App\Models\SuaraTps;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class QuickCountWorkflowSeeder extends Seeder
{
    /**
     * Seed Data Alur Kerja Quick Count (Check-in Saksi, C1 Plano, dan Suara Partai).
     * Meliputi status: Terverifikasi, Dikirim (Antrean), dan Ditolak (Perlu Revisi).
     */
    public function run(): void
    {
        $adminDpk = User::where('role', 'admin_dpk')->first();
        $partais = MasterPartai::all()->keyBy('singkatan');

        if ($partais->isEmpty()) {
            return;
        }

        // Ambil sampel TPS dari berbagai Dapil
        $sampleTps = MasterTps::with(['desa', 'saksi'])->whereHas('saksi')->limit(12)->get();

        if ($sampleTps->isEmpty()) {
            return;
        }

        DB::beginTransaction();
        try {
            foreach ($sampleTps as $index => $tps) {
                $saksi = $tps->saksi->first();
                if (!$saksi) {
                    continue;
                }

                // 1. Check-in Saksi (Variasi metode: GPS, Google Maps, Darurat)
                if ($index % 3 === 0) {
                    $metode = 'gps';
                    $lat = $tps->latitude;
                    $lng = $tps->longitude;
                    $gmapsUrl = null;
                    $alasan = null;
                } elseif ($index % 3 === 1) {
                    $metode = 'gmaps_link';
                    $lat = null;
                    $lng = null;
                    $gmapsUrl = 'https://maps.app.goo.gl/TpsDemo' . $tps->id;
                    $alasan = null;
                } else {
                    $metode = 'darurat_alasan';
                    $lat = null;
                    $lng = null;
                    $gmapsUrl = null;
                    $alasan = 'Lokasi di daerah perbukitan lereng gunung, check-in dilakukan saat sinyal tertangkap di balai desa.';
                }

                CheckinSaksi::updateOrCreate(
                    ['saksi_id' => $saksi->id, 'tps_id' => $tps->id],
                    [
                        'metode_checkin' => $metode,
                        'latitude' => $lat,
                        'longitude' => $lng,
                        'gmaps_url' => $gmapsUrl,
                        'alasan_darurat' => $alasan,
                        'waktu_checkin' => now()->subHours(6 - ($index % 3)),
                    ]
                );

                // 2. Hasil C1 Plano
                // Status bervariasi: index 0-8 Terverifikasi, index 9-10 Dikirim (antrean), index 11 Ditolak
                if ($index >= 11) {
                    $status = 'ditolak';
                    $catatanVerifikasi = 'Foto formulir C1 buram pada baris perolehan suara partai, angka tidak terbaca jelas. Mohon foto ulang dengan pencahayaan terang.';
                    $verifiedBy = $adminDpk?->id;
                    $verifiedAt = now()->subHours(1);
                } elseif ($index >= 9) {
                    $status = 'dikirim';
                    $catatanVerifikasi = null;
                    $verifiedBy = null;
                    $verifiedAt = null;
                } else {
                    $status = 'terverifikasi';
                    $catatanVerifikasi = 'Angka perolehan suara plano telah diverifikasi sah dan cocok dengan tanda tangan KPPS.';
                    $verifiedBy = $adminDpk?->id;
                    $verifiedAt = now()->subHours(rand(1, 4));
                }

                $suaraSah = rand(170, 220);
                $suaraTidakSah = rand(8, 20);
                $totalHadir = $suaraSah + $suaraTidakSah;
                $dptHadir = $totalHadir - rand(2, 6);
                $dptbHadir = rand(1, 4);
                $dpkHadir = $totalHadir - $dptHadir - $dptbHadir;

                $hasil = HasilTps::updateOrCreate(
                    ['tps_id' => $tps->id],
                    [
                        'saksi_id' => $saksi->id,
                        'suara_sah' => $suaraSah,
                        'suara_tidak_sah' => $suaraTidakSah,
                        'total_pengguna_hak_pilih' => $totalHadir,
                        'dpt_hadir' => $dptHadir,
                        'dptb_hadir' => $dptbHadir,
                        'dpk_hadir' => max(0, $dpkHadir),
                        'foto_c1_url' => 'https://images.unsplash.com/photo-1540910419892-4a36d2c3266c?auto=format&fit=crop&w=800&q=80',
                        'status' => $status,
                        'catatan_verifikasi' => $catatanVerifikasi,
                        'verified_by' => $verifiedBy,
                        'verified_at' => $verifiedAt,
                    ]
                );

                // 3. Distribusi Suara Partai Konsisten Secara Matematis (Sum Suara Partai == Suara Sah)
                $sisaSuara = $suaraSah;
                $pksVotes = (int) round($suaraSah * (rand(30, 42) / 100)); // PKS memperoleh 30-42% suara
                $sisaSuara -= $pksVotes;

                $partaiCount = $partais->count();
                $nonPksPartais = $partais->where('is_pks', false)->values();
                $nonPksCount = $nonPksPartais->count();

                // Simpan suara PKS
                if (isset($partais['PKS'])) {
                    SuaraTps::updateOrCreate(
                        ['hasil_tps_id' => $hasil->id, 'partai_id' => $partais['PKS']->id],
                        ['jumlah_suara' => $pksVotes]
                    );
                }

                // Bagikan sisa suara ke partai lainnya
                for ($p = 0; $p < $nonPksCount; $p++) {
                    $targetPartai = $nonPksPartais[$p];
                    if ($p === $nonPksCount - 1) {
                        $alokasi = max(0, $sisaSuara);
                    } else {
                        $share = (int) round($sisaSuara / ($nonPksCount - $p + rand(-1, 1)));
                        $alokasi = max(0, min($sisaSuara, $share));
                        $sisaSuara -= $alokasi;
                    }

                    SuaraTps::updateOrCreate(
                        ['hasil_tps_id' => $hasil->id, 'partai_id' => $targetPartai->id],
                        ['jumlah_suara' => $alokasi]
                    );
                }

                // 4. Catat Log Forensik
                LogPerubahan::create([
                    'tabel_nama' => 'hasil_tps',
                    'record_id' => $hasil->id,
                    'user_id' => $saksi->id,
                    'aksi' => 'INSERT',
                    'data_lama' => null,
                    'data_baru' => [
                        'tps_id' => $hasil->tps_id,
                        'suara_sah' => $hasil->suara_sah,
                        'suara_tidak_sah' => $hasil->suara_tidak_sah,
                        'status' => $hasil->status,
                    ],
                    'alasan' => 'Entri formulir C1 plano hasil pemungutan suara TPS oleh saksi.',
                    'ip_address' => '127.0.0.1',
                    'created_at' => now()->subHours(rand(2, 5)),
                ]);
            }

            DB::commit();
        } catch (\Throwable $e) {
            DB::rollBack();
            throw $e;
        }
    }
}
