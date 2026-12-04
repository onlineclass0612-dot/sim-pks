<?php

namespace Tests\Feature;

use App\Models\Household;
use App\Models\MasterDapil;
use App\Models\MasterTps;
use App\Models\MasterWilayah;
use App\Models\Pemilih;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class KunjunganTest extends TestCase
{
    use RefreshDatabase;

    protected User $relawan;
    protected MasterWilayah $desa;
    protected MasterTps $tps;

    protected function setUp(): void
    {
        parent::setUp();

        // 1. Setup Dapil & Wilayah Bondowoso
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

        $this->desa = MasterWilayah::create([
            'id' => '35.11.01.2001',
            'parent_id' => '35.11.01',
            'tingkat' => 'desa',
            'nama' => 'Dabasah',
            'dapil_id' => $dapil->id,
        ]);

        $this->tps = MasterTps::create([
            'desa_id' => $this->desa->id,
            'nomor_tps' => 1,
            'total_dpt' => 250,
            'latitude' => -7.915,
            'longitude' => 113.821,
        ]);

        // 2. Setup Relawan User
        $this->relawan = User::create([
            'name' => 'Relawan Uji Coba',
            'phone_number' => '081234567899',
            'pin_hash' => Hash::make('123456'),
            'role' => 'relawan',
            'wilayah_id' => $this->desa->id,
            'is_active' => true,
        ]);
    }

    public function test_relawan_dapat_mengakses_halaman_kunjungan(): void
    {
        $response = $this->actingAs($this->relawan)->get('/kunjungan');
        $response->assertStatus(200);
        $response->assertInertia(fn ($page) => 
            $page->component('Kunjungan/Index')
                ->has('stats.total_potensial')
                ->has('stats.total_pasti')
                ->has('stats.total_ragu')
                ->has('stats.total_menolak')
        );
    }

    public function test_relawan_dapat_mencatat_kunjungan_keluarga_dan_generate_nik_kk_sementara(): void
    {
        $payload = [
            'desa_id' => $this->desa->id,
            'kepala_keluarga_alias' => 'Bapak Ahmad',
            'alamat_patokan' => 'Sebelah Pos Kamling RT 02',
            'rt' => '002',
            'rw' => '001',
            'latitude' => -7.9135,
            'longitude' => 113.8220,
            'catatan' => 'Keluarga ramah, menyambut baik visi misi PKS',
            'anggota' => [
                [
                    'nama' => 'Bapak Ahmad',
                    'jenis_kelamin' => 'L',
                    'hubungan_keluarga' => 'kepala_keluarga',
                    'status_dukungan' => 'pasti',
                ],
                [
                    'nama' => 'Ibu Siti Aminah',
                    'jenis_kelamin' => 'P',
                    'hubungan_keluarga' => 'istri',
                    'status_dukungan' => 'pasti',
                ],
                [
                    'nama' => 'Rizki Ahmad',
                    'jenis_kelamin' => 'L',
                    'hubungan_keluarga' => 'anak',
                    'status_dukungan' => 'ragu',
                ],
            ],
        ];

        $response = $this->actingAs($this->relawan)->post('/kunjungan', $payload);

        $response->assertRedirect();
        $response->assertSessionHas('success');

        // Pastikan Household tersimpan dengan nomor KK Sementara
        $this->assertDatabaseHas('households', [
            'desa_id' => $this->desa->id,
            'kepala_keluarga_alias' => 'Bapak Ahmad',
            'rt' => '002',
            'rw' => '001',
        ]);

        $household = Household::where('kepala_keluarga_alias', 'Bapak Ahmad')->first();
        $this->assertNotNull($household);
        $this->assertStringStartsWith('KK-', $household->kk_sementara);

        // Pastikan Pemilih tersimpan dan memiliki NIK Sementara yang unik
        $this->assertEquals(3, $household->pemilih()->count());

        $kepala = Pemilih::where('nama', 'Bapak Ahmad')->first();
        $this->assertNotNull($kepala);
        $this->assertEquals('pasti', $kepala->status_dukungan);
        $this->assertStringStartsWith('NIK-', $kepala->nik_sementara);

        $anak = Pemilih::where('nama', 'Rizki Ahmad')->first();
        $this->assertNotNull($anak);
        $this->assertEquals('ragu', $anak->status_dukungan);

        // Pastikan Kunjungan tercatat dengan relawan_id yang sesuai
        $this->assertDatabaseHas('kunjungan', [
            'household_id' => $household->id,
            'relawan_id' => $this->relawan->id,
        ]);
    }

    public function test_validasi_geofencing_bondowoso_menolak_koordinat_luar_wilayah(): void
    {
        $payloadLuarBondowoso = [
            'desa_id' => $this->desa->id,
            'kepala_keluarga_alias' => 'Bapak Nyasar',
            'alamat_patokan' => 'Jl. Luar Daerah',
            'latitude' => -6.2088, // Jakarta latitude (di luar -8.25 s/d -7.70)
            'longitude' => 106.8456, // Jakarta longitude (di luar 113.60 s/d 114.05)
            'anggota' => [
                [
                    'nama' => 'Bapak Nyasar',
                    'jenis_kelamin' => 'L',
                    'hubungan_keluarga' => 'kepala_keluarga',
                    'status_dukungan' => 'belum_terpetakan',
                ]
            ],
        ];

        $response = $this->actingAs($this->relawan)->post('/kunjungan', $payloadLuarBondowoso);
        $response->assertSessionHasErrors(['latitude', 'longitude']);
    }

    public function test_relawan_dapat_memperbarui_status_dukungan_pemilih(): void
    {
        $household = Household::create([
            'kk_sementara' => 'KK-35.11.01.2001-00001',
            'desa_id' => $this->desa->id,
            'kepala_keluarga_alias' => 'Bapak Budi',
            'alamat_patokan' => 'Jl. Mawar',
            'latitude' => -7.9140,
            'longitude' => 113.8230,
            'relawan_id' => $this->relawan->id,
        ]);

        $pemilih = Pemilih::create([
            'household_id' => $household->id,
            'nik_sementara' => 'NIK-35.11.01.2001-00001-01',
            'nama' => 'Bapak Budi',
            'hubungan_keluarga' => 'kepala_keluarga',
            'status_dukungan' => 'ragu',
            'jenis_kelamin' => 'L',
        ]);

        $response = $this->actingAs($this->relawan)->patch("/pemilih/{$pemilih->id}/status", [
            'status_dukungan' => 'pasti',
        ]);

        $response->assertRedirect();
        $response->assertSessionHas('success');

        $pemilih->refresh();
        $this->assertEquals('pasti', $pemilih->status_dukungan);
    }

    public function test_api_peta_households_mengembalikan_data_titik_geografis(): void
    {
        Household::create([
            'kk_sementara' => 'KK-35.11.01.2001-00002',
            'desa_id' => $this->desa->id,
            'kepala_keluarga_alias' => 'Bapak Candra',
            'alamat_patokan' => 'Jl. Melati No. 5',
            'latitude' => -7.9140,
            'longitude' => 113.8230,
            'relawan_id' => $this->relawan->id,
        ]);

        $response = $this->actingAs($this->relawan)->getJson('/api/peta/households');
        $response->assertStatus(200);
        $response->assertJsonStructure([
            '*' => [
                'id',
                'kk_sementara',
                'kepala_keluarga_alias',
                'latitude',
                'longitude',
                'desa_id',
                'pemilih',
            ]
        ]);
    }

    public function test_relawan_dapat_mengupdate_anggota_keluarga_kunjungan(): void
    {
        $household = Household::create([
            'kk_sementara' => 'KK-35.11.01.2001-00003',
            'desa_id' => $this->desa->id,
            'kepala_keluarga_alias' => 'Keluarga Bpk. Joko',
            'alamat_patokan' => 'Dekat gardu listrik',
            'latitude' => -7.9140,
            'longitude' => 113.8230,
            'relawan_id' => $this->relawan->id,
        ]);

        $pemilih1 = Pemilih::create([
            'household_id' => $household->id,
            'nik_sementara' => 'NIK-35.11.01.2001-00003-01',
            'nama' => 'Bpk. Joko',
            'jenis_kelamin' => 'L',
            'hubungan_keluarga' => 'kepala_keluarga',
            'status_dukungan' => 'ragu',
        ]);

        $pemilih2 = Pemilih::create([
            'household_id' => $household->id,
            'nik_sementara' => 'NIK-35.11.01.2001-00003-02',
            'nama' => 'Ibu Joko',
            'jenis_kelamin' => 'P',
            'hubungan_keluarga' => 'istri',
            'status_dukungan' => 'potensial',
        ]);

        // Update: Ubah nama & status pemilih 1, hapus pemilih 2, tambah pemilih baru (anak)
        $payload = [
            'kepala_keluarga_alias' => 'Keluarga Bpk. Joko Santoso',
            'alamat_patokan' => 'Depan gardu listrik baru',
            'anggota' => [
                [
                    'id' => $pemilih1->id,
                    'nama' => 'Bpk. Joko Santoso',
                    'jenis_kelamin' => 'L',
                    'hubungan_keluarga' => 'kepala_keluarga',
                    'status_dukungan' => 'pasti',
                ],
                [
                    'id' => null, // baru
                    'nama' => 'Anak Joko',
                    'jenis_kelamin' => 'L',
                    'hubungan_keluarga' => 'anak',
                    'status_dukungan' => 'pasti',
                ],
            ],
        ];

        $response = $this->actingAs($this->relawan)->put("/kunjungan/{$household->id}", $payload);
        $response->assertRedirect();
        $response->assertSessionHas('success');

        $household->refresh();
        $this->assertEquals('Keluarga Bpk. Joko Santoso', $household->kepala_keluarga_alias);
        $this->assertEquals('Depan gardu listrik baru', $household->alamat_patokan);

        // Anggota pemilih1 terupdate
        $pemilih1->refresh();
        $this->assertEquals('Bpk. Joko Santoso', $pemilih1->nama);
        $this->assertEquals('pasti', $pemilih1->status_dukungan);

        // Pemilih2 dihapus
        $this->assertDatabaseMissing('pemilih', ['id' => $pemilih2->id]);

        // Anggota baru tersimpan dengan NIK sementara
        $this->assertEquals(2, $household->pemilih()->count());
        $newMember = $household->pemilih()->where('nama', 'Anak Joko')->first();
        $this->assertNotNull($newMember);
        $this->assertStringStartsWith('NIK-', $newMember->nik_sementara);
    }

    public function test_relawan_hanya_melihat_desa_penugasan_pada_desa_list(): void
    {
        // Buat desa lain yang tidak ditugaskan
        $desaLain = MasterWilayah::create([
            'id' => '35.11.01.2002',
            'parent_id' => '35.11.01',
            'tingkat' => 'desa',
            'nama' => 'Badean',
            'dapil_id' => $this->desa->dapil_id,
        ]);

        $response = $this->actingAs($this->relawan)->get('/kunjungan');
        $response->assertStatus(200);
        $response->assertInertia(fn ($page) =>
            $page->component('Kunjungan/Index')
                ->has('desaList', 1)
                ->where('desaList.0.id', $this->desa->id)
                ->where('desaList.0.nama', $this->desa->nama)
        );
    }

    public function test_relawan_dengan_multiple_desa_melihat_semua_desa_penugasannya(): void
    {
        $desa2 = MasterWilayah::create([
            'id' => '35.11.01.2002',
            'parent_id' => '35.11.01',
            'tingkat' => 'desa',
            'nama' => 'Badean',
            'dapil_id' => $this->desa->dapil_id,
        ]);

        $desa3 = MasterWilayah::create([
            'id' => '35.11.01.2003',
            'parent_id' => '35.11.01',
            'tingkat' => 'desa',
            'nama' => 'Blindungan',
            'dapil_id' => $this->desa->dapil_id,
        ]);

        // Tugaskan relawan ke $this->desa dan $desa2 (total 2 desa, $desa3 tidak ditugaskan)
        $this->relawan->assignedDesa()->sync([$this->desa->id, $desa2->id]);

        $response = $this->actingAs($this->relawan)->get('/kunjungan');
        $response->assertStatus(200);
        $response->assertInertia(fn ($page) =>
            $page->component('Kunjungan/Index')
                ->has('desaList', 2)
        );
    }

    public function test_relawan_dilarang_mencatat_kunjungan_di_luar_wilayah_penugasan(): void
    {
        $desaLain = MasterWilayah::create([
            'id' => '35.11.01.2002',
            'parent_id' => '35.11.01',
            'tingkat' => 'desa',
            'nama' => 'Badean',
            'dapil_id' => $this->desa->dapil_id,
        ]);

        // Coba catat kunjungan dengan desa_id di luar penugasan
        $payload = [
            'desa_id' => $desaLain->id,
            'kepala_keluarga_alias' => 'Bapak Ilegal',
            'alamat_patokan' => 'Jauh di luar teritori',
            'rt' => '001',
            'rw' => '001',
            'latitude' => -7.9135,
            'longitude' => 113.8220,
            'anggota' => [
                [
                    'nama' => 'Bapak Ilegal',
                    'jenis_kelamin' => 'L',
                    'hubungan_keluarga' => 'kepala_keluarga',
                    'status_dukungan' => 'pasti',
                ],
            ],
        ];

        $response = $this->actingAs($this->relawan)->post('/kunjungan', $payload);
        $response->assertStatus(403);
    }

    public function test_admin_kabupaten_dapat_memfilter_kunjungan_berdasarkan_dapil_kecamatan_dan_desa(): void
    {
        $admin = User::create([
            'name' => 'Admin Kabupaten Uji',
            'phone_number' => '081200001111',
            'password' => Hash::make('password123'),
            'role' => 'admin_dpk',
            'is_active' => true,
        ]);

        // Buat Dapil 2, Kecamatan 2, dan Desa 2
        $dapil2 = MasterDapil::create([
            'nama' => 'DAPIL BONDOWOSO 2',
            'nomor_urut' => 2,
            'alokasi_kursi' => 9,
        ]);

        $kecamatan2 = MasterWilayah::create([
            'id' => '35.11.04',
            'tingkat' => 'kecamatan',
            'nama' => 'Curahdami',
            'dapil_id' => $dapil2->id,
        ]);

        $desa2 = MasterWilayah::create([
            'id' => '35.11.04.2001',
            'parent_id' => '35.11.04',
            'tingkat' => 'desa',
            'nama' => 'Poncogati',
            'dapil_id' => $dapil2->id,
        ]);

        // Keluarga 1 di Dapil 1 (Desa Dabasah) - 2 pemilih (1 pasti, 1 potensial)
        $hh1 = Household::create([
            'kk_sementara' => 'KK-35.11.01-00001',
            'desa_id' => $this->desa->id,
            'kepala_keluarga_alias' => 'Bpk. Ahmad Dabasah',
            'latitude' => -7.915,
            'longitude' => 113.821,
            'relawan_id' => $this->relawan->id,
        ]);
        Pemilih::create([
            'household_id' => $hh1->id,
            'nik_sementara' => 'NIK-KK1-01',
            'nama' => 'Ahmad Dabasah',
            'jenis_kelamin' => 'L',
            'hubungan_keluarga' => 'kepala_keluarga',
            'status_dukungan' => 'pasti',
        ]);
        Pemilih::create([
            'household_id' => $hh1->id,
            'nik_sementara' => 'NIK-KK1-02',
            'nama' => 'Siti Dabasah',
            'jenis_kelamin' => 'P',
            'hubungan_keluarga' => 'istri',
            'status_dukungan' => 'potensial',
        ]);

        // Keluarga 2 di Dapil 2 (Desa Poncogati) - 1 pemilih (ragu)
        $hh2 = Household::create([
            'kk_sementara' => 'KK-35.11.04-00001',
            'desa_id' => $desa2->id,
            'kepala_keluarga_alias' => 'Bpk. Budi Poncogati',
            'latitude' => -7.925,
            'longitude' => 113.805,
            'relawan_id' => $this->relawan->id,
        ]);
        Pemilih::create([
            'household_id' => $hh2->id,
            'nik_sementara' => 'NIK-KK2-01',
            'nama' => 'Budi Poncogati',
            'jenis_kelamin' => 'L',
            'hubungan_keluarga' => 'kepala_keluarga',
            'status_dukungan' => 'ragu',
        ]);

        // 1. Filter berdasarkan Dapil 2
        $resDapil = $this->actingAs($admin)->get("/kunjungan?dapil_id={$dapil2->id}");
        $resDapil->assertStatus(200);
        $resDapil->assertInertia(fn ($page) =>
            $page->component('Kunjungan/Index')
                ->has('households.data', 1)
                ->where('households.data.0.id', $hh2->id)
                ->where('stats.total_keluarga', 1)
                ->where('stats.total_pemilih', 1)
                ->where('stats.total_ragu', 1)
                ->where('stats.total_pasti', 0)
        );

        // 2. Filter berdasarkan Kecamatan 1 (35.11.01)
        $resKec = $this->actingAs($admin)->get('/kunjungan?kecamatan_id=35.11.01');
        $resKec->assertStatus(200);
        $resKec->assertInertia(fn ($page) =>
            $page->component('Kunjungan/Index')
                ->has('households.data', 1)
                ->where('households.data.0.id', $hh1->id)
                ->where('stats.total_keluarga', 1)
                ->where('stats.total_pemilih', 2)
                ->where('stats.total_pasti', 1)
                ->where('stats.total_potensial', 1)
        );

        // 3. Filter berdasarkan Desa 2 (35.11.04.2001)
        $resDesa = $this->actingAs($admin)->get("/kunjungan?desa_id={$desa2->id}");
        $resDesa->assertStatus(200);
        $resDesa->assertInertia(fn ($page) =>
            $page->component('Kunjungan/Index')
                ->has('households.data', 1)
                ->where('households.data.0.id', $hh2->id)
                ->where('stats.total_keluarga', 1)
                ->where('stats.total_pemilih', 1)
        );
    }
}
