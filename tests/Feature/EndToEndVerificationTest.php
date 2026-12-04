<?php

namespace Tests\Feature;

use App\Models\BackupArsip;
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
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class EndToEndVerificationTest extends TestCase
{
    use RefreshDatabase;

    public function test_alur_lengkap_pemenangan_dan_quick_count_pemilu_bondowoso(): void
    {
        // 1. Inisialisasi Master Dapil & Wilayah Bondowoso
        $dapil1 = MasterDapil::create([
            'nama' => 'DAPIL BONDOWOSO 1',
            'nomor_urut' => 1,
            'alokasi_kursi' => 7,
        ]);

        $kecamatan = MasterWilayah::create([
            'id' => '35.11.01',
            'tingkat' => 'kecamatan',
            'nama' => 'Bondowoso',
            'dapil_id' => $dapil1->id,
        ]);

        $desa = MasterWilayah::create([
            'id' => '35.11.01.2001',
            'parent_id' => '35.11.01',
            'tingkat' => 'desa',
            'nama' => 'Dabasah',
            'dapil_id' => $dapil1->id,
        ]);

        $tps = MasterTps::create([
            'desa_id' => $desa->id,
            'nomor_tps' => 1,
            'total_dpt' => 250,
            'latitude' => -7.915,
            'longitude' => 113.821,
        ]);

        $partaiPks = MasterPartai::create([
            'nomor_urut' => 8,
            'nama_partai' => 'Partai Keadilan Sejahtera',
            'singkatan' => 'PKS',
            'warna_hex' => '#FF8000',
            'is_pks' => true,
        ]);

        $partaiPkb = MasterPartai::create([
            'nomor_urut' => 1,
            'nama_partai' => 'Partai Kebangkitan Bangsa',
            'singkatan' => 'PKB',
            'warna_hex' => '#008000',
            'is_pks' => false,
        ]);

        // 2. Setup Admin Kabupaten/Kota Pertama Kali
        $setupPayload = [
            'kode_aktivasi' => 'PKS-BDW-SETUP-2024',
            'name' => 'Haji Abdullah PKS',
            'auth_mode' => 'phone',
            'phone_number' => '081234567800',
            'pin' => '123456',
            'pin_confirmation' => '123456',
        ];

        $setupRes = $this->post('/setup', $setupPayload);
        $setupRes->assertRedirect(route('dashboard'));

        $admin = User::where('phone_number', '081234567800')->first();
        $this->assertNotNull($admin);
        $this->assertEquals('admin_dpk', $admin->role);

        // 3. Admin Membuat Akun Relawan dan Saksi TPS
        $relawan = User::create([
            'name' => 'Ahmad Relawan',
            'phone_number' => '081234567801',
            'pin_hash' => Hash::make('123456'),
            'role' => 'relawan',
            'wilayah_id' => $desa->id,
            'is_active' => true,
        ]);

        $saksi = User::create([
            'name' => 'Bambang Saksi TPS 01',
            'phone_number' => '081234567802',
            'pin_hash' => Hash::make('123456'),
            'role' => 'saksi',
            'tps_id' => $tps->id,
            'is_active' => true,
        ]);

        // 4. Relawan Melakukan Kunjungan Keluarga Door-to-Door & Pseudonimisasi
        $kunjunganPayload = [
            'desa_id' => $desa->id,
            'kepala_keluarga_alias' => 'Bapak Sugianto',
            'alamat_patokan' => 'Depan Masjid Nurul Huda RT 03',
            'rt' => '003',
            'rw' => '001',
            'latitude' => -7.9142,
            'longitude' => 113.8225,
            'catatan' => 'Keluarga mendukung program PKS untuk petani',
            'anggota' => [
                [
                    'nama' => 'Bapak Sugianto',
                    'jenis_kelamin' => 'L',
                    'hubungan_keluarga' => 'kepala_keluarga',
                    'status_dukungan' => 'pasti',
                ],
                [
                    'nama' => 'Ibu Halimah',
                    'jenis_kelamin' => 'P',
                    'hubungan_keluarga' => 'istri',
                    'status_dukungan' => 'pasti',
                ],
            ],
        ];

        $kunjunganRes = $this->actingAs($relawan)->post('/kunjungan', $kunjunganPayload);
        $kunjunganRes->assertRedirect();
        $kunjunganRes->assertSessionHas('success');

        $household = Household::where('kepala_keluarga_alias', 'Bapak Sugianto')->first();
        $this->assertNotNull($household);
        $this->assertStringStartsWith('KK-', $household->kk_sementara);
        $this->assertEquals(2, $household->pemilih()->count());

        // 5. Saksi Melakukan Check-in GPS di Lokasi TPS Bondowoso
        $checkinPayload = [
            'tps_id' => $tps->id,
            'metode_checkin' => 'gps',
            'latitude' => -7.9150,
            'longitude' => 113.8210,
        ];

        $checkinRes = $this->actingAs($saksi)->post('/qc/checkin', $checkinPayload);
        $checkinRes->assertRedirect();
        $checkinRes->assertSessionHas('success');
        $this->assertDatabaseHas('checkins_saksi', ['saksi_id' => $saksi->id, 'tps_id' => $tps->id]);

        // 6. Saksi Mengirim Rekapitulasi C1 Plano (100% Cocok Rumus Matematika)
        // PKS 130 + PKB 70 = 200 suara sah. Suara tidak sah = 10. Total Pengguna = 210 (<= 250 DPT)
        $c1Payload = [
            'tps_id' => $tps->id,
            'suara_sah' => 200,
            'suara_tidak_sah' => 10,
            'total_pengguna_hak_pilih' => 210,
            'action' => 'submit',
            'suara_partai' => [
                ['partai_id' => $partaiPks->id, 'jumlah_suara' => 130],
                ['partai_id' => $partaiPkb->id, 'jumlah_suara' => 70],
            ],
        ];

        $c1Res = $this->actingAs($saksi)->post('/qc/store', $c1Payload);
        $c1Res->assertRedirect();
        $c1Res->assertSessionHas('success');

        $hasilTps = HasilTps::where('tps_id', $tps->id)->first();
        $this->assertNotNull($hasilTps);
        $this->assertEquals('dikirim', $hasilTps->status);

        // 7. Admin Kabupaten/Kota Memverifikasi Formulir C1 Plano
        $verifRes = $this->actingAs($admin)->post("/qc/verifikasi/{$hasilTps->id}", [
            'action' => 'setujui',
        ]);
        $verifRes->assertRedirect();
        $hasilTps->refresh();
        $this->assertEquals('terverifikasi', $hasilTps->status);

        // 8. Live Quick Count Menampilkan Hasil Secara Real-Time
        $qcApiRes = $this->actingAs($admin)->getJson('/api/qc/realtime');
        $qcApiRes->assertStatus(200);
        $qcData = $qcApiRes->json();
        $this->assertEquals(1, $qcData['summary']['tps_masuk']);
        $this->assertEquals(1, $qcData['summary']['tps_terverifikasi']);
        $this->assertEquals(200, $qcData['summary']['total_suara_sah']);

        // 9. Simulasi Sainte-Laguë Memproses Kursi Legislatif
        $simulasiRes = $this->actingAs($admin)->get('/simulasi-kursi?dapil_id=' . $dapil1->id);
        $simulasiRes->assertStatus(200);
        $simulasiRes->assertInertia(fn ($page) => $page
            ->component('Simulasi/Kursi')
            ->has('hasilSimulasi.kursi_menang')
        );

        // 10. Admin Menghasilkan Arsip Cadangan Terenkripsi
        $backupRes = $this->actingAs($admin)->getJson('/pengaturan/backup/export');
        $backupRes->assertStatus(200);
        $backupData = $backupRes->json();
        $this->assertTrue($backupData['success']);
        $this->assertNotNull($backupData['checksum']);
        $this->assertDatabaseHas('backup_arsip', ['dibuat_oleh' => $admin->id]);
    }
}
