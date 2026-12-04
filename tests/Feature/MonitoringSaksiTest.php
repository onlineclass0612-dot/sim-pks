<?php

namespace Tests\Feature;

use App\Models\CheckinSaksi;
use App\Models\HasilTps;
use App\Models\MasterDapil;
use App\Models\MasterPartai;
use App\Models\MasterTps;
use App\Models\MasterWilayah;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class MonitoringSaksiTest extends TestCase
{
    use RefreshDatabase;

    protected User $adminKabupaten;
    protected User $adminDpc;
    protected User $operatorDpra;
    protected User $saksi;
    protected User $relawan;

    protected MasterWilayah $kec1;
    protected MasterWilayah $kec2;
    protected MasterWilayah $desa1;
    protected MasterWilayah $desa2;
    protected MasterTps $tps1;
    protected MasterTps $tps2;

    protected function setUp(): void
    {
        parent::setUp();

        $dapil = MasterDapil::create([
            'nama' => 'DAPIL BONDOWOSO 1',
            'nomor_urut' => 1,
            'alokasi_kursi' => 7,
        ]);

        $this->kec1 = MasterWilayah::create([
            'id' => '35.11.01',
            'tingkat' => 'kecamatan',
            'nama' => 'Bondowoso',
            'dapil_id' => $dapil->id,
        ]);

        $this->kec2 = MasterWilayah::create([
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

        $this->tps1 = MasterTps::create([
            'desa_id' => $this->desa1->id,
            'nomor_tps' => 1,
            'total_dpt' => 250,
            'latitude' => -7.915,
            'longitude' => 113.821,
        ]);

        $this->tps2 = MasterTps::create([
            'desa_id' => $this->desa2->id,
            'nomor_tps' => 1,
            'total_dpt' => 300,
            'latitude' => -7.925,
            'longitude' => 113.831,
        ]);

        $this->adminKabupaten = User::create([
            'name' => 'Admin Kabupaten',
            'phone_number' => '081111111111',
            'pin_hash' => Hash::make('123456'),
            'role' => 'admin_dpk',
            'is_active' => true,
        ]);

        $this->adminDpc = User::create([
            'name' => 'Admin DPC Bondowoso',
            'phone_number' => '082222222222',
            'pin_hash' => Hash::make('123456'),
            'role' => 'admin_dpc',
            'kecamatan_id' => $this->kec1->id,
            'is_active' => true,
        ]);

        $this->operatorDpra = User::create([
            'name' => 'Operator DPRa Dabasah',
            'phone_number' => '083333333333',
            'pin_hash' => Hash::make('123456'),
            'role' => 'operator_dpra',
            'kecamatan_id' => $this->kec1->id,
            'desa_id' => $this->desa1->id,
            'is_active' => true,
        ]);

        $this->saksi = User::create([
            'name' => 'Saksi TPS 1 Dabasah',
            'phone_number' => '084444444444',
            'pin_hash' => Hash::make('123456'),
            'role' => 'saksi',
            'tps_id' => $this->tps1->id,
            'is_active' => true,
        ]);

        $this->relawan = User::create([
            'name' => 'Relawan Lapangan',
            'phone_number' => '085555555555',
            'pin_hash' => Hash::make('123456'),
            'role' => 'relawan',
            'is_active' => true,
        ]);
    }

    public function test_admin_kabupaten_dapat_mengakses_pusat_kontrol_saksi(): void
    {
        $response = $this->actingAs($this->adminKabupaten)->get('/monitoring/saksi');
        $response->assertStatus(200);
        $response->assertInertia(fn ($page) =>
            $page->component('Monitoring/Saksi')
                ->has('stats.total_tps')
                ->has('stats.total_hadir')
                ->has('stats.c1_terverifikasi')
                ->where('stats.total_tps', 2)
        );
    }

    public function test_admin_dpc_terbatasi_pada_kecamatannya_saja(): void
    {
        // Admin DPC kec1 hanya boleh melihat TPS di kec1 (tps1), bukan tps2 (di kec2)
        $response = $this->actingAs($this->adminDpc)->get('/monitoring/saksi');
        $response->assertStatus(200);
        $response->assertInertia(fn ($page) =>
            $page->component('Monitoring/Saksi')
                ->where('stats.total_tps', 1)
                ->has('tpsList.data', 1)
                ->where('tpsList.data.0.id', $this->tps1->id)
        );
    }

    public function test_operator_dpra_terbatasi_pada_desanya_saja(): void
    {
        $response = $this->actingAs($this->operatorDpra)->get('/monitoring/saksi');
        $response->assertStatus(200);
        $response->assertInertia(fn ($page) =>
            $page->component('Monitoring/Saksi')
                ->where('stats.total_tps', 1)
                ->has('tpsList.data', 1)
                ->where('tpsList.data.0.desa_id', $this->desa1->id)
        );
    }

    public function test_saksi_dan_relawan_dilarang_mengakses_pusat_kontrol_saksi(): void
    {
        $responseSaksi = $this->actingAs($this->saksi)->get('/monitoring/saksi');
        $responseSaksi->assertRedirect(route('qc.input'));

        $responseRelawan = $this->actingAs($this->relawan)->get('/monitoring/saksi');
        $responseRelawan->assertRedirect(route('kunjungan.index'));
    }

    public function test_absensi_dan_status_c1_terdata_dengan_benar(): void
    {
        // Buat checkin saksi pada tps1
        CheckinSaksi::create([
            'saksi_id' => $this->saksi->id,
            'tps_id' => $this->tps1->id,
            'metode_checkin' => 'gps',
            'latitude' => -7.915,
            'longitude' => 113.821,
            'waktu_checkin' => now(),
        ]);

        // Buat hasil C1 pada tps1 (dikirim)
        HasilTps::create([
            'tps_id' => $this->tps1->id,
            'saksi_id' => $this->saksi->id,
            'suara_sah' => 200,
            'suara_tidak_sah' => 10,
            'total_pengguna_hak_pilih' => 210,
            'status' => 'dikirim',
        ]);

        $response = $this->actingAs($this->adminKabupaten)->get('/monitoring/saksi?tab=absensi');
        $response->assertStatus(200);
        $response->assertInertia(fn ($page) =>
            $page->component('Monitoring/Saksi')
                ->where('stats.total_hadir', 1)
                ->where('stats.total_belum_hadir', 1)
                ->where('stats.c1_dikirim', 1)
        );
    }
}
