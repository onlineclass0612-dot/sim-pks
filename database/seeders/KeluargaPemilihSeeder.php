<?php

namespace Database\Seeders;

use App\Models\Household;
use App\Models\Kunjungan;
use App\Models\MasterWilayah;
use App\Models\Pemilih;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class KeluargaPemilihSeeder extends Seeder
{
    /**
     * Seed 5 hingga 10 Keluarga (Household) per Desa.
     * Masing-masing beranggotakan 3-5 Pemilih dengan status beragam (Pasti, Potensial, Ragu, Menolak)
     * dan titik koordinat lokasi GPS nyata.
     */
    public function run(): void
    {
        $allDesas = MasterWilayah::where('tingkat', 'desa')->get();
        $relawanByDesa = User::where('role', 'relawan')->get()->groupBy('wilayah_id');

        // Titik acuan koordinat dasar per Dapil di Kabupaten Bondowoso
        $dapilCoords = [
            1 => ['lat' => -7.9150000, 'lng' => 113.8210000],
            2 => ['lat' => -7.8850000, 'lng' => 113.7950000],
            3 => ['lat' => -7.9350000, 'lng' => 113.9850000],
            4 => ['lat' => -7.9850000, 'lng' => 113.8050000],
            5 => ['lat' => -7.9250000, 'lng' => 113.9150000],
        ];

        // Daftar Nama Kepala Keluarga Indonesia Bersih (Tanpa Tanda Kurung)
        $namaKepalaKeluarga = [
            'H. Sukardi', 'Slamet Riyadi', 'Hendro Siswanto', 'Bambang Irawan', 'Agus Salim',
            'Subur Santoso', 'Supriyadi', 'Hadi Purnomo', 'Joko Susilo', 'Hasan Basri',
            'Suryono', 'Sugeng Raharjo', 'Sugiono', 'Mahfud Efendi', 'Zainal Arifin',
            'Samsul Huda', 'Achmad Syafi\'i', 'Mukhlis', 'Khoirul Anam', 'Budi Santoso'
        ];

        // Daftar Nama Istri Indonesia
        $namaIstri = [
            'Hj. Aminah', 'Siti Maimunah', 'Nur Fatimah', 'Endang Sulastri', 'Dewi Lestari',
            'Sri Wahyuni', 'Lilik Hidayati', 'Rina Wulandari', 'Umi Kulsum', 'Kholifah',
            'Titik Rahayu', 'Yuli Astuti', 'Sunarsih', 'Sulastri', 'Anik Wijayanti'
        ];

        // Daftar Nama Anak / Pemilih Muda
        $namaAnak = [
            'Ahmad Fikri', 'Farhan Salim', 'Muhammad Rizky', 'Dwi Handayani', 'Bayu Pratama',
            'Nurul Izzah', 'Dimas Anggara', 'Aditya Nugraha', 'Fajar Ramadhan', 'Rizka Amalia',
            'Ilham Maulana', 'Wahyu Setiawan', 'Anisa Fitri', 'Gita Permata', 'Bagus Saputra'
        ];

        $statusList = ['pasti', 'potensial', 'ragu', 'menolak'];

        $catatanAspirasi = [
            'pasti' => [
                'Komitmen penuh coblos PKS, simpatisan lama partai.',
                'Keluarga kader pelopor, siap mengajak tetangga sekitar.',
                'Apresiasi konsistensi posko advokasi rakyat PKS.',
                'Siap menjadi penggerak TPS di lingkungan RT setempat.',
            ],
            'potensial' => [
                'Menyambut baik brosur dan program ketenagakerjaan UMKM.',
                'Tertarik program beasiswa dan pelatihan wirausaha muda.',
                'Berminat dengan gagasan pemberdayaan petani kopi lokal.',
                'Terbuka memilih setelah silaturahim kedua tatap muka.',
            ],
            'ragu' => [
                'Menunggu paparan visi misi ekonomi konkret di tingkat desa.',
                'Pemilih mengambang, masih membandingkan rekam jejak caleg.',
                'Belum menentukan pilihan pasti, menunggu arahan tokoh masyarakat.',
                'Cenderung pasif, memerlukan pendekatan personal lebih intensif.',
            ],
            'menolak' => [
                'Memiliki hubungan kekerabatan dengan pengurus partai kompetitor.',
                'Mengikuti arahan pilihan politik seragam dari keluarga besar.',
                'Afiliasi tradisional dengan kubu partai lain.',
                'Menolak sosialisasi politik secara sopan.',
            ],
        ];

        $alamatPatokanList = [
            'Depan Masjid Baiturrahman', 'Sebelah Bengkel Las Jaya', 'Gang Melati dekat Pos Ronda',
            'Dekat Lapangan Voli Desa', 'Pagar Hijau Rumah Tingkat', 'Kawasan Pertokoan Barat Pasar',
            'Dekat Balai Pertemuan RW', 'Samping Kios Pupuk Tani', 'Dekat Madrasah Ibtidaiyah',
            'Gang Mawar Nomor 12', 'Sebelah Warung Berkah', 'Belakang Koperasi Simpan Pinjam'
        ];

        DB::beginTransaction();
        try {
            foreach ($allDesas as $dIndex => $desa) {
                $baseCoord = $dapilCoords[$desa->dapil_id] ?? ['lat' => -7.9150000, 'lng' => 113.8210000];

                // Titik acuan desa
                $desaLat = $baseCoord['lat'] + ((($dIndex % 10) - 5) * 0.008);
                $desaLng = $baseCoord['lng'] + (((($dIndex * 3) % 10) - 5) * 0.008);

                $desaRelawans = $relawanByDesa->get($desa->id);
                $fallbackRelawan = $desaRelawans ? $desaRelawans->first() : User::where('role', 'relawan')->first();

                // 5 hingga 10 keluarga tiap desa
                $householdCount = rand(5, 10);

                for ($f = 1; $f <= $householdCount; $f++) {
                    $relawan = $desaRelawans ? $desaRelawans->random() : $fallbackRelawan;
                    $kkCode = 'KK-' . $desa->id . '-' . str_pad($f, 5, '0', STR_PAD_LEFT);

                    // Titik koordinat GPS keluarga (radius ~50-250m dari titik desa)
                    $lat = round($desaLat + (rand(-15, 15) * 0.0003), 7);
                    $lng = round($desaLng + (rand(-15, 15) * 0.0003), 7);

                    $kepalaKeluargaName = $namaKepalaKeluarga[($dIndex + $f) % count($namaKepalaKeluarga)];
                    $patokan = $alamatPatokanList[($dIndex + $f) % count($alamatPatokanList)] . ' RT 0' . rand(1, 4);

                    $hh = Household::updateOrCreate(
                        ['kk_sementara' => $kkCode],
                        [
                            'desa_id' => $desa->id,
                            'rt' => str_pad(rand(1, 8), 3, '0', STR_PAD_LEFT),
                            'rw' => str_pad(rand(1, 4), 3, '0', STR_PAD_LEFT),
                            'alamat_patokan' => $patokan,
                            'kepala_keluarga_alias' => $kepalaKeluargaName,
                            'latitude' => $lat,
                            'longitude' => $lng,
                            'relawan_id' => $relawan?->id,
                        ]
                    );

                    // 3 hingga 5 Anggota per Keluarga
                    $memberCount = rand(3, 5);

                    for ($m = 1; $m <= $memberCount; $m++) {
                        $nikCode = 'NIK-' . $kkCode . '-' . str_pad($m, 2, '0', STR_PAD_LEFT);

                        if ($m === 1) {
                            $hub = 'kepala_keluarga';
                            $jk = 'L';
                            $nama = $kepalaKeluargaName;
                        } elseif ($m === 2) {
                            $hub = 'istri';
                            $jk = 'P';
                            $nama = $namaIstri[($dIndex + $f + $m) % count($namaIstri)];
                        } else {
                            $hub = 'anak';
                            $jk = (rand(1, 2) === 1) ? 'L' : 'P';
                            $nama = $namaAnak[($dIndex + $f + $m) % count($namaAnak)];
                        }

                        // Distribusi status 4 warna (Pasti, Potensial, Ragu, Menolak)
                        $status = $statusList[($f + $m) % 4];
                        $aspirasiPool = $catatanAspirasi[$status];
                        $catatan = $aspirasiPool[array_rand($aspirasiPool)];

                        Pemilih::updateOrCreate(
                            ['nik_sementara' => $nikCode],
                            [
                                'household_id' => $hh->id,
                                'nama' => $nama,
                                'jenis_kelamin' => $jk,
                                'hubungan_keluarga' => $hub,
                                'status_dukungan' => $status,
                                'catatan_aspirasi' => $catatan,
                            ]
                        );
                    }

                    // Riwayat Kunjungan Door-to-Door oleh Relawan Desa
                    if ($relawan) {
                        Kunjungan::create([
                            'relawan_id' => $relawan->id,
                            'household_id' => $hh->id,
                            'latitude_checkin' => $lat,
                            'longitude_checkin' => $lng,
                            'waktu_kunjungan' => now()->subDays(rand(1, 12))->setTime(rand(8, 17), rand(0, 59)),
                            'catatan' => 'Silaturahim tatap muka & pendataan profil aspirasi keluarga.',
                        ]);
                    }
                }
            }
            DB::commit();
        } catch (\Throwable $e) {
            DB::rollBack();
            throw $e;
        }
    }
}
