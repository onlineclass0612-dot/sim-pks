<?php

namespace Tests\Feature;

use App\Models\MasterWilayah;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class MasterModuleTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $dapil = \App\Models\MasterDapil::create([
            'nama' => 'DAPIL BONDOWOSO 1',
            'nomor_urut' => 1,
            'alokasi_kursi' => 7,
        ]);

        MasterWilayah::create([
            'id' => '35.11.02',
            'tingkat' => 'kecamatan',
            'nama' => 'Tenggarang',
            'dapil_id' => $dapil->id,
        ]);

        MasterWilayah::create([
            'id' => '35.11.02.2001',
            'parent_id' => '35.11.02',
            'tingkat' => 'desa',
            'nama' => 'Desa Tenggarang',
            'dapil_id' => $dapil->id,
        ]);
    }

    public function test_admin_kabupaten_can_access_master_pages(): void
    {
        $admin = User::create([
            'name' => 'Admin Kabupaten',
            'phone_number' => '081122334455',
            'pin_hash' => Hash::make('123456'),
            'role' => 'admin_dpk',
            'is_active' => true,
        ]);

        $this->actingAs($admin)->get('/master/wilayah')->assertStatus(200);
        $this->actingAs($admin)->get('/master/partai')->assertStatus(200);
        $this->actingAs($admin)->get('/master/pengguna')->assertStatus(200);
    }

    public function test_saksi_and_relawan_cannot_access_master_pages(): void
    {
        $saksi = User::create([
            'name' => 'Saksi Lapangan',
            'phone_number' => '081234123412',
            'pin_hash' => Hash::make('123456'),
            'role' => 'saksi',
            'is_active' => true,
        ]);

        $this->actingAs($saksi)->get('/master/wilayah')->assertRedirect(route('qc.input'));

        $relawan = User::create([
            'name' => 'Relawan Desa',
            'phone_number' => '081234567899',
            'pin_hash' => Hash::make('123456'),
            'role' => 'relawan',
            'is_active' => true,
        ]);

        $this->actingAs($relawan)->get('/master/pengguna')->assertRedirect(route('kunjungan.index'));
    }

    public function test_admin_kabupaten_can_create_user_with_generated_pin(): void
    {
        $admin = User::create([
            'name' => 'Admin Kabupaten',
            'phone_number' => '081122334455',
            'pin_hash' => Hash::make('123456'),
            'role' => 'admin_dpk',
            'is_active' => true,
        ]);

        $response = $this->actingAs($admin)->post('/master/pengguna', [
            'name' => 'Relawan Baru',
            'role' => 'relawan',
            'auth_type' => 'phone',
            'phone_number' => '087788990011',
            'wilayah_id' => '35.11.02.2001',
        ]);

        $response->assertSessionHas('new_credentials');
        $this->assertDatabaseHas('users', [
            'name' => 'Relawan Baru',
            'phone_number' => '087788990011',
            'role' => 'relawan',
        ]);
    }

    public function test_tps_coordinates_outside_bondowoso_are_rejected(): void
    {
        $admin = User::create([
            'name' => 'Admin Kabupaten',
            'phone_number' => '081122334455',
            'pin_hash' => Hash::make('123456'),
            'role' => 'admin_dpk',
            'is_active' => true,
        ]);

        // Latitude -6.20 adalah Jakarta (di luar batas Bondowoso -8.25 s/d -7.70)
        $response = $this->actingAs($admin)->post('/master/tps', [
            'desa_id' => '35.11.02.2001',
            'nomor_tps' => 1,
            'dpt_l' => 120,
            'dpt_p' => 130,
            'latitude' => -6.200000,
            'longitude' => 113.800000,
        ]);

        $response->assertSessionHasErrors('latitude');
        $this->assertDatabaseCount('master_tps', 0);
    }

    public function test_admin_kabupaten_can_update_dapil_seat_allocation(): void
    {
        $admin = User::create([
            'name' => 'Admin Kabupaten',
            'phone_number' => '081122334455',
            'pin_hash' => Hash::make('123456'),
            'role' => 'admin_dpk',
            'is_active' => true,
        ]);

        $dapil = \App\Models\MasterDapil::first();

        $response = $this->actingAs($admin)->post("/master/dapil/{$dapil->id}", [
            'nama' => 'DAPIL BONDOWOSO 1 (REVISI)',
            'alokasi_kursi' => 9,
        ]);

        $response->assertRedirect();
        $response->assertSessionHas('success');

        $this->assertDatabaseHas('master_dapil', [
            'id' => $dapil->id,
            'nama' => 'DAPIL BONDOWOSO 1 (REVISI)',
            'alokasi_kursi' => 9,
        ]);
    }

    public function test_dapil_seat_allocation_must_be_between_3_and_12(): void
    {
        $admin = User::create([
            'name' => 'Admin Kabupaten',
            'phone_number' => '081122334455',
            'pin_hash' => Hash::make('123456'),
            'role' => 'admin_dpk',
            'is_active' => true,
        ]);

        $dapil = \App\Models\MasterDapil::first();

        // Alokasi < 3 dilarang UU
        $responseUnder = $this->actingAs($admin)->post("/master/dapil/{$dapil->id}", [
            'nama' => $dapil->nama,
            'alokasi_kursi' => 2,
        ]);
        $responseUnder->assertSessionHasErrors('alokasi_kursi');

        // Alokasi > 12 dilarang UU
        $responseOver = $this->actingAs($admin)->post("/master/dapil/{$dapil->id}", [
            'nama' => $dapil->nama,
            'alokasi_kursi' => 15,
        ]);
        $responseOver->assertSessionHasErrors('alokasi_kursi');
    }

    public function test_admin_kabupaten_can_reassign_kecamatan_to_different_dapil(): void
    {
        $admin = User::create([
            'name' => 'Admin Kabupaten',
            'phone_number' => '081122334455',
            'pin_hash' => Hash::make('123456'),
            'role' => 'admin_dpk',
            'is_active' => true,
        ]);

        $dapilBaru = \App\Models\MasterDapil::create([
            'nama' => 'DAPIL BONDOWOSO 2',
            'nomor_urut' => 2,
            'alokasi_kursi' => 9,
        ]);

        $kecamatan = MasterWilayah::where('tingkat', 'kecamatan')->first();

        $response = $this->actingAs($admin)->post("/master/kecamatan/{$kecamatan->id}/assign-dapil", [
            'dapil_id' => $dapilBaru->id,
        ]);

        $response->assertRedirect();
        $response->assertSessionHas('success');

        // Pastikan kecamatan dan desa di bawahnya ikut berpindah dapil_id
        $this->assertDatabaseHas('master_wilayah', [
            'id' => $kecamatan->id,
            'dapil_id' => $dapilBaru->id,
        ]);

        $this->assertDatabaseHas('master_wilayah', [
            'parent_id' => $kecamatan->id,
            'dapil_id' => $dapilBaru->id,
        ]);
    }

    public function test_admin_dpc_cannot_modify_dapil(): void
    {
        $adminDpc = User::create([
            'name' => 'Admin DPC Tenggarang',
            'phone_number' => '082233445566',
            'pin_hash' => Hash::make('123456'),
            'role' => 'admin_dpc',
            'wilayah_id' => '35.11.02',
            'is_active' => true,
        ]);

        $dapil = \App\Models\MasterDapil::first();

        $response = $this->actingAs($adminDpc)->post("/master/dapil/{$dapil->id}", [
            'nama' => 'Ubah Ilegal',
            'alokasi_kursi' => 8,
        ]);

        $response->assertStatus(403);
    }

    public function test_admin_kabupaten_can_toggle_master_data_lock(): void
    {
        $admin = User::create([
            'name' => 'Admin Kabupaten',
            'phone_number' => '081122334455',
            'pin_hash' => Hash::make('123456'),
            'role' => 'admin_dpk',
            'is_active' => true,
        ]);

        $this->assertFalse(\App\Models\AppSetting::isMasterDataLocked());

        // Toggle Kunci (Terkunci)
        $response = $this->actingAs($admin)->post('/master/lock-toggle');
        $response->assertRedirect();
        $this->assertTrue(\App\Models\AppSetting::isMasterDataLocked());

        // Toggle Buka Kunci (Terbuka)
        $response2 = $this->actingAs($admin)->post('/master/lock-toggle');
        $response2->assertRedirect();
        $this->assertFalse(\App\Models\AppSetting::isMasterDataLocked());
    }

    public function test_modifications_are_rejected_when_master_data_is_locked(): void
    {
        $admin = User::create([
            'name' => 'Admin Kabupaten',
            'phone_number' => '081122334455',
            'pin_hash' => Hash::make('123456'),
            'role' => 'admin_dpk',
            'is_active' => true,
        ]);

        // Kunci Master Data
        \App\Models\AppSetting::set('master_data_locked', true);

        // Coba Tambah TPS saat terkunci
        $responseTps = $this->actingAs($admin)->post('/master/tps', [
            'desa_id' => '35.11.02.2001',
            'nomor_tps' => 99,
            'dpt_l' => 100,
            'dpt_p' => 100,
        ]);
        $responseTps->assertStatus(403);

        // Coba Tambah Desa saat terkunci
        $responseDesa = $this->actingAs($admin)->post('/master/desa', [
            'parent_id' => '35.11.02',
            'id' => '35.11.02.2099',
            'nama' => 'Desa Terkunci',
        ]);
        $responseDesa->assertStatus(403);

        // Buka kunci kembali
        \App\Models\AppSetting::set('master_data_locked', false);

        $responseSuccess = $this->actingAs($admin)->post('/master/desa', [
            'parent_id' => '35.11.02',
            'id' => '35.11.02.2099',
            'nama' => 'Desa Berhasil',
        ]);
        $responseSuccess->assertRedirect();
        $this->assertDatabaseHas('master_wilayah', ['id' => '35.11.02.2099']);
    }

    public function test_guarded_deletion_for_tps(): void
    {
        $admin = User::create([
            'name' => 'Admin Kabupaten',
            'phone_number' => '081122334455',
            'pin_hash' => Hash::make('123456'),
            'role' => 'admin_dpk',
            'is_active' => true,
        ]);

        $tps = \App\Models\MasterTps::create([
            'desa_id' => '35.11.02.2001',
            'nomor_tps' => 1,
            'dpt_l' => 100,
            'dpt_p' => 100,
            'total_dpt' => 200,
        ]);

        // Simulasikan ada Saksi yang ditugaskan ke TPS ini
        $saksi = User::create([
            'name' => 'Saksi TPS',
            'phone_number' => '081234567888',
            'pin_hash' => Hash::make('123456'),
            'role' => 'saksi',
            'tps_id' => $tps->id,
            'is_active' => true,
        ]);

        // Hapus harus ditolak karena ada saksi terdaftar
        $response = $this->actingAs($admin)->delete("/master/tps/{$tps->id}");
        $response->assertSessionHas('error');
        $this->assertDatabaseHas('master_tps', ['id' => $tps->id]);

        // Lepas saksi dari TPS
        $saksi->update(['tps_id' => null]);

        // Sekarang penghapusan TPS harus sukses
        $responseSuccess = $this->actingAs($admin)->delete("/master/tps/{$tps->id}");
        $responseSuccess->assertSessionHas('success');
        $this->assertDatabaseMissing('master_tps', ['id' => $tps->id]);
    }

    public function test_guarded_deletion_for_desa_and_kecamatan(): void
    {
        $admin = User::create([
            'name' => 'Admin Kabupaten',
            'phone_number' => '081122334455',
            'pin_hash' => Hash::make('123456'),
            'role' => 'admin_dpk',
            'is_active' => true,
        ]);

        $kecamatan = MasterWilayah::where('tingkat', 'kecamatan')->first();
        $desa = MasterWilayah::where('tingkat', 'desa')->first();

        // 1. Coba hapus kecamatan saat masih punya desa (ditolak)
        $responseKec = $this->actingAs($admin)->delete("/master/kecamatan/{$kecamatan->id}");
        $responseKec->assertSessionHas('error');
        $this->assertDatabaseHas('master_wilayah', ['id' => $kecamatan->id]);

        // 2. Beri TPS pada desa
        $tps = \App\Models\MasterTps::create([
            'desa_id' => $desa->id,
            'nomor_tps' => 1,
            'dpt_l' => 50,
            'dpt_p' => 50,
            'total_dpt' => 100,
        ]);

        // Coba hapus desa saat masih punya TPS (ditolak)
        $responseDesa = $this->actingAs($admin)->delete("/master/desa/{$desa->id}");
        $responseDesa->assertSessionHas('error');
        $this->assertDatabaseHas('master_wilayah', ['id' => $desa->id]);

        // Hapus TPS terlebih dahulu
        $tps->delete();

        // Sekarang desa dapat dihapus dengan bersih
        $responseDesaSukses = $this->actingAs($admin)->delete("/master/desa/{$desa->id}");
        $responseDesaSukses->assertSessionHas('success');
        $this->assertDatabaseMissing('master_wilayah', ['id' => $desa->id]);

        // Sekarang kecamatan yang sudah tidak punya desa dapat dihapus dengan bersih
        $responseKecSukses = $this->actingAs($admin)->delete("/master/kecamatan/{$kecamatan->id}");
        $responseKecSukses->assertSessionHas('success');
        $this->assertDatabaseMissing('master_wilayah', ['id' => $kecamatan->id]);
    }

    public function test_user_creation_requires_territory_for_dpc_dpra_relawan_and_saksi(): void
    {
        $admin = User::create([
            'name' => 'Admin Kabupaten',
            'phone_number' => '081122334455',
            'pin_hash' => Hash::make('123456'),
            'role' => 'admin_dpk',
            'is_active' => true,
        ]);

        // 1. Admin DPC wajib wilayah_id tingkat kecamatan
        $respDpcNoWilayah = $this->actingAs($admin)->post('/master/pengguna', [
            'name' => 'DPC Tanpa Wilayah',
            'role' => 'admin_dpc',
            'auth_type' => 'phone',
            'phone_number' => '081111111101',
        ]);
        $respDpcNoWilayah->assertSessionHasErrors('wilayah_id');

        // Coba isi Admin DPC dengan wilayah tingkat desa (harus ditolak)
        $respDpcWrongLevel = $this->actingAs($admin)->post('/master/pengguna', [
            'name' => 'DPC Level Salah',
            'role' => 'admin_dpc',
            'auth_type' => 'phone',
            'phone_number' => '081111111102',
            'wilayah_id' => '35.11.02.2001', // Desa
        ]);
        $respDpcWrongLevel->assertSessionHasErrors('wilayah_id');

        // 2. Operator DPRa wajib wilayah_id tingkat desa
        $respDpraNoWilayah = $this->actingAs($admin)->post('/master/pengguna', [
            'name' => 'DPRa Tanpa Wilayah',
            'role' => 'operator_dpra',
            'auth_type' => 'phone',
            'phone_number' => '081111111103',
        ]);
        $respDpraNoWilayah->assertSessionHasErrors('wilayah_id');

        // Coba isi Operator DPRa dengan wilayah tingkat kecamatan (harus ditolak)
        $respDpraWrongLevel = $this->actingAs($admin)->post('/master/pengguna', [
            'name' => 'DPRa Level Salah',
            'role' => 'operator_dpra',
            'auth_type' => 'phone',
            'phone_number' => '081111111104',
            'wilayah_id' => '35.11.02', // Kecamatan
        ]);
        $respDpraWrongLevel->assertSessionHasErrors('wilayah_id');

        // 3. Relawan wajib wilayah_id tingkat desa
        $respRelawanNoWilayah = $this->actingAs($admin)->post('/master/pengguna', [
            'name' => 'Relawan Tanpa Wilayah',
            'role' => 'relawan',
            'auth_type' => 'phone',
            'phone_number' => '081111111105',
        ]);
        $respRelawanNoWilayah->assertSessionHasErrors('wilayah_id');

        // 4. Saksi wajib tps_id
        $respSaksiNoTps = $this->actingAs($admin)->post('/master/pengguna', [
            'name' => 'Saksi Tanpa TPS',
            'role' => 'saksi',
            'auth_type' => 'phone',
            'phone_number' => '081111111106',
        ]);
        $respSaksiNoTps->assertSessionHasErrors('tps_id');
    }

    public function test_saksi_creation_rejects_duplicate_assignment_on_same_tps(): void
    {
        $admin = User::create([
            'name' => 'Admin Kabupaten',
            'phone_number' => '081122334455',
            'pin_hash' => Hash::make('123456'),
            'role' => 'admin_dpk',
            'is_active' => true,
        ]);

        $tps = \App\Models\MasterTps::create([
            'desa_id' => '35.11.02.2001',
            'nomor_tps' => 1,
            'dpt_l' => 100,
            'dpt_p' => 100,
            'total_dpt' => 200,
        ]);

        // Daftarkan Saksi Pertama -> Berhasil
        $respSaksi1 = $this->actingAs($admin)->post('/master/pengguna', [
            'name' => 'Saksi Pertama',
            'role' => 'saksi',
            'auth_type' => 'phone',
            'phone_number' => '085211112222',
            'tps_id' => $tps->id,
        ]);
        $respSaksi1->assertSessionHas('success');
        $this->assertDatabaseHas('users', [
            'name' => 'Saksi Pertama',
            'tps_id' => $tps->id,
            'wilayah_id' => '35.11.02.2001',
        ]);

        // Coba daftarkan Saksi Kedua pada TPS yang sama -> Ditolak
        $respSaksi2 = $this->actingAs($admin)->post('/master/pengguna', [
            'name' => 'Saksi Kedua Ganda',
            'role' => 'saksi',
            'auth_type' => 'phone',
            'phone_number' => '085233334444',
            'tps_id' => $tps->id,
        ]);
        $respSaksi2->assertSessionHasErrors('tps_id');
        $this->assertDatabaseMissing('users', [
            'name' => 'Saksi Kedua Ganda',
        ]);
    }

    public function test_admin_dpc_can_only_create_users_within_their_own_kecamatan(): void
    {
        $dapil = \App\Models\MasterDapil::first();

        // Kecamatan & Desa lain (Kecamatan Tapen)
        $kecamatanLain = MasterWilayah::create([
            'id' => '35.11.03',
            'tingkat' => 'kecamatan',
            'nama' => 'Tapen',
            'dapil_id' => $dapil->id,
        ]);

        $desaLain = MasterWilayah::create([
            'id' => '35.11.03.2001',
            'parent_id' => '35.11.03',
            'tingkat' => 'desa',
            'nama' => 'Desa Tapen',
            'dapil_id' => $dapil->id,
        ]);

        $tpsLain = \App\Models\MasterTps::create([
            'desa_id' => $desaLain->id,
            'nomor_tps' => 1,
            'dpt_l' => 100,
            'dpt_p' => 100,
            'total_dpt' => 200,
        ]);

        // Admin DPC Kecamatan Tenggarang (35.11.02)
        $adminDpcTenggarang = User::create([
            'name' => 'Admin DPC Tenggarang',
            'phone_number' => '082211113333',
            'pin_hash' => Hash::make('123456'),
            'role' => 'admin_dpc',
            'wilayah_id' => '35.11.02',
            'is_active' => true,
        ]);

        // 1. Coba daftarkan relawan di desa luar kecamatan Tenggarang -> Ditolak (403)
        $respIllegalRelawan = $this->actingAs($adminDpcTenggarang)->post('/master/pengguna', [
            'name' => 'Relawan Tapen Ilegal',
            'role' => 'relawan',
            'auth_type' => 'phone',
            'phone_number' => '087711119999',
            'wilayah_id' => $desaLain->id,
        ]);
        $respIllegalRelawan->assertStatus(403);

        // 2. Coba daftarkan saksi di TPS luar kecamatan Tenggarang -> Ditolak (403)
        $respIllegalSaksi = $this->actingAs($adminDpcTenggarang)->post('/master/pengguna', [
            'name' => 'Saksi Tapen Ilegal',
            'role' => 'saksi',
            'auth_type' => 'phone',
            'phone_number' => '087722228888',
            'tps_id' => $tpsLain->id,
        ]);
        $respIllegalSaksi->assertStatus(403);

        // 3. Daftarkan relawan di desa wilayah sendiri (Tenggarang) -> Berhasil
        $respLegalRelawan = $this->actingAs($adminDpcTenggarang)->post('/master/pengguna', [
            'name' => 'Relawan Legal Tenggarang',
            'role' => 'relawan',
            'auth_type' => 'phone',
            'phone_number' => '087733337777',
            'wilayah_id' => '35.11.02.2001',
        ]);
        $respLegalRelawan->assertSessionHas('success');
        $this->assertDatabaseHas('users', ['name' => 'Relawan Legal Tenggarang']);
    }

    public function test_coverage_radar_stats_are_calculated_correctly(): void
    {
        $admin = User::create([
            'name' => 'Admin Kabupaten',
            'phone_number' => '081122334455',
            'pin_hash' => Hash::make('123456'),
            'role' => 'admin_dpk',
            'is_active' => true,
        ]);

        // Buat 2 TPS di Desa Tenggarang
        $tps1 = \App\Models\MasterTps::create([
            'desa_id' => '35.11.02.2001',
            'nomor_tps' => 1,
            'dpt_l' => 100,
            'dpt_p' => 100,
            'total_dpt' => 200,
        ]);

        $tps2 = \App\Models\MasterTps::create([
            'desa_id' => '35.11.02.2001',
            'nomor_tps' => 2,
            'dpt_l' => 100,
            'dpt_p' => 100,
            'total_dpt' => 200,
        ]);

        // Isi 1 Saksi pada TPS 1
        User::create([
            'name' => 'Saksi TPS 1',
            'phone_number' => '089911112222',
            'pin_hash' => Hash::make('123456'),
            'role' => 'saksi',
            'tps_id' => $tps1->id,
            'wilayah_id' => '35.11.02.2001',
            'is_active' => true,
        ]);

        // Isi 1 Operator DPRa di Desa Tenggarang
        User::create([
            'name' => 'Operator DPRa Tenggarang',
            'phone_number' => '089922223333',
            'pin_hash' => Hash::make('123456'),
            'role' => 'operator_dpra',
            'wilayah_id' => '35.11.02.2001',
            'is_active' => true,
        ]);

        // Akses halaman /master/pengguna
        $response = $this->actingAs($admin)->get('/master/pengguna');
        $response->assertStatus(200);

        $response->assertInertia(fn (\Inertia\Testing\AssertableInertia $page) => $page
            ->component('Master/Pengguna')
            ->has('coverageStats', fn (\Inertia\Testing\AssertableInertia $stats) => $stats
                ->where('total_tps', 2)
                ->where('tps_terisi', 1)
                ->where('coverage_saksi_pct', 50)
                ->where('total_desa', 1)
                ->where('desa_terisi_operator', 1)
                ->where('coverage_operator_pct', 100)
                ->where('total_saksi', 1)
                ->has('kecamatan_coverage')
                ->etc()
            )
        );
    }

    public function test_admin_dpk_can_export_master_wilayah_and_tps(): void
    {
        $admin = User::create([
            'name' => 'Admin DPK Kab',
            'email' => 'admindpk@pks.id',
            'password' => Hash::make('password123'),
            'role' => 'admin_dpk',
            'is_active' => true,
        ]);

        $response = $this->actingAs($admin)->get('/master/wilayah/export-data');
        $response->assertStatus(200);
        $response->assertJsonStructure([
            'exported_at',
            'total',
            'data' => [
                '*' => [
                    'no',
                    'dapil',
                    'kecamatan_id',
                    'kecamatan_nama',
                    'desa_id',
                    'desa_nama',
                    'nomor_tps',
                    'dpt_l',
                    'dpt_p',
                    'total_dpt',
                    'latitude',
                    'longitude',
                    'saksi_nama',
                    'saksi_phone',
                ]
            ],
        ]);
    }

    public function test_admin_dpk_can_import_batch_wilayah_and_tps_successfully(): void
    {
        $admin = User::create([
            'name' => 'Admin DPK Kab 2',
            'email' => 'admindpk2@pks.id',
            'password' => Hash::make('password123'),
            'role' => 'admin_dpk',
            'is_active' => true,
        ]);

        $payload = [
            'rows' => [
                [
                    'kecamatan' => 'Tenggarang',
                    'desa' => 'Desa Baru Impor',
                    'desa_id' => '35.11.02.2099',
                    'nomor_tps' => 1,
                    'dpt_l' => 150,
                    'dpt_p' => 160,
                    'latitude' => -7.912345,
                    'longitude' => 113.823456,
                ],
                [
                    'kecamatan' => 'Tenggarang',
                    'desa' => 'Desa Baru Impor',
                    'desa_id' => '',
                    'nomor_tps' => 2,
                    'dpt_l' => 140,
                    'dpt_p' => 150,
                    'latitude' => null,
                    'longitude' => null,
                ]
            ]
        ];

        $response = $this->actingAs($admin)->post('/master/wilayah/import-batch', $payload);
        $response->assertRedirect();
        $response->assertSessionHas('success');

        // Verify desa created
        $this->assertDatabaseHas('master_wilayah', [
            'nama' => 'Baru Impor',
            'tingkat' => 'desa',
            'parent_id' => '35.11.02',
        ]);

        // Verify TPS created
        $desa = MasterWilayah::where('nama', 'Baru Impor')->first();
        $this->assertDatabaseHas('master_tps', [
            'desa_id' => $desa->id,
            'nomor_tps' => '001',
            'dpt_l' => 150,
            'dpt_p' => 160,
            'total_dpt' => 310,
        ]);
        $this->assertDatabaseHas('master_tps', [
            'desa_id' => $desa->id,
            'nomor_tps' => '002',
            'dpt_l' => 140,
            'dpt_p' => 150,
            'total_dpt' => 290,
        ]);
    }

    public function test_import_batch_wilayah_fails_on_unknown_kecamatan_and_rolls_back(): void
    {
        $admin = User::create([
            'name' => 'Admin DPK Kab 3',
            'email' => 'admindpk3@pks.id',
            'password' => Hash::make('password123'),
            'role' => 'admin_dpk',
            'is_active' => true,
        ]);

        $payload = [
            'rows' => [
                [
                    'kecamatan' => 'Kecamatan Antah Berantah',
                    'desa' => 'Desa Fiktif',
                    'nomor_tps' => 1,
                    'dpt_l' => 100,
                    'dpt_p' => 100,
                ]
            ]
        ];

        $response = $this->actingAs($admin)->post('/master/wilayah/import-batch', $payload);
        $response->assertRedirect();
        $response->assertSessionHas('error');
        $response->assertSessionHas('import_errors');

        $this->assertDatabaseMissing('master_wilayah', [
            'nama' => 'Desa Fiktif',
        ]);
    }

    public function test_saksi_cannot_import_or_export_wilayah(): void
    {
        $saksi = User::create([
            'name' => 'Saksi Terlarang',
            'phone_number' => '089988776655',
            'pin_hash' => Hash::make('123456'),
            'role' => 'saksi',
            'is_active' => true,
        ]);

        $this->actingAs($saksi)->get('/master/wilayah/export-data')->assertRedirect(route('qc.input'));
        $this->actingAs($saksi)->post('/master/wilayah/import-batch', ['rows' => []])->assertRedirect(route('qc.input'));
    }
}
