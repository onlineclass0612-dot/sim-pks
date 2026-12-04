<?php

namespace Database\Seeders;

use App\Models\MasterDapil;
use App\Models\MasterWilayah;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class MasterWilayahSeeder extends Seeder
{
    /**
     * Seed Data Master Dapil, 23 Kecamatan, dan 4-7 Desa per Kecamatan di Kabupaten Bondowoso.
     * Bersih dari tanda kurung dan teks penjelas di dalamnya.
     */
    public function run(): void
    {
        // 1. Seed 5 Dapil Resmi Kabupaten Bondowoso
        $dapilData = [
            ['nama' => 'DAPIL BONDOWOSO 1', 'nomor_urut' => 1, 'alokasi_kursi' => 9],
            ['nama' => 'DAPIL BONDOWOSO 2', 'nomor_urut' => 2, 'alokasi_kursi' => 9],
            ['nama' => 'DAPIL BONDOWOSO 3', 'nomor_urut' => 3, 'alokasi_kursi' => 9],
            ['nama' => 'DAPIL BONDOWOSO 4', 'nomor_urut' => 4, 'alokasi_kursi' => 9],
            ['nama' => 'DAPIL BONDOWOSO 5', 'nomor_urut' => 5, 'alokasi_kursi' => 9],
        ];

        $dapilMap = [];
        foreach ($dapilData as $d) {
            $dapil = MasterDapil::updateOrCreate(
                ['nama' => $d['nama']],
                ['nomor_urut' => $d['nomor_urut'], 'alokasi_kursi' => $d['alokasi_kursi']]
            );
            $dapilMap[$d['nomor_urut']] = $dapil->id;
        }

        // 2. Daftar 23 Kecamatan dan 4-7 Desa Realistis per Kecamatan
        $kecamatanDesaList = [
            // Dapil 1
            [
                'id' => '35.11.01',
                'nama' => 'Bondowoso',
                'dapil_id' => $dapilMap[1],
                'desa' => [
                    ['id' => '35.11.01.1001', 'nama' => 'Dabasah'],
                    ['id' => '35.11.01.1002', 'nama' => 'Kotakulon'],
                    ['id' => '35.11.01.1003', 'nama' => 'Blindungan'],
                    ['id' => '35.11.01.1004', 'nama' => 'Badean'],
                    ['id' => '35.11.01.1005', 'nama' => 'Nangkaan'],
                    ['id' => '35.11.01.1006', 'nama' => 'Kademangan'],
                ],
            ],
            [
                'id' => '35.11.02',
                'nama' => 'Tenggarang',
                'dapil_id' => $dapilMap[1],
                'desa' => [
                    ['id' => '35.11.02.2001', 'nama' => 'Tenggarang'],
                    ['id' => '35.11.02.2002', 'nama' => 'Bataan'],
                    ['id' => '35.11.02.2003', 'nama' => 'Locancang'],
                    ['id' => '35.11.02.2004', 'nama' => 'Dawuhan'],
                    ['id' => '35.11.02.2005', 'nama' => 'Gebang'],
                    ['id' => '35.11.02.2006', 'nama' => 'Kasemek'],
                    ['id' => '35.11.02.2007', 'nama' => 'Pekarangan'],
                ],
            ],
            [
                'id' => '35.11.03',
                'nama' => 'Wonosari',
                'dapil_id' => $dapilMap[1],
                'desa' => [
                    ['id' => '35.11.03.2001', 'nama' => 'Wonosari'],
                    ['id' => '35.11.03.2002', 'nama' => 'Traktakan'],
                    ['id' => '35.11.03.2003', 'nama' => 'Kapuran'],
                    ['id' => '35.11.03.2004', 'nama' => 'Tangsil Timur'],
                    ['id' => '35.11.03.2005', 'nama' => 'Paserpan'],
                    ['id' => '35.11.03.2006', 'nama' => 'Sumberkalong'],
                ],
            ],

            // Dapil 5 (PKPU No. 6/2023 — Barat Laut: Binakal, Curahdami, Pakem, Taman Krocok, Tegalampel, Wringin)
            [
                'id' => '35.11.04',
                'nama' => 'Curahdami',
                'dapil_id' => $dapilMap[5],
                'desa' => [
                    ['id' => '35.11.04.2001', 'nama' => 'Curahdami'],
                    ['id' => '35.11.04.2002', 'nama' => 'Poncogati'],
                    ['id' => '35.11.04.2003', 'nama' => 'Petung'],
                    ['id' => '35.11.04.2004', 'nama' => 'Kupang'],
                    ['id' => '35.11.04.2005', 'nama' => 'Sumbersuko'],
                    ['id' => '35.11.04.2006', 'nama' => 'Pakuwesi'],
                ],
            ],
            [
                'id' => '35.11.05',
                'nama' => 'Binakal',
                'dapil_id' => $dapilMap[5],
                'desa' => [
                    ['id' => '35.11.05.2001', 'nama' => 'Binakal'],
                    ['id' => '35.11.05.2002', 'nama' => 'Baratan'],
                    ['id' => '35.11.05.2003', 'nama' => 'Bendelan'],
                    ['id' => '35.11.05.2004', 'nama' => 'Gadingsari'],
                    ['id' => '35.11.05.2005', 'nama' => 'Jeruk Soksok'],
                ],
            ],
            [
                'id' => '35.11.06',
                'nama' => 'Pakem',
                'dapil_id' => $dapilMap[5],
                'desa' => [
                    ['id' => '35.11.06.2001', 'nama' => 'Pakem'],
                    ['id' => '35.11.06.2002', 'nama' => 'Patemon'],
                    ['id' => '35.11.06.2003', 'nama' => 'Sumberdumpyong'],
                    ['id' => '35.11.06.2004', 'nama' => 'Ardisaeng'],
                    ['id' => '35.11.06.2005', 'nama' => 'Andungsari'],
                ],
            ],
            [
                'id' => '35.11.07',
                'nama' => 'Wringin',
                'dapil_id' => $dapilMap[5],
                'desa' => [
                    ['id' => '35.11.07.2001', 'nama' => 'Wringin'],
                    ['id' => '35.11.07.2002', 'nama' => 'Jatitamban'],
                    ['id' => '35.11.07.2003', 'nama' => 'Jatisari'],
                    ['id' => '35.11.07.2004', 'nama' => 'Gubrih'],
                    ['id' => '35.11.07.2005', 'nama' => 'Glingseran'],
                    ['id' => '35.11.07.2006', 'nama' => 'Banyuputih'],
                ],
            ],
            [
                'id' => '35.11.08',
                'nama' => 'Tegalampel',
                'dapil_id' => $dapilMap[5],
                'desa' => [
                    ['id' => '35.11.08.2001', 'nama' => 'Sekarputih'],
                    ['id' => '35.11.08.2002', 'nama' => 'Mandiro'],
                    ['id' => '35.11.08.2003', 'nama' => 'Tanggulangin'],
                    ['id' => '35.11.08.2004', 'nama' => 'Karanganyar'],
                    ['id' => '35.11.08.2005', 'nama' => 'Klabang Agung'],
                ],
            ],
            [
                'id' => '35.11.09',
                'nama' => 'Taman Krocok',
                'dapil_id' => $dapilMap[5],
                'desa' => [
                    ['id' => '35.11.09.2001', 'nama' => 'Taman'],
                    ['id' => '35.11.09.2002', 'nama' => 'Kemuning'],
                    ['id' => '35.11.09.2003', 'nama' => 'Kretek'],
                    ['id' => '35.11.09.2004', 'nama' => 'Paguan'],
                    ['id' => '35.11.09.2005', 'nama' => 'Sumberkokap'],
                ],
            ],

            // Dapil 2 (PKPU No. 6/2023 — Utara / Timur Laut: Botolinggo, Cermee, Klabang, Prajekan, Tapen)
            [
                'id' => '35.11.10',
                'nama' => 'Klabang',
                'dapil_id' => $dapilMap[2],
                'desa' => [
                    ['id' => '35.11.10.2001', 'nama' => 'Klabang'],
                    ['id' => '35.11.10.2002', 'nama' => 'Besuk'],
                    ['id' => '35.11.10.2003', 'nama' => 'Blimbing'],
                    ['id' => '35.11.10.2004', 'nama' => 'Klampokan'],
                    ['id' => '35.11.10.2005', 'nama' => 'Leprak'],
                ],
            ],
            // Dapil 3 (PKPU No. 6/2023 — Tenggara / Ijen: Ijen, Pujer, Sukosari, Sumber Wringin, Tlogosari)
            [
                'id' => '35.11.11',
                'nama' => 'Ijen',
                'dapil_id' => $dapilMap[3],
                'desa' => [
                    ['id' => '35.11.11.2001', 'nama' => 'Sempol'],
                    ['id' => '35.11.11.2002', 'nama' => 'Kalianyar'],
                    ['id' => '35.11.11.2003', 'nama' => 'Kalisat'],
                    ['id' => '35.11.11.2004', 'nama' => 'Jampit'],
                    ['id' => '35.11.11.2005', 'nama' => 'Kaligedang'],
                ],
            ],
            [
                'id' => '35.11.12',
                'nama' => 'Sukosari',
                'dapil_id' => $dapilMap[3],
                'desa' => [
                    ['id' => '35.11.12.2001', 'nama' => 'Sukosari Lor'],
                    ['id' => '35.11.12.2002', 'nama' => 'Nogosari'],
                    ['id' => '35.11.12.2003', 'nama' => 'Pecalongan'],
                    ['id' => '35.11.12.2004', 'nama' => 'Kerang'],
                ],
            ],
            [
                'id' => '35.11.13',
                'nama' => 'Sumber Wringin',
                'dapil_id' => $dapilMap[3],
                'desa' => [
                    ['id' => '35.11.13.2001', 'nama' => 'Sumberwringin'],
                    ['id' => '35.11.13.2002', 'nama' => 'Tegaljati'],
                    ['id' => '35.11.13.2003', 'nama' => 'Sukorejo'],
                    ['id' => '35.11.13.2004', 'nama' => 'Rejoagung'],
                ],
            ],
            // Dapil 2 (lanjutan: Tapen)
            [
                'id' => '35.11.14',
                'nama' => 'Tapen',
                'dapil_id' => $dapilMap[2],
                'desa' => [
                    ['id' => '35.11.14.2001', 'nama' => 'Tapen'],
                    ['id' => '35.11.14.2002', 'nama' => 'Jurang Sapi'],
                    ['id' => '35.11.14.2003', 'nama' => 'Wonokusumo'],
                    ['id' => '35.11.14.2004', 'nama' => 'Cindogo'],
                    ['id' => '35.11.14.2005', 'nama' => 'Gunung Anyar'],
                    ['id' => '35.11.14.2006', 'nama' => 'Taal'],
                ],
            ],

            // Dapil 4 (PKPU No. 6/2023 — Selatan: Grujugan, Jambesari Darus Sholah, Maesan, Tamanan)
            [
                'id' => '35.11.15',
                'nama' => 'Maesan',
                'dapil_id' => $dapilMap[4],
                'desa' => [
                    ['id' => '35.11.15.2001', 'nama' => 'Maesan'],
                    ['id' => '35.11.15.2002', 'nama' => 'Penanggungan'],
                    ['id' => '35.11.15.2003', 'nama' => 'Gambangan'],
                    ['id' => '35.11.15.2004', 'nama' => 'Gunungsari'],
                    ['id' => '35.11.15.2005', 'nama' => 'Pujer Baru'],
                ],
            ],
            [
                'id' => '35.11.16',
                'nama' => 'Grujugan',
                'dapil_id' => $dapilMap[4],
                'desa' => [
                    ['id' => '35.11.16.2001', 'nama' => 'Taman'],
                    ['id' => '35.11.16.2002', 'nama' => 'Kejayan'],
                    ['id' => '35.11.16.2003', 'nama' => 'Tegalmijin'],
                    ['id' => '35.11.16.2004', 'nama' => 'Kabuaran'],
                    ['id' => '35.11.16.2005', 'nama' => 'Sumber Pandan'],
                ],
            ],
            [
                'id' => '35.11.17',
                'nama' => 'Tamanan',
                'dapil_id' => $dapilMap[4],
                'desa' => [
                    ['id' => '35.11.17.2001', 'nama' => 'Tamanan'],
                    ['id' => '35.11.17.2002', 'nama' => 'Kalianyar'],
                    ['id' => '35.11.17.2003', 'nama' => 'Sukosari'],
                    ['id' => '35.11.17.2004', 'nama' => 'Karang Melok'],
                    ['id' => '35.11.17.2005', 'nama' => 'Mengen'],
                ],
            ],
            [
                'id' => '35.11.18',
                'nama' => 'Jambesari Darus Sholah',
                'dapil_id' => $dapilMap[4],
                'desa' => [
                    ['id' => '35.11.18.2001', 'nama' => 'Jambesari'],
                    ['id' => '35.11.18.2002', 'nama' => 'Pucanganom'],
                    ['id' => '35.11.18.2003', 'nama' => 'Sumberjeruk'],
                    ['id' => '35.11.18.2004', 'nama' => 'Pengarang'],
                    ['id' => '35.11.18.2005', 'nama' => 'Pejagan'],
                ],
            ],

            // Dapil 3 (lanjutan: Pujer & Tlogosari)
            [
                'id' => '35.11.19',
                'nama' => 'Pujer',
                'dapil_id' => $dapilMap[3],
                'desa' => [
                    ['id' => '35.11.19.2001', 'nama' => 'Mengok'],
                    ['id' => '35.11.19.2002', 'nama' => 'Kejayan'],
                    ['id' => '35.11.19.2003', 'nama' => 'Padasan'],
                    ['id' => '35.11.19.2004', 'nama' => 'Sukokerto'],
                    ['id' => '35.11.19.2005', 'nama' => 'Randucangkring'],
                    ['id' => '35.11.19.2006', 'nama' => 'Sukowono'],
                ],
            ],
            [
                'id' => '35.11.20',
                'nama' => 'Tlogosari',
                'dapil_id' => $dapilMap[3],
                'desa' => [
                    ['id' => '35.11.20.2001', 'nama' => 'Tlogosari'],
                    ['id' => '35.11.20.2002', 'nama' => 'Pakisan'],
                    ['id' => '35.11.20.2003', 'nama' => 'Sulek'],
                    ['id' => '35.11.20.2004', 'nama' => 'Jebung Selatan'],
                    ['id' => '35.11.20.2005', 'nama' => 'Kembang'],
                ],
            ],
            // Dapil 2 (lanjutan: Prajekan, Cermee, Botolinggo)
            [
                'id' => '35.11.21',
                'nama' => 'Prajekan',
                'dapil_id' => $dapilMap[2],
                'desa' => [
                    ['id' => '35.11.21.2001', 'nama' => 'Prajekan Kidul'],
                    ['id' => '35.11.21.2002', 'nama' => 'Prajekan Lor'],
                    ['id' => '35.11.21.2003', 'nama' => 'Tarum'],
                    ['id' => '35.11.21.2004', 'nama' => 'Walidono'],
                    ['id' => '35.11.21.2005', 'nama' => 'Sempol Prajekan'],
                ],
            ],
            [
                'id' => '35.11.22',
                'nama' => 'Cermee',
                'dapil_id' => $dapilMap[2],
                'desa' => [
                    ['id' => '35.11.22.2001', 'nama' => 'Cermee'],
                    ['id' => '35.11.22.2002', 'nama' => 'Batu Ampar'],
                    ['id' => '35.11.22.2003', 'nama' => 'Solor'],
                    ['id' => '35.11.22.2004', 'nama' => 'Ramban Kulon'],
                    ['id' => '35.11.22.2005', 'nama' => 'Bercak'],
                ],
            ],
            [
                'id' => '35.11.23',
                'nama' => 'Botolinggo',
                'dapil_id' => $dapilMap[2],
                'desa' => [
                    ['id' => '35.11.23.2001', 'nama' => 'Botolinggo'],
                    ['id' => '35.11.23.2002', 'nama' => 'Gayam'],
                    ['id' => '35.11.23.2003', 'nama' => 'Lanas'],
                    ['id' => '35.11.23.2004', 'nama' => 'Lumutan'],
                    ['id' => '35.11.23.2005', 'nama' => 'Klekehan'],
                ],
            ],
        ];

        DB::beginTransaction();
        try {
            foreach ($kecamatanDesaList as $kec) {
                // Simpan Kecamatan
                MasterWilayah::updateOrCreate(
                    ['id' => $kec['id']],
                    [
                        'parent_id' => null,
                        'tingkat' => 'kecamatan',
                        'nama' => $kec['nama'],
                        'dapil_id' => $kec['dapil_id'],
                    ]
                );

                // Simpan Desa-desa (4-7 Desa per Kecamatan)
                foreach ($kec['desa'] as $desa) {
                    MasterWilayah::updateOrCreate(
                        ['id' => $desa['id']],
                        [
                            'parent_id' => $kec['id'],
                            'tingkat' => 'desa',
                            'nama' => $desa['nama'],
                            'dapil_id' => $kec['dapil_id'],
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
