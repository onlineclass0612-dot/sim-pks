<?php

namespace Tests\Feature;

use App\Models\MasterDapil;
use App\Models\MasterPartai;
use App\Models\MasterTps;
use App\Models\MasterWilayah;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Inertia\Testing\AssertableInertia;
use Tests\TestCase;

class DashboardTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $dapil = MasterDapil::create([
            'nama' => 'DAPIL BONDOWOSO 1',
            'nomor_urut' => 1,
            'alokasi_kursi' => 7,
        ]);

        MasterPartai::create([
            'nomor_urut' => 8,
            'nama_partai' => 'Partai Keadilan Sejahtera',
            'singkatan' => 'PKS',
            'warna_hex' => '#EA580C',
            'is_pks' => true,
        ]);

        $kecamatan = MasterWilayah::create([
            'id' => '35.11.02',
            'tingkat' => 'kecamatan',
            'nama' => 'Tenggarang',
            'dapil_id' => $dapil->id,
        ]);

        $desa = MasterWilayah::create([
            'id' => '35.11.02.2001',
            'parent_id' => '35.11.02',
            'tingkat' => 'desa',
            'nama' => 'Desa Tenggarang',
            'dapil_id' => $dapil->id,
        ]);

        MasterTps::create([
            'desa_id' => $desa->id,
            'nomor_tps' => 1,
            'dpt_l' => 120,
            'dpt_p' => 130,
            'total_dpt' => 250,
        ]);
    }

    public function test_admin_kabupaten_can_access_dashboard_with_proper_kpi_and_charts(): void
    {
        $admin = User::create([
            'name' => 'Admin Kabupaten',
            'phone_number' => '081122334455',
            'pin_hash' => Hash::make('123456'),
            'role' => 'admin_dpk',
            'is_active' => true,
        ]);

        $response = $this->actingAs($admin)->get('/dashboard');
        $response->assertStatus(200);

        $response->assertInertia(fn (AssertableInertia $page) => $page
            ->component('Dashboard')
            ->where('territoryLabel', 'Kabupaten Bondowoso (23 Kecamatan)')
            ->has('greeting')
            ->has('reminder')
            ->has('stats', 4)
            ->where('charts.type', 'admin_dpk')
            ->has('charts.dapil_bars')
            ->has('charts.c1_donut')
        );
    }

    public function test_admin_dpc_can_access_dashboard_with_proper_kpi_and_charts(): void
    {
        $adminDpc = User::create([
            'name' => 'Admin DPC Tenggarang',
            'phone_number' => '082211223344',
            'pin_hash' => Hash::make('123456'),
            'role' => 'admin_dpc',
            'wilayah_id' => '35.11.02',
            'is_active' => true,
        ]);

        $response = $this->actingAs($adminDpc)->get('/dashboard');
        $response->assertStatus(200);

        $response->assertInertia(fn (AssertableInertia $page) => $page
            ->component('Dashboard')
            ->where('territoryLabel', 'Kecamatan Tenggarang')
            ->has('greeting')
            ->has('reminder')
            ->has('stats', 4)
            ->where('charts.type', 'admin_dpc')
            ->has('charts.desa_bars')
            ->has('charts.c1_donut')
        );
    }

    public function test_operator_dpra_can_access_dashboard_with_proper_kpi_and_charts(): void
    {
        $dpra = User::create([
            'name' => 'Operator DPRa Tenggarang',
            'phone_number' => '083311223344',
            'pin_hash' => Hash::make('123456'),
            'role' => 'operator_dpra',
            'wilayah_id' => '35.11.02.2001',
            'is_active' => true,
        ]);

        $response = $this->actingAs($dpra)->get('/dashboard');
        $response->assertStatus(200);

        $response->assertInertia(fn (AssertableInertia $page) => $page
            ->component('Dashboard')
            ->has('territoryLabel')
            ->has('greeting')
            ->has('reminder')
            ->has('stats', 4)
            ->where('charts.type', 'operator_dpra')
            ->has('charts.partai_bars')
            ->has('charts.status_tps_donut')
        );
    }

    public function test_saksi_can_access_dashboard_with_proper_kpi_and_charts(): void
    {
        $tps = MasterTps::first();
        $saksi = User::create([
            'name' => 'Saksi TPS 001',
            'phone_number' => '084411223344',
            'pin_hash' => Hash::make('123456'),
            'role' => 'saksi',
            'tps_id' => $tps->id,
            'wilayah_id' => $tps->desa_id,
            'is_active' => true,
        ]);

        $response = $this->actingAs($saksi)->get('/dashboard');
        $response->assertStatus(200);

        $response->assertInertia(fn (AssertableInertia $page) => $page
            ->component('Dashboard')
            ->has('territoryLabel')
            ->has('greeting')
            ->has('reminder')
            ->has('stats', 4)
            ->where('charts.type', 'saksi')
            ->has('charts.partisipasi_donut')
        );
    }

    public function test_relawan_can_access_dashboard_with_proper_kpi_and_charts(): void
    {
        $relawan = User::create([
            'name' => 'Relawan Desa',
            'phone_number' => '085511223344',
            'pin_hash' => Hash::make('123456'),
            'role' => 'relawan',
            'wilayah_id' => '35.11.02.2001',
            'is_active' => true,
        ]);

        $response = $this->actingAs($relawan)->get('/dashboard');
        $response->assertStatus(200);

        $response->assertInertia(fn (AssertableInertia $page) => $page
            ->component('Dashboard')
            ->has('territoryLabel')
            ->has('greeting')
            ->has('reminder')
            ->has('stats', 4)
            ->where('charts.type', 'relawan')
            ->has('charts.dukungan_donut')
        );
    }
}
