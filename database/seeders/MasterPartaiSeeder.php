<?php

namespace Database\Seeders;

use App\Models\MasterPartai;
use Illuminate\Database\Seeder;

class MasterPartaiSeeder extends Seeder
{
    /**
     * Seed Daftar Partai Politik Resmi Peserta Pemilu.
     */
    public function run(): void
    {
        $partaiList = [
            ['nomor_urut' => 1, 'singkatan' => 'PKB', 'nama_partai' => 'Partai Kebangkitan Bangsa', 'warna_hex' => '#007A3D', 'is_pks' => false],
            ['nomor_urut' => 2, 'singkatan' => 'GERINDRA', 'nama_partai' => 'Partai Gerakan Indonesia Raya', 'warna_hex' => '#B22222', 'is_pks' => false],
            ['nomor_urut' => 3, 'singkatan' => 'PDIP', 'nama_partai' => 'Partai Demokrasi Indonesia Perjuangan', 'warna_hex' => '#D60000', 'is_pks' => false],
            ['nomor_urut' => 4, 'singkatan' => 'GOLKAR', 'nama_partai' => 'Partai Golongan Karya', 'warna_hex' => '#FFD700', 'is_pks' => false],
            ['nomor_urut' => 5, 'singkatan' => 'NASDEM', 'nama_partai' => 'Partai NasDem', 'warna_hex' => '#002B49', 'is_pks' => false],
            ['nomor_urut' => 8, 'singkatan' => 'PKS', 'nama_partai' => 'Partai Keadilan Sejahtera', 'warna_hex' => '#F97316', 'is_pks' => true],
            ['nomor_urut' => 10, 'singkatan' => 'HANURA', 'nama_partai' => 'Partai Hati Nurani Rakyat', 'warna_hex' => '#A0522D', 'is_pks' => false],
            ['nomor_urut' => 12, 'singkatan' => 'PAN', 'nama_partai' => 'Partai Amanat Nasional', 'warna_hex' => '#0047AB', 'is_pks' => false],
            ['nomor_urut' => 14, 'singkatan' => 'DEMOKRAT', 'nama_partai' => 'Partai Demokrat', 'warna_hex' => '#00008B', 'is_pks' => false],
            ['nomor_urut' => 17, 'singkatan' => 'PPP', 'nama_partai' => 'Partai Persatuan Pembangunan', 'warna_hex' => '#2E8B57', 'is_pks' => false],
        ];

        foreach ($partaiList as $partai) {
            MasterPartai::updateOrCreate(
                ['nomor_urut' => $partai['nomor_urut']],
                [
                    'nama_partai' => $partai['nama_partai'],
                    'singkatan' => $partai['singkatan'],
                    'warna_hex' => $partai['warna_hex'],
                    'is_pks' => $partai['is_pks'],
                ]
            );
        }
    }
}
