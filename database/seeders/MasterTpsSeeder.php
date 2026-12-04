<?php

namespace Database\Seeders;

use App\Models\MasterTps;
use App\Models\MasterWilayah;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class MasterTpsSeeder extends Seeder
{
    /**
     * Seed 3 hingga 5 TPS untuk setiap Desa di Kabupaten Bondowoso.
     * Dilengkapi alokasi DPT realistis dan koordinat GPS.
     */
    public function run(): void
    {
        $desaList = MasterWilayah::where('tingkat', 'desa')->get();

        // Titik acuan koordinat dasar per Dapil di Kabupaten Bondowoso
        $dapilCoords = [
            1 => ['lat' => -7.9150000, 'lng' => 113.8210000], // Kota Bondowoso & Tenggarang
            2 => ['lat' => -7.8850000, 'lng' => 113.7950000], // Curahdami & Wringin
            3 => ['lat' => -7.9350000, 'lng' => 113.9850000], // Tapen, Ijen, Sukosari
            4 => ['lat' => -7.9850000, 'lng' => 113.8050000], // Maesan, Grujugan, Tamanan
            5 => ['lat' => -7.9250000, 'lng' => 113.9150000], // Pujer, Tlogosari, Prajekan
        ];

        DB::beginTransaction();
        try {
            foreach ($desaList as $index => $desa) {
                $baseCoord = $dapilCoords[$desa->dapil_id] ?? ['lat' => -7.9150000, 'lng' => 113.8210000];

                // Jitter koordinat tingkat desa (~1-3 km offset)
                $desaLat = $baseCoord['lat'] + ((($index % 10) - 5) * 0.008);
                $desaLng = $baseCoord['lng'] + (((($index * 3) % 10) - 5) * 0.008);

                // Buat 3 hingga 5 TPS per desa
                // Untuk Desa Tenggarang ('35.11.02.2001') pastikan minimal ada nomor_tps 1 dan 2 untuk kompatibilitas test & demo
                $tpsCount = rand(3, 5);

                for ($nomorTps = 1; $nomorTps <= $tpsCount; $nomorTps++) {
                    $dptL = rand(105, 145);
                    $dptP = rand(105, 145);
                    $totalDpt = $dptL + $dptP;

                    // Offset mikro per TPS (~100-300 meter)
                    $tpsLat = $desaLat + (($nomorTps - 1) * 0.0015);
                    $tpsLng = $desaLng + (($nomorTps - 1) * 0.0015);

                    MasterTps::updateOrCreate(
                        ['desa_id' => $desa->id, 'nomor_tps' => $nomorTps],
                        [
                            'dpt_l' => $dptL,
                            'dpt_p' => $dptP,
                            'total_dpt' => $totalDpt,
                            'latitude' => round($tpsLat, 7),
                            'longitude' => round($tpsLng, 7),
                        ]
                    );
                }
            }
            DB::commit();
        } catch (\Throwable $e) {
            DB::rollBack();
            throw $e;
        }
    }
}
