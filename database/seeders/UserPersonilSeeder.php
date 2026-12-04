<?php

namespace Database\Seeders;

use App\Models\MasterTps;
use App\Models\MasterWilayah;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class UserPersonilSeeder extends Seeder
{
    /**
     * Seed Akun Struktural, 5-7 Relawan per Desa, dan Saksi TPS (1 TPS 1 Saksi).
     * Seluruh nama bersih tanpa tanda kurung penjelas.
     */
    public function run(): void
    {
        // Pre-compute hash sekali saja agar proses batch 1000+ akun selesai dalam 1 detik
        $passwordHash = Hash::make('password123');
        $pinHash = Hash::make('123456');

        $desaTenggarang = MasterWilayah::where('id', '35.11.02.2001')->first() ?? MasterWilayah::where('tingkat', 'desa')->first();
        $tps1Tenggarang = MasterTps::where('desa_id', $desaTenggarang?->id)->where('nomor_tps', 1)->first();
        $tps2Tenggarang = MasterTps::where('desa_id', $desaTenggarang?->id)->where('nomor_tps', 2)->first();

        // -------------------------------------------------------------------------
        // 1. SEED AKUN STRUKTURAL UTAMA (BERSIH DARI TANDA KURUNG)
        // -------------------------------------------------------------------------
        $structuralUsers = [
            // Admin Kabupaten/Kota (Role: admin_dpk)
            [
                'phone_number' => '081234567890',
                'name' => 'Budi Hartono',
                'email' => 'admin.kabupaten@pks-bondowoso.id',
                'role' => 'admin_dpk',
                'wilayah_id' => null,
                'tps_id' => null,
            ],
            // Admin DPC Kecamatan Tenggarang (Role: admin_dpc)
            [
                'phone_number' => '081234567891',
                'name' => 'Ust. Abdullah',
                'email' => 'admin.tenggarang@pks-bondowoso.id',
                'role' => 'admin_dpc',
                'wilayah_id' => '35.11.02',
                'tps_id' => null,
            ],
            // Operator DPRa Desa Tenggarang (Role: operator_dpra)
            [
                'phone_number' => '081234567894',
                'name' => 'Siti Rahmawati',
                'email' => 'operator.tenggarang@pks-bondowoso.id',
                'role' => 'operator_dpra',
                'wilayah_id' => $desaTenggarang?->id ?? '35.11.02.2001',
                'tps_id' => null,
            ],
        ];

        foreach ($structuralUsers as $u) {
            User::updateOrCreate(
                ['phone_number' => $u['phone_number']],
                [
                    'name' => $u['name'],
                    'email' => $u['email'],
                    'password' => $passwordHash,
                    'pin_hash' => $pinHash,
                    'role' => $u['role'],
                    'wilayah_id' => $u['wilayah_id'],
                    'tps_id' => $u['tps_id'],
                    'is_active' => true,
                ]
            );
        }

        // Bank Nama Realistis Indonesia
        $firstNames = [
            'Ahmad', 'Muhammad', 'Fajar', 'Dimas', 'Tri', 'Bambang', 'Rahmat', 'Agus',
            'Hendra', 'Joko', 'Arif', 'Zaki', 'Lukman', 'Wahyu', 'Dedi', 'Bayu', 'Eko',
            'Sigit', 'Doni', 'Ilham', 'Rizky', 'Firman', 'Galih', 'Bagus', 'Adi', 'Surya',
            'Wawan', 'Yudi', 'Rudi', 'Danang', 'Siti', 'Nurul', 'Dewi', 'Fitri', 'Rina'
        ];

        $lastNames = [
            'Hidayat', 'Saputra', 'Santoso', 'Wibowo', 'Pratama', 'Setiawan', 'Kurniawan',
            'Ramadhan', 'Nugroho', 'Utomo', 'Prasetyo', 'Firmansyah', 'Kusuma', 'Wijaya',
            'Permana', 'Hakim', 'Arifin', 'Syahputra', 'Cahyono', 'Subagyo', 'Pamungkas',
            'Anshori', 'Fauzi', 'Munandar', 'Sartika', 'Wulandari', 'Handayani', 'Maimunah'
        ];

        $getRandomName = function () use ($firstNames, $lastNames) {
            return $firstNames[array_rand($firstNames)] . ' ' . $lastNames[array_rand($lastNames)];
        };

        $allDesas = MasterWilayah::where('tingkat', 'desa')->get();
        $allTps = MasterTps::orderBy('desa_id')->orderBy('nomor_tps')->get();

        DB::beginTransaction();
        try {
            // -------------------------------------------------------------------------
            // 2. SEED SAKSI TPS (RASIO PERSIS 1 TPS = 1 SAKSI)
            // -------------------------------------------------------------------------
            $saksiCounter = 1;
            foreach ($allTps as $tps) {
                // Berikan nomor HP demo untuk TPS 1 & 2 Tenggarang demi kemudahan pengujian
                if ($tps->desa_id === '35.11.02.2001' && $tps->nomor_tps === 1) {
                    $phone = '081234567892';
                    $name = 'Hendra Saputra';
                } elseif ($tps->desa_id === '35.11.02.2001' && $tps->nomor_tps === 2) {
                    $phone = '081298765432';
                    $name = 'Joko Widodo';
                } else {
                    $phone = '0878' . str_pad($saksiCounter, 8, '0', STR_PAD_LEFT);
                    $name = $getRandomName();
                }

                User::updateOrCreate(
                    ['tps_id' => $tps->id],
                    [
                        'name' => $name,
                        'phone_number' => $phone,
                        'email' => 'saksi.' . $tps->id . '@pks-bondowoso.id',
                        'password' => $passwordHash,
                        'pin_hash' => $pinHash,
                        'role' => 'saksi',
                        'wilayah_id' => $tps->desa_id,
                        'is_active' => true,
                    ]
                );
                $saksiCounter++;
            }

            // -------------------------------------------------------------------------
            // 3. SEED 5 HINGGA 7 RELAWAN PER DESA
            // -------------------------------------------------------------------------
            $relawanCounter = 1;
            foreach ($allDesas as $desa) {
                $relawanCount = rand(5, 7);

                for ($r = 1; $r <= $relawanCount; $r++) {
                    // Berikan nomor HP demo untuk relawan pertama di Desa Tenggarang
                    if ($desa->id === '35.11.02.2001' && $r === 1) {
                        $phone = '081234567893';
                        $name = 'Ahmad Dani';
                    } elseif ($desa->id === '35.11.01.1001' && $r === 1) {
                        $phone = '081298765433';
                        $name = 'Rahmat Santoso';
                    } else {
                        $phone = '0877' . str_pad($relawanCounter, 8, '0', STR_PAD_LEFT);
                        $name = $getRandomName();
                    }

                    User::updateOrCreate(
                        ['phone_number' => $phone],
                        [
                            'name' => $name,
                            'email' => 'relawan.' . $desa->id . '.' . $r . '@pks-bondowoso.id',
                            'password' => $passwordHash,
                            'pin_hash' => $pinHash,
                            'role' => 'relawan',
                            'wilayah_id' => $desa->id,
                            'tps_id' => null,
                            'is_active' => true,
                        ]
                    );
                    $relawanCounter++;
                }
            }

            DB::commit();
        } catch (\Throwable $e) {
            DB::rollBack();
            throw $e;
        }
    }
}
