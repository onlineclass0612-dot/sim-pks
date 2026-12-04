<?php

namespace Tests\Feature;

use App\Models\MasterDapil;
use App\Models\MasterTps;
use App\Models\MasterWilayah;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class OperatorDpraAndImportTest extends TestCase
{
    use RefreshDatabase;

    protected MasterWilayah $kecamatan;
    protected MasterWilayah $desa1;
    protected MasterWilayah $desa2;
    protected MasterTps $tps1Desa1;
    protected MasterTps $tps2Desa1;
    protected MasterTps $tps1Desa2;
    protected User $operatorDpra;

    protected function setUp(): void
    {
        parent::setUp();

        $dapil = MasterDapil::create([
            'nama' => 'DAPIL BONDOWOSO 1',
            'nomor_urut' => 1,
            'alokasi_kursi' => 7,
        ]);

        $this->kecamatan = MasterWilayah::create([
            'id' => '35.11.01',
            'tingkat' => 'kecamatan',
            'nama' => 'Bondowoso',
            'dapil_id' => $dapil->id,
        ]);

        $this->desa1 = MasterWilayah::create([
            'id' => '35.11.01.2001',
            'parent_id' => '35.11.01',
            'tingkat' => 'desa',
            'nama' => 'Blindungan',
            'dapil_id' => $dapil->id,
        ]);

        $this->desa2 = MasterWilayah::create([
            'id' => '35.11.01.2002',
            'parent_id' => '35.11.01',
            'tingkat' => 'desa',
            'nama' => 'Kademangan',
            'dapil_id' => $dapil->id,
        ]);

        $this->tps1Desa1 = MasterTps::create([
            'desa_id' => $this->desa1->id,
            'nomor_tps' => 1,
            'dpt_l' => 150,
            'dpt_p' => 150,
            'total_dpt' => 300,
        ]);

        $this->tps2Desa1 = MasterTps::create([
            'desa_id' => $this->desa1->id,
            'nomor_tps' => 2,
            'dpt_l' => 140,
            'dpt_p' => 140,
            'total_dpt' => 280,
        ]);

        $this->tps1Desa2 = MasterTps::create([
            'desa_id' => $this->desa2->id,
            'nomor_tps' => 1,
            'dpt_l' => 160,
            'dpt_p' => 160,
            'total_dpt' => 320,
        ]);

        $this->operatorDpra = User::create([
            'name' => 'Operator DPRa Blindungan',
            'phone_number' => '081234560001',
            'pin_hash' => Hash::make('123456'),
            'role' => 'operator_dpra',
            'wilayah_id' => $this->desa1->id,
            'is_active' => true,
        ]);
    }

    public function test_operator_dpra_can_access_master_pengguna_and_data_is_isolated(): void
    {
        // Personil Desa 1 (Blindungan)
        $saksiDesa1 = User::create([
            'name' => 'Saksi Blindungan TPS 1',
            'phone_number' => '081234560010',
            'pin_hash' => Hash::make('123456'),
            'role' => 'saksi',
            'tps_id' => $this->tps1Desa1->id,
            'wilayah_id' => $this->desa1->id,
            'is_active' => true,
        ]);

        // Personil Desa 2 (Kademangan)
        $saksiDesa2 = User::create([
            'name' => 'Saksi Kademangan TPS 1',
            'phone_number' => '081234560020',
            'pin_hash' => Hash::make('123456'),
            'role' => 'saksi',
            'tps_id' => $this->tps1Desa2->id,
            'wilayah_id' => $this->desa2->id,
            'is_active' => true,
        ]);

        $response = $this->actingAs($this->operatorDpra)->get('/master/pengguna');
        $response->assertStatus(200);

        $response->assertInertia(fn (\Inertia\Testing\AssertableInertia $page) => $page
            ->component('Master/Pengguna')
            ->has('users.data', 1)
            ->where('users.data.0.name', 'Saksi Blindungan TPS 1')
            ->has('coverageStats', fn (\Inertia\Testing\AssertableInertia $stats) => $stats
                ->where('total_tps', 2)
                ->where('tps_terisi', 1)
                ->where('coverage_saksi_pct', 50)
                ->etc()
            )
        );
    }

    public function test_operator_dpra_can_create_saksi_and_relawan_in_their_village(): void
    {
        // 1. Buat Saksi TPS di Desa Blindungan
        $responseSaksi = $this->actingAs($this->operatorDpra)->post('/master/pengguna', [
            'name' => 'Saksi Baru TPS 1',
            'role' => 'saksi',
            'auth_type' => 'phone',
            'phone_number' => '081234569999',
            'tps_id' => $this->tps1Desa1->id,
        ]);

        $responseSaksi->assertRedirect();
        $this->assertDatabaseHas('users', [
            'name' => 'Saksi Baru TPS 1',
            'phone_number' => '081234569999',
            'role' => 'saksi',
            'tps_id' => $this->tps1Desa1->id,
            'wilayah_id' => $this->desa1->id,
        ]);

        // 2. Buat Relawan di Desa Blindungan
        $responseRelawan = $this->actingAs($this->operatorDpra)->post('/master/pengguna', [
            'name' => 'Relawan Baru Blindungan',
            'role' => 'relawan',
            'auth_type' => 'phone',
            'phone_number' => '081234568888',
            'wilayah_id' => $this->desa1->id,
        ]);

        $responseRelawan->assertRedirect();
        $this->assertDatabaseHas('users', [
            'name' => 'Relawan Baru Blindungan',
            'phone_number' => '081234568888',
            'role' => 'relawan',
            'wilayah_id' => $this->desa1->id,
        ]);
    }

    public function test_operator_dpra_cannot_create_saksi_outside_their_village(): void
    {
        $response = $this->actingAs($this->operatorDpra)->post('/master/pengguna', [
            'name' => 'Saksi Ilegal Luar Desa',
            'role' => 'saksi',
            'auth_type' => 'phone',
            'phone_number' => '081234567777',
            'tps_id' => $this->tps1Desa2->id, // TPS di Desa Kademangan
        ]);

        $response->assertStatus(403);
        $this->assertDatabaseMissing('users', [
            'phone_number' => '081234567777',
        ]);
    }

    public function test_operator_dpra_cannot_create_higher_roles(): void
    {
        $response = $this->actingAs($this->operatorDpra)->post('/master/pengguna', [
            'name' => 'Penyusup Admin',
            'role' => 'admin_dpk',
            'auth_type' => 'phone',
            'phone_number' => '081234566666',
        ]);

        $response->assertSessionHasErrors('role');
        $this->assertDatabaseMissing('users', [
            'phone_number' => '081234566666',
        ]);
    }

    public function test_phone_number_only_login_with_formatting_variants(): void
    {
        $saksi = User::create([
            'name' => 'Saksi Ahmad',
            'phone_number' => '081234567890',
            'password' => Hash::make('654321'),
            'pin_hash' => Hash::make('654321'),
            'role' => 'saksi',
            'tps_id' => $this->tps1Desa1->id,
            'is_active' => true,
        ]);

        // 1. Login menggunakan format '08...'
        $response1 = $this->post('/login', [
            'phone_number' => '081234567890',
            'pin' => '654321',
        ]);
        $response1->assertRedirect(route('qc.input'));
        $this->assertAuthenticatedAs($saksi);

        $this->post('/logout');
        $this->assertGuest();

        // 2. Login menggunakan format '+628...' atau '628...'
        $response2 = $this->post('/login', [
            'phone_number' => '+6281234567890',
            'pin' => '654321',
        ]);
        $response2->assertRedirect(route('qc.input'));
        $this->assertAuthenticatedAs($saksi);
    }

    public function test_batch_import_saksi_success_with_pins(): void
    {
        $response = $this->actingAs($this->operatorDpra)->post('/master/pengguna/import', [
            'role' => 'saksi',
            'rows' => [
                [
                    'name' => 'Saksi Batch 1',
                    'phone_number' => '081299990001',
                    'nomor_tps' => 1,
                ],
                [
                    'name' => 'Saksi Batch 2',
                    'phone_number' => '081299990002',
                    'nomor_tps' => 2,
                ],
            ],
        ]);

        $response->assertRedirect();
        $response->assertSessionHas('success');
        $response->assertSessionHas('import_credentials');

        $this->assertDatabaseHas('users', [
            'name' => 'Saksi Batch 1',
            'phone_number' => '081299990001',
            'role' => 'saksi',
            'tps_id' => $this->tps1Desa1->id,
            'is_active' => true,
        ]);

        $this->assertDatabaseHas('users', [
            'name' => 'Saksi Batch 2',
            'phone_number' => '081299990002',
            'role' => 'saksi',
            'tps_id' => $this->tps2Desa1->id,
            'is_active' => true,
        ]);

        $credentials = session('import_credentials');
        $this->assertCount(2, $credentials);
        $this->assertEquals(8, strlen($credentials[0]['pin']));
    }

    public function test_batch_import_rejects_duplicate_phone_in_batch(): void
    {
        $response = $this->actingAs($this->operatorDpra)->post('/master/pengguna/import', [
            'role' => 'saksi',
            'rows' => [
                [
                    'name' => 'Saksi A',
                    'phone_number' => '081299998888',
                    'nomor_tps' => 1,
                ],
                [
                    'name' => 'Saksi B',
                    'phone_number' => '081299998888', // Duplikat nomor HP
                    'nomor_tps' => 2,
                ],
            ],
        ]);

        $response->assertRedirect();
        $response->assertSessionHas('error');
        $response->assertSessionHas('import_errors');

        // Pastikan tidak ada data yang tersimpan karena rollback transaksi
        $this->assertDatabaseMissing('users', [
            'name' => 'Saksi A',
        ]);
        $this->assertDatabaseMissing('users', [
            'name' => 'Saksi B',
        ]);
    }

    public function test_batch_import_saksi_rejects_double_assignment_to_same_tps(): void
    {
        $response = $this->actingAs($this->operatorDpra)->post('/master/pengguna/import', [
            'role' => 'saksi',
            'rows' => [
                [
                    'name' => 'Saksi TPS 1 - Orang Pertama',
                    'phone_number' => '081299997771',
                    'nomor_tps' => 1,
                ],
                [
                    'name' => 'Saksi TPS 1 - Orang Kedua',
                    'phone_number' => '081299997772',
                    'nomor_tps' => 1, // Dua saksi menarget TPS yang sama
                ],
            ],
        ]);

        $response->assertRedirect();
        $response->assertSessionHas('error');
        $response->assertSessionHas('import_errors');

        $this->assertDatabaseMissing('users', [
            'name' => 'Saksi TPS 1 - Orang Pertama',
        ]);
    }

    public function test_operator_dpra_can_reset_pin_and_toggle_active_for_village_saksi(): void
    {
        $saksi = User::create([
            'name' => 'Saksi Blindungan Reset',
            'phone_number' => '081234991122',
            'pin_hash' => Hash::make('111111'),
            'role' => 'saksi',
            'tps_id' => $this->tps1Desa1->id,
            'wilayah_id' => $this->desa1->id,
            'is_active' => true,
        ]);

        // Reset PIN
        $responseReset = $this->actingAs($this->operatorDpra)->post("/master/pengguna/{$saksi->id}/reset-pin");
        $responseReset->assertRedirect();
        $responseReset->assertSessionHas('success');
        $responseReset->assertSessionHas('new_credentials');

        $saksi->refresh();
        $this->assertFalse(Hash::check('111111', $saksi->pin_hash));

        // Toggle Active
        $responseToggle = $this->actingAs($this->operatorDpra)->post("/master/pengguna/{$saksi->id}/toggle-active");
        $responseToggle->assertRedirect();
        $saksi->refresh();
        $this->assertFalse($saksi->is_active);
    }

    public function test_pembuatan_pengguna_otomatis_mengisi_hierarki_id_wilayah(): void
    {
        $admin = User::create([
            'name' => 'Admin DPK Tester',
            'phone_number' => '081234569999',
            'pin_hash' => Hash::make('123456'),
            'role' => 'admin_dpk',
            'is_active' => true,
        ]);

        // 1. Admin DPC: hanya kecamatan_id
        $resDpc = $this->actingAs($admin)->post('/master/pengguna', [
            'name' => 'Admin DPC Baru',
            'role' => 'admin_dpc',
            'auth_type' => 'phone',
            'phone_number' => '081234500001',
            'wilayah_id' => $this->kecamatan->id,
        ]);
        $resDpc->assertRedirect();
        $userDpc = User::where('phone_number', '081234500001')->firstOrFail();
        $this->assertEquals($this->kecamatan->id, $userDpc->kecamatan_id);
        $this->assertNull($userDpc->desa_id);
        $this->assertNull($userDpc->tps_id);

        // 2. Operator DPRa: kecamatan_id + desa_id
        $resDpra = $this->actingAs($admin)->post('/master/pengguna', [
            'name' => 'Operator DPRa Baru',
            'role' => 'operator_dpra',
            'auth_type' => 'phone',
            'phone_number' => '081234500002',
            'wilayah_id' => $this->desa1->id,
        ]);
        $resDpra->assertRedirect();
        $userDpra = User::where('phone_number', '081234500002')->firstOrFail();
        $this->assertEquals($this->kecamatan->id, $userDpra->kecamatan_id);
        $this->assertEquals($this->desa1->id, $userDpra->desa_id);
        $this->assertNull($userDpra->tps_id);

        // 3. Relawan: kecamatan_id + desa_id
        $resRelawan = $this->actingAs($admin)->post('/master/pengguna', [
            'name' => 'Relawan Baru',
            'role' => 'relawan',
            'auth_type' => 'phone',
            'phone_number' => '081234500003',
            'wilayah_id' => $this->desa1->id,
        ]);
        $resRelawan->assertRedirect();
        $userRelawan = User::where('phone_number', '081234500003')->firstOrFail();
        $this->assertEquals($this->kecamatan->id, $userRelawan->kecamatan_id);
        $this->assertEquals($this->desa1->id, $userRelawan->desa_id);
        $this->assertNull($userRelawan->tps_id);

        // 4. Saksi TPS: kecamatan_id + desa_id + tps_id
        $resSaksi = $this->actingAs($admin)->post('/master/pengguna', [
            'name' => 'Saksi TPS Baru',
            'role' => 'saksi',
            'auth_type' => 'phone',
            'phone_number' => '081234500004',
            'tps_id' => $this->tps1Desa1->id,
        ]);
        $resSaksi->assertRedirect();
        $userSaksi = User::where('phone_number', '081234500004')->firstOrFail();
        $this->assertEquals($this->kecamatan->id, $userSaksi->kecamatan_id);
        $this->assertEquals($this->desa1->id, $userSaksi->desa_id);
        $this->assertEquals($this->tps1Desa1->id, $userSaksi->tps_id);
    }
}
