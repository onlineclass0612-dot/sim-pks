<?php

namespace Tests\Feature;

use App\Models\Household;
use App\Models\MasterDapil;
use App\Models\MasterWilayah;
use App\Models\Pemilih;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class PetaSebaranTest extends TestCase
{
    use RefreshDatabase;

    protected User $adminDpk;
    protected User $adminDpc;
    protected MasterWilayah $kecamatan1;
    protected MasterWilayah $kecamatan2;
    protected MasterWilayah $desa1;
    protected MasterWilayah $desa2;
    protected Household $household1;
    protected Household $household2;

    protected function setUp(): void
    {
        parent::setUp();

        $dapil = MasterDapil::create([
            'nama' => 'DAPIL BONDOWOSO 1',
            'nomor_urut' => 1,
            'alokasi_kursi' => 7,
        ]);

        $this->kecamatan1 = MasterWilayah::create([
            'id' => '35.11.01',
            'tingkat' => 'kecamatan',
            'nama' => 'Bondowoso',
            'dapil_id' => $dapil->id,
        ]);

        $this->kecamatan2 = MasterWilayah::create([
            'id' => '35.11.02',
            'tingkat' => 'kecamatan',
            'nama' => 'Tenggarang',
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
            'nama' => 'Tenggarang',
            'dapil_id' => $dapil->id,
        ]);

        $this->adminDpk = User::create([
            'name' => 'Admin DPK Bondowoso',
            'email' => 'admin@pks.id',
            'password' => Hash::make('password123'),
            'role' => 'admin_dpk',
            'is_active' => true,
        ]);

        $this->adminDpc = User::create([
            'name' => 'Admin DPC Tenggarang',
            'email' => 'dpc.tenggarang@pks.id',
            'password' => Hash::make('password123'),
            'role' => 'admin_dpc',
            'wilayah_id' => '35.11.02',
            'is_active' => true,
        ]);

        // Household 1: di Dabasah (Kec. Bondowoso)
        $this->household1 = Household::create([
            'kk_sementara' => 'KK-35.11.01-00001',
            'desa_id' => $this->desa1->id,
            'rt' => '01',
            'rw' => '02',
            'alamat_patokan' => 'Dekat Alun-Alun',
            'kepala_keluarga_alias' => 'Keluarga Bpk Ahmad',
            'latitude' => '-7.91350000',
            'longitude' => '113.82140000',
            'relawan_id' => $this->adminDpk->id,
        ]);

        Pemilih::create([
            'household_id' => $this->household1->id,
            'nik_sementara' => 'NIK-001-01',
            'nama' => 'Ahmad Fauzi',
            'jenis_kelamin' => 'L',
            'hubungan_keluarga' => 'kepala_keluarga',
            'status_dukungan' => 'pasti',
        ]);

        // Household 2: di Tenggarang (Kec. Tenggarang)
        $this->household2 = Household::create([
            'kk_sementara' => 'KK-35.11.02-00001',
            'desa_id' => $this->desa2->id,
            'rt' => '03',
            'rw' => '01',
            'alamat_patokan' => 'Depan Balai Desa',
            'kepala_keluarga_alias' => 'Keluarga Bpk Bambang',
            'latitude' => '-7.92500000',
            'longitude' => '113.84000000',
            'relawan_id' => $this->adminDpk->id,
        ]);

        Pemilih::create([
            'household_id' => $this->household2->id,
            'nik_sementara' => 'NIK-002-01',
            'nama' => 'Bambang Irawan',
            'jenis_kelamin' => 'L',
            'hubungan_keluarga' => 'kepala_keluarga',
            'status_dukungan' => 'ragu',
        ]);
    }

    public function test_guest_cannot_access_peta_sebaran(): void
    {
        $response = $this->get('/peta-sebaran');
        $response->assertRedirect('/login');
    }

    public function test_admin_dpk_can_view_all_households_on_map(): void
    {
        $response = $this->actingAs($this->adminDpk)->get('/peta-sebaran');

        $response->assertOk();
        $response->assertInertia(fn ($page) =>
            $page->component('Peta/Index')
                ->has('households', 2)
                ->where('stats.total_rumah', 2)
                ->where('stats.pasti', 1)
                ->where('stats.ragu', 1)
        );
    }

    public function test_admin_dpc_is_scoped_to_their_kecamatan(): void
    {
        $response = $this->actingAs($this->adminDpc)->get('/peta-sebaran');

        $response->assertOk();
        $response->assertInertia(fn ($page) =>
            $page->component('Peta/Index')
                ->has('households', 1)
                ->where('households.0.id', $this->household2->id)
                ->where('stats.total_rumah', 1)
        );
    }

    public function test_filtering_by_status_dukungan(): void
    {
        $response = $this->actingAs($this->adminDpk)->get('/peta-sebaran?status_dukungan=pasti');

        $response->assertOk();
        $response->assertInertia(fn ($page) =>
            $page->component('Peta/Index')
                ->has('households', 1)
                ->where('households.0.id', $this->household1->id)
        );
    }

    public function test_filtering_by_search_query(): void
    {
        $response = $this->actingAs($this->adminDpk)->get('/peta-sebaran?search=Bambang');

        $response->assertOk();
        $response->assertInertia(fn ($page) =>
            $page->component('Peta/Index')
                ->has('households', 1)
                ->where('households.0.id', $this->household2->id)
        );
    }
}
