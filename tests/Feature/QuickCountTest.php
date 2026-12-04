<?php

namespace Tests\Feature;

use App\Models\CheckinSaksi;
use App\Models\HasilTps;
use App\Models\MasterDapil;
use App\Models\MasterPartai;
use App\Models\MasterTps;
use App\Models\MasterWilayah;
use App\Models\SuaraTps;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class QuickCountTest extends TestCase
{
    use RefreshDatabase;

    protected User $saksi;
    protected User $admin;
    protected MasterTps $tps;
    protected MasterPartai $partaiPks;
    protected MasterPartai $partaiLain;

    protected function setUp(): void
    {
        parent::setUp();

        $dapil = MasterDapil::create([
            'nama' => 'DAPIL BONDOWOSO 1',
            'nomor_urut' => 1,
            'alokasi_kursi' => 7,
        ]);

        $kecamatan = MasterWilayah::create([
            'id' => '35.11.01',
            'tingkat' => 'kecamatan',
            'nama' => 'Bondowoso',
            'dapil_id' => $dapil->id,
        ]);

        $desa = MasterWilayah::create([
            'id' => '35.11.01.2001',
            'parent_id' => '35.11.01',
            'tingkat' => 'desa',
            'nama' => 'Dabasah',
            'dapil_id' => $dapil->id,
        ]);

        $this->tps = MasterTps::create([
            'desa_id' => $desa->id,
            'nomor_tps' => 1,
            'total_dpt' => 200,
            'latitude' => -7.915,
            'longitude' => 113.821,
        ]);

        $this->partaiPks = MasterPartai::create([
            'nomor_urut' => 8,
            'nama_partai' => 'Partai Keadilan Sejahtera',
            'singkatan' => 'PKS',
            'warna_hex' => '#FF8000',
            'is_pks' => true,
        ]);

        $this->partaiLain = MasterPartai::create([
            'nomor_urut' => 1,
            'nama_partai' => 'Partai Kebangkitan Bangsa',
            'singkatan' => 'PKB',
            'warna_hex' => '#008000',
            'is_pks' => false,
        ]);

        $this->saksi = User::create([
            'name' => 'Saksi TPS 001',
            'phone_number' => '081234567801',
            'pin_hash' => Hash::make('123456'),
            'role' => 'saksi',
            'tps_id' => $this->tps->id,
            'is_active' => true,
        ]);

        $this->admin = User::create([
            'name' => 'Admin Kabupaten',
            'phone_number' => '081234567802',
            'pin_hash' => Hash::make('123456'),
            'role' => 'admin_dpk',
            'is_active' => true,
        ]);
    }

    public function test_saksi_dapat_mengakses_halaman_input_c1(): void
    {
        $response = $this->actingAs($this->saksi)->get('/qc/input');
        $response->assertStatus(200);
        $response->assertInertia(fn ($page) => $page->component('QuickCount/InputC1'));
    }

    public function test_relawan_dilarang_mengakses_input_c1_dan_checkin(): void
    {
        $relawan = User::create([
            'name' => 'Relawan Lapangan',
            'phone_number' => '081234567899',
            'pin_hash' => Hash::make('123456'),
            'role' => 'relawan',
            'is_active' => true,
        ]);

        // Akses form input C1
        $resInput = $this->actingAs($relawan)->get('/qc/input');
        $resInput->assertStatus(403);

        // Percobaan checkin
        $resCheckin = $this->actingAs($relawan)->post('/qc/checkin', [
            'tps_id' => $this->tps->id,
            'metode_checkin' => 'gps',
            'latitude' => -7.9155,
            'longitude' => 113.8215,
        ]);
        $resCheckin->assertStatus(403);

        // Percobaan store C1
        $resStore = $this->actingAs($relawan)->post('/qc/store', [
            'tps_id' => $this->tps->id,
            'suara_sah' => 100,
            'suara_tidak_sah' => 10,
            'total_pengguna_hak_pilih' => 110,
            'suara_partai' => [
                ['partai_id' => $this->partaiPks->id, 'jumlah_suara' => 100],
            ],
            'action' => 'submit',
        ]);
        $resStore->assertStatus(403);
    }

    public function test_admin_dan_operator_dilarang_mengakses_input_c1_dan_checkin(): void
    {
        foreach (['admin_dpk', 'admin_dpc', 'operator_dpra'] as $idx => $role) {
            $nonSaksi = User::create([
                'name' => "User {$role}",
                'phone_number' => '08123456790' . $idx,
                'pin_hash' => Hash::make('123456'),
                'role' => $role,
                'is_active' => true,
            ]);

            $this->actingAs($nonSaksi)->get('/qc/input')->assertStatus(403);
            $this->actingAs($nonSaksi)->post('/qc/checkin', [
                'tps_id' => $this->tps->id,
                'metode_checkin' => 'gps',
                'latitude' => -7.9155,
                'longitude' => 113.8215,
            ])->assertStatus(403);
            $this->actingAs($nonSaksi)->post('/qc/store', [
                'tps_id' => $this->tps->id,
                'suara_sah' => 100,
                'suara_tidak_sah' => 10,
                'total_pengguna_hak_pilih' => 110,
                'suara_partai' => [
                    ['partai_id' => $this->partaiPks->id, 'jumlah_suara' => 100],
                ],
                'action' => 'submit',
            ])->assertStatus(403);
        }
    }

    public function test_saksi_dapat_checkin_gps_di_wilayah_bondowoso(): void
    {
        $response = $this->actingAs($this->saksi)->post('/qc/checkin', [
            'tps_id' => $this->tps->id,
            'metode_checkin' => 'gps',
            'latitude' => -7.9155,
            'longitude' => 113.8215,
        ]);

        $response->assertRedirect();
        $response->assertSessionHas('success');

        $this->assertDatabaseHas('checkins_saksi', [
            'saksi_id' => $this->saksi->id,
            'tps_id' => $this->tps->id,
            'metode_checkin' => 'gps',
        ]);
    }

    public function test_checkin_gps_luar_wilayah_bondowoso_ditolak(): void
    {
        $response = $this->actingAs($this->saksi)->post('/qc/checkin', [
            'tps_id' => $this->tps->id,
            'metode_checkin' => 'gps',
            'latitude' => -6.2000,
            'longitude' => 106.8166,
        ]);

        $response->assertSessionHasErrors(['latitude', 'longitude']);
    }

    public function test_saksi_berhasil_menyimpan_c1_dengan_matematika_valid(): void
    {
        // 90 (PKS) + 50 (PKB) = 140 (Sah). Suara tidak sah = 10. Total Pengguna = 150 (<= 200 DPT).
        $payload = [
            'tps_id' => $this->tps->id,
            'suara_sah' => 140,
            'suara_tidak_sah' => 10,
            'total_pengguna_hak_pilih' => 150,
            'action' => 'submit',
            'suara_partai' => [
                [
                    'partai_id' => $this->partaiPks->id,
                    'jumlah_suara' => 90,
                ],
                [
                    'partai_id' => $this->partaiLain->id,
                    'jumlah_suara' => 50,
                ],
            ],
        ];

        $response = $this->actingAs($this->saksi)->post('/qc/store', $payload);

        $response->assertRedirect();
        $response->assertSessionHas('success');

        $this->assertDatabaseHas('hasil_tps', [
            'tps_id' => $this->tps->id,
            'saksi_id' => $this->saksi->id,
            'suara_sah' => 140,
            'suara_tidak_sah' => 10,
            'total_pengguna_hak_pilih' => 150,
            'status' => 'dikirim',
        ]);

        $this->assertDatabaseHas('suara_tps', [
            'partai_id' => $this->partaiPks->id,
            'jumlah_suara' => 90,
        ]);
    }

    public function test_penyimpanan_c1_gagal_jika_suara_sah_dan_tidak_sah_tidak_sama_dengan_pengguna(): void
    {
        $payloadSalahMath = [
            'tps_id' => $this->tps->id,
            'suara_sah' => 100,
            'suara_tidak_sah' => 10,
            'total_pengguna_hak_pilih' => 120, // Seharusnya 110
            'action' => 'submit',
            'suara_partai' => [
                [
                    'partai_id' => $this->partaiPks->id,
                    'jumlah_suara' => 100,
                ],
                [
                    'partai_id' => $this->partaiLain->id,
                    'jumlah_suara' => 0,
                ],
            ],
        ];

        $response = $this->actingAs($this->saksi)->post('/qc/store', $payloadSalahMath);
        $response->assertSessionHasErrors(['total_pengguna_hak_pilih']);
    }

    public function test_penyimpanan_c1_gagal_jika_total_pengguna_melebihi_dpt(): void
    {
        $payloadMelampauiDpt = [
            'tps_id' => $this->tps->id,
            'suara_sah' => 200,
            'suara_tidak_sah' => 10,
            'total_pengguna_hak_pilih' => 210, // Melebihi DPT TPS 200
            'action' => 'submit',
            'suara_partai' => [
                [
                    'partai_id' => $this->partaiPks->id,
                    'jumlah_suara' => 200,
                ],
                [
                    'partai_id' => $this->partaiLain->id,
                    'jumlah_suara' => 0,
                ],
            ],
        ];

        $response = $this->actingAs($this->saksi)->post('/qc/store', $payloadMelampauiDpt);
        $response->assertSessionHasErrors(['total_pengguna_hak_pilih']);
    }

    public function test_penyimpanan_c1_gagal_jika_suara_partai_tidak_sama_dengan_suara_sah(): void
    {
        $payloadSalahPartai = [
            'tps_id' => $this->tps->id,
            'suara_sah' => 100,
            'suara_tidak_sah' => 10,
            'total_pengguna_hak_pilih' => 110,
            'action' => 'submit',
            'suara_partai' => [
                [
                    'partai_id' => $this->partaiPks->id,
                    'jumlah_suara' => 70, // Hanya 70, bukan 100
                ],
                [
                    'partai_id' => $this->partaiLain->id,
                    'jumlah_suara' => 20, // Total 90 != 100
                ],
            ],
        ];

        $response = $this->actingAs($this->saksi)->post('/qc/store', $payloadSalahPartai);
        $response->assertSessionHasErrors(['suara_sah']);
    }

    public function test_verifikator_dapat_menyetujui_dan_menolak_c1(): void
    {
        $hasil = HasilTps::create([
            'tps_id' => $this->tps->id,
            'saksi_id' => $this->saksi->id,
            'suara_sah' => 100,
            'suara_tidak_sah' => 10,
            'total_pengguna_hak_pilih' => 110,
            'status' => 'dikirim',
        ]);

        // 1. Setujui
        $response = $this->actingAs($this->admin)->post("/qc/verifikasi/{$hasil->id}", [
            'action' => 'setujui',
        ]);

        $response->assertRedirect();
        $hasil->refresh();
        $this->assertEquals('terverifikasi', $hasil->status);
        $this->assertEquals($this->admin->id, $hasil->verified_by);

        // 2. Tolak dengan alasan
        $responseTolak = $this->actingAs($this->admin)->post("/qc/verifikasi/{$hasil->id}", [
            'action' => 'tolak',
            'catatan_verifikasi' => 'Foto Plano buram',
        ]);

        $responseTolak->assertRedirect();
        $hasil->refresh();
        $this->assertEquals('ditolak', $hasil->status);
        $this->assertEquals('Foto Plano buram', $hasil->catatan_verifikasi);
    }

    public function test_live_dashboard_dan_realtime_api_bekerja_dengan_benar(): void
    {
        HasilTps::create([
            'tps_id' => $this->tps->id,
            'saksi_id' => $this->saksi->id,
            'suara_sah' => 100,
            'suara_tidak_sah' => 10,
            'total_pengguna_hak_pilih' => 110,
            'status' => 'terverifikasi',
        ]);

        $response = $this->actingAs($this->admin)->get('/qc/live');
        $response->assertStatus(200);
        $response->assertInertia(fn ($page) => $page->component('QuickCount/LiveDashboard'));

        $apiResponse = $this->actingAs($this->admin)->getJson('/api/qc/realtime');
        $apiResponse->assertStatus(200);
        $apiResponse->assertJsonStructure([
            'summary' => [
                'total_tps',
                'tps_masuk',
                'tps_terverifikasi',
                'total_suara_sah',
                'partisipasi_pemilih',
            ],
            'partaiStats',
        ]);
    }

    public function test_filter_dapil_dan_kecamatan_pada_live_dashboard(): void
    {
        // Dapil 2 dan TPS di Dapil 2
        $dapil2 = MasterDapil::create([
            'nama' => 'DAPIL BONDOWOSO 2',
            'nomor_urut' => 2,
            'alokasi_kursi' => 9,
        ]);

        $kecamatan2 = MasterWilayah::create([
            'id' => '35.11.05',
            'tingkat' => 'kecamatan',
            'nama' => 'Prajekan',
            'dapil_id' => $dapil2->id,
        ]);

        $desa2 = MasterWilayah::create([
            'id' => '35.11.05.2001',
            'parent_id' => '35.11.05',
            'tingkat' => 'desa',
            'nama' => 'Prajekan Lor',
            'dapil_id' => $dapil2->id,
        ]);

        $tps2 = MasterTps::create([
            'desa_id' => $desa2->id,
            'nomor_tps' => 1,
            'total_dpt' => 250,
        ]);

        HasilTps::create([
            'tps_id' => $this->tps->id, // Dapil 1
            'saksi_id' => $this->saksi->id,
            'suara_sah' => 100,
            'suara_tidak_sah' => 10,
            'total_pengguna_hak_pilih' => 110,
            'status' => 'terverifikasi',
        ]);

        HasilTps::create([
            'tps_id' => $tps2->id, // Dapil 2
            'saksi_id' => $this->saksi->id,
            'suara_sah' => 200,
            'suara_tidak_sah' => 20,
            'total_pengguna_hak_pilih' => 220,
            'status' => 'terverifikasi',
        ]);

        // 1. Filter Dapil 1
        $resDapil1 = $this->actingAs($this->admin)->getJson('/api/qc/realtime?dapil_id=1');
        $resDapil1->assertStatus(200);
        $this->assertEquals(100, $resDapil1->json('summary.total_suara_sah'));

        // 2. Filter Dapil 2
        $resDapil2 = $this->actingAs($this->admin)->getJson("/api/qc/realtime?dapil_id={$dapil2->id}");
        $resDapil2->assertStatus(200);
        $this->assertEquals(200, $resDapil2->json('summary.total_suara_sah'));

        // 3. Filter Kecamatan 1
        $resKec1 = $this->actingAs($this->admin)->getJson('/api/qc/realtime?kecamatan_id=35.11.01');
        $resKec1->assertStatus(200);
        $this->assertEquals(100, $resKec1->json('summary.total_suara_sah'));
    }

    public function test_filter_dapil_dan_kecamatan_pada_verifikasi(): void
    {
        $dapil2 = MasterDapil::create([
            'nama' => 'DAPIL BONDOWOSO 2',
            'nomor_urut' => 2,
            'alokasi_kursi' => 9,
        ]);

        $kecamatan2 = MasterWilayah::create([
            'id' => '35.11.05',
            'tingkat' => 'kecamatan',
            'nama' => 'Prajekan',
            'dapil_id' => $dapil2->id,
        ]);

        $desa2 = MasterWilayah::create([
            'id' => '35.11.05.2001',
            'parent_id' => '35.11.05',
            'tingkat' => 'desa',
            'nama' => 'Prajekan Lor',
            'dapil_id' => $dapil2->id,
        ]);

        $tps2 = MasterTps::create([
            'desa_id' => $desa2->id,
            'nomor_tps' => 1,
            'total_dpt' => 250,
        ]);

        $hasil1 = HasilTps::create([
            'tps_id' => $this->tps->id,
            'saksi_id' => $this->saksi->id,
            'suara_sah' => 100,
            'suara_tidak_sah' => 10,
            'total_pengguna_hak_pilih' => 110,
            'status' => 'dikirim',
        ]);

        $hasil2 = HasilTps::create([
            'tps_id' => $tps2->id,
            'saksi_id' => $this->saksi->id,
            'suara_sah' => 200,
            'suara_tidak_sah' => 20,
            'total_pengguna_hak_pilih' => 220,
            'status' => 'dikirim',
        ]);

        // Filter Dapil 1
        $res = $this->actingAs($this->admin)->get('/qc/verifikasi?dapil_id=1');
        $res->assertStatus(200);
        $res->assertInertia(fn ($page) => 
            $page->component('QuickCount/Verifikasi')
                ->has('hasilList.data', 1)
                ->where('hasilList.data.0.id', $hasil1->id)
                ->has('dapilList')
                ->has('kecamatanList')
        );

        // Filter Kecamatan 2
        $resKec = $this->actingAs($this->admin)->get('/qc/verifikasi?kecamatan_id=35.11.05');
        $resKec->assertStatus(200);
        $resKec->assertInertia(fn ($page) => 
            $page->component('QuickCount/Verifikasi')
                ->has('hasilList.data', 1)
                ->where('hasilList.data.0.id', $hasil2->id)
        );
    }
}
