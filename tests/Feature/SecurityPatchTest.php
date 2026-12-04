<?php

namespace Tests\Feature;

use App\Models\HasilTps;
use App\Models\Household;
use App\Models\MasterDapil;
use App\Models\MasterPartai;
use App\Models\MasterTps;
use App\Models\MasterWilayah;
use App\Models\Pemilih;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class SecurityPatchTest extends TestCase
{
    use RefreshDatabase;

    protected User $adminDpk;
    protected User $adminDpc;
    protected User $saksi;
    protected User $relawan;
    protected MasterTps $tps1;
    protected MasterTps $tps2;
    protected MasterWilayah $desa1;
    protected MasterWilayah $desa2;
    protected MasterPartai $partai;

    protected function setUp(): void
    {
        parent::setUp();

        $dapil = MasterDapil::create([
            'nama' => 'DAPIL BONDOWOSO 1',
            'nomor_urut' => 1,
            'alokasi_kursi' => 7,
        ]);

        $kecamatan1 = MasterWilayah::create([
            'id' => '35.11.01',
            'tingkat' => 'kecamatan',
            'nama' => 'Bondowoso',
            'dapil_id' => $dapil->id,
        ]);

        $kecamatan2 = MasterWilayah::create([
            'id' => '35.11.02',
            'tingkat' => 'kecamatan',
            'nama' => 'Prajekan',
            'dapil_id' => $dapil->id,
        ]);

        $this->desa1 = MasterWilayah::create([
            'id' => '35.11.01.2001',
            'parent_id' => '35.11.01',
            'tingkat' => 'desa',
            'nama' => 'Dabasah',
            'dapil_id' => $dapil->id,
        ]);

        $this->desa2 = MasterWilayah::create([
            'id' => '35.11.02.2001',
            'parent_id' => '35.11.02',
            'tingkat' => 'desa',
            'nama' => 'Prajekan Kidul',
            'dapil_id' => $dapil->id,
        ]);

        $this->tps1 = MasterTps::create([
            'desa_id' => $this->desa1->id,
            'nomor_tps' => '001',
            'total_dpt' => 250,
        ]);

        $this->tps2 = MasterTps::create([
            'desa_id' => $this->desa2->id,
            'nomor_tps' => '002',
            'total_dpt' => 250,
        ]);

        $this->partai = MasterPartai::create([
            'nomor_urut' => 8,
            'nama_partai' => 'Partai Keadilan Sejahtera',
            'singkatan' => 'PKS',
            'warna_hex' => '#FF5900',
            'is_pks' => true,
        ]);

        $this->adminDpk = User::create([
            'name' => 'Admin DPK Bondowoso',
            'email' => 'admin@pks-bondowoso.id',
            'password' => Hash::make('password123'),
            'role' => 'admin_dpk',
            'is_active' => true,
        ]);

        $this->adminDpc = User::create([
            'name' => 'Admin DPC Bondowoso',
            'email' => 'dpc.bondowoso@pks-bondowoso.id',
            'password' => Hash::make('password123'),
            'role' => 'admin_dpc',
            'wilayah_id' => $kecamatan1->id,
            'is_active' => true,
        ]);

        $this->saksi = User::create([
            'name' => 'Saksi TPS 1',
            'phone_number' => '081234567891',
            'password' => Hash::make('123456'),
            'pin_hash' => Hash::make('123456'),
            'role' => 'saksi',
            'tps_id' => $this->tps1->id,
            'is_active' => true,
        ]);

        $this->relawan = User::create([
            'name' => 'Relawan Dabasah',
            'phone_number' => '081234567892',
            'password' => Hash::make('123456'),
            'pin_hash' => Hash::make('123456'),
            'role' => 'relawan',
            'wilayah_id' => $this->desa1->id,
            'is_active' => true,
        ]);
    }

    public function test_demo_login_aborts_404_when_not_in_local_or_testing(): void
    {
        $this->withoutMiddleware();

        // Mock environment to production
        $this->app['env'] = 'production';

        $response = $this->get('/demo-login?role=admin');
        $response->assertStatus(404);

        $responsePost = $this->post('/demo-login', ['role' => 'admin']);
        $responsePost->assertStatus(404);
    }

    public function test_saksi_or_relawan_cannot_access_or_execute_c1_verification(): void
    {
        $hasilTps = HasilTps::create([
            'tps_id' => $this->tps1->id,
            'saksi_id' => $this->saksi->id,
            'suara_sah' => 100,
            'suara_tidak_sah' => 10,
            'total_pengguna_hak_pilih' => 110,
            'status' => 'dikirim',
        ]);

        // Saksi dialihkan / dilarang mengakses halaman verifikasi
        $response = $this->actingAs($this->saksi)->get('/qc/verifikasi');
        $this->assertTrue(in_array($response->getStatusCode(), [302, 403]));

        // Relawan dialihkan / dilarang mengakses halaman verifikasi
        $responseRelawan = $this->actingAs($this->relawan)->get('/qc/verifikasi');
        $this->assertTrue(in_array($responseRelawan->getStatusCode(), [302, 403]));

        // User non-verifikator ditolak (403 Forbidden)
        $userNonPrivilege = User::create([
            'name' => 'Pengguna Tamu',
            'phone_number' => '081234567899',
            'pin_hash' => Hash::make('123456'),
            'role' => 'pengguna',
            'is_active' => true,
        ]);

        $responseGuest = $this->actingAs($userNonPrivilege)->get('/qc/verifikasi');
        $responseGuest->assertStatus(403);

        $responseGuestAction = $this->actingAs($userNonPrivilege)->post("/qc/verifikasi/{$hasilTps->id}", [
            'action' => 'setujui',
        ]);
        $responseGuestAction->assertStatus(403);
    }

    public function test_saksi_cannot_submit_c1_for_different_tps(): void
    {
        // Saksi ditugaskan di TPS 1, mencoba submit untuk TPS 2
        $response = $this->actingAs($this->saksi)->post('/qc/store', [
            'tps_id' => $this->tps2->id,
            'suara_sah' => 50,
            'suara_tidak_sah' => 5,
            'total_pengguna_hak_pilih' => 55,
            'suara_partai' => [
                ['partai_id' => $this->partai->id, 'jumlah_suara' => 50],
            ],
            'action' => 'submit',
        ]);

        $response->assertStatus(403);
    }

    public function test_c1_photo_rejects_svg_files(): void
    {
        // File SVG dilarang
        $svgFile = UploadedFile::fake()->create('hacked.svg', 100, 'image/svg+xml');

        $response = $this->actingAs($this->saksi)->post('/qc/store', [
            'tps_id' => $this->tps1->id,
            'suara_sah' => 50,
            'suara_tidak_sah' => 5,
            'total_pengguna_hak_pilih' => 55,
            'suara_partai' => [
                ['partai_id' => $this->partai->id, 'jumlah_suara' => 50],
            ],
            'foto_c1' => $svgFile,
            'action' => 'draft',
        ]);

        $response->assertSessionHasErrors(['foto_c1']);
    }

    public function test_geocoding_api_does_not_expose_nik(): void
    {
        $household = Household::create([
            'kk_sementara' => 'KK-TEST-001',
            'desa_id' => $this->desa1->id,
            'latitude' => '-7.9123',
            'longitude' => '113.8123',
            'relawan_id' => $this->relawan->id,
        ]);

        Pemilih::create([
            'household_id' => $household->id,
            'nik_sementara' => '3511019999990001',
            'nik_resmi' => '3511019999990002',
            'nama' => 'Warga Rahasia',
            'jenis_kelamin' => 'L',
            'status_dukungan' => 'pasti',
            'catatan_aspirasi' => 'Aspirasi rahasia',
        ]);

        $response = $this->actingAs($this->relawan)->get('/api/peta/households');
        $response->assertStatus(200);

        $json = $response->json();
        $this->assertNotEmpty($json);

        $pemilihItem = $json[0]['pemilih'][0];
        $this->assertArrayNotHasKey('nik_sementara', $pemilihItem);
        $this->assertArrayNotHasKey('nik_resmi', $pemilihItem);
        $this->assertArrayNotHasKey('catatan_aspirasi', $pemilihItem);
        $this->assertEquals('Warga Rahasia', $pemilihItem['nama']);
    }

    public function test_relawan_cannot_update_voter_in_other_territory(): void
    {
        $householdDesa2 = Household::create([
            'kk_sementara' => 'KK-TEST-002',
            'desa_id' => $this->desa2->id,
            'latitude' => '-7.8000',
            'longitude' => '113.9000',
        ]);

        $pemilihDesa2 = Pemilih::create([
            'household_id' => $householdDesa2->id,
            'nik_sementara' => '3511029999990001',
            'nama' => 'Warga Prajekan',
            'jenis_kelamin' => 'L',
            'status_dukungan' => 'ragu',
        ]);

        // Relawan Dabasah mencoba update pemilih di Prajekan Kidul
        $response = $this->actingAs($this->relawan)->patch("/pemilih/{$pemilihDesa2->id}/status", [
            'status_dukungan' => 'pasti',
        ]);

        $response->assertStatus(403);
    }

    public function test_admin_dpc_cannot_toggle_admin_kabupaten(): void
    {
        // Admin DPC mencoba menonaktifkan Admin DPK (Admin Kabupaten/Kota)
        $response = $this->actingAs($this->adminDpc)->post("/master/pengguna/{$this->adminDpk->id}/toggle-active");
        $response->assertStatus(403);

        // Status Admin DPK tetap aktif
        $this->assertTrue($this->adminDpk->fresh()->is_active);
    }

    public function test_security_headers_are_present_on_web_requests(): void
    {
        $response = $this->get('/login');

        $response->assertHeader('X-Frame-Options', 'SAMEORIGIN');
        $response->assertHeader('X-Content-Type-Options', 'nosniff');
        $response->assertHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
        $this->assertStringContainsString('camera=(self)', $response->headers->get('Permissions-Policy'));
    }

    public function test_password_controller_syncs_pin_and_password(): void
    {
        $user = User::create([
            'name' => 'Saksi PIN Test',
            'phone_number' => '081234567899',
            'pin_hash' => Hash::make('123456'),
            'password' => Hash::make('123456'),
            'role' => 'saksi',
            'is_active' => true,
        ]);

        $response = $this->actingAs($user)->put('/password', [
            'current_password' => '123456',
            'password' => '654321',
            'password_confirmation' => '654321',
        ]);

        $response->assertSessionHasNoErrors();
        $user->refresh();

        $this->assertTrue(Hash::check('654321', $user->password));
        $this->assertTrue(Hash::check('654321', $user->pin_hash));
    }
}
