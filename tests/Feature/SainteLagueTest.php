<?php

namespace Tests\Feature;

use App\Http\Controllers\SimulasiKursiController;
use App\Models\MasterDapil;
use App\Models\MasterPartai;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class SainteLagueTest extends TestCase
{
    use RefreshDatabase;

    protected User $user;
    protected MasterDapil $dapil;
    protected MasterPartai $partaiA;
    protected MasterPartai $partaiB;
    protected MasterPartai $partaiC;

    protected function setUp(): void
    {
        parent::setUp();

        $this->dapil = MasterDapil::create([
            'nama' => 'DAPIL BONDOWOSO 1',
            'nomor_urut' => 1,
            'alokasi_kursi' => 5,
        ]);

        $this->partaiA = MasterPartai::create([
            'nomor_urut' => 8,
            'nama_partai' => 'Partai Keadilan Sejahtera',
            'singkatan' => 'PKS',
            'warna_hex' => '#FF8000',
            'is_pks' => true,
        ]);

        $this->partaiB = MasterPartai::create([
            'nomor_urut' => 1,
            'nama_partai' => 'Partai Kebangkitan Bangsa',
            'singkatan' => 'PKB',
            'warna_hex' => '#008000',
            'is_pks' => false,
        ]);

        $this->partaiC = MasterPartai::create([
            'nomor_urut' => 2,
            'nama_partai' => 'Partai Gerindra',
            'singkatan' => 'Gerindra',
            'warna_hex' => '#B22222',
            'is_pks' => false,
        ]);

        $this->user = User::create([
            'name' => 'Operator Simulasi',
            'phone_number' => '081234567888',
            'pin_hash' => Hash::make('123456'),
            'role' => 'admin_dpk',
            'is_active' => true,
        ]);
    }

    public function test_kalkulasi_matematika_murni_sainte_lague_dan_tie_break(): void
    {
        $controller = new SimulasiKursiController();

        $partaiVotes = [
            $this->partaiA->id => ['partai' => $this->partaiA, 'suara' => 15000],
            $this->partaiB->id => ['partai' => $this->partaiB, 'suara' => 9000],
            $this->partaiC->id => ['partai' => $this->partaiC, 'suara' => 4000],
        ];

        // Alokasi 5 kursi:
        // Kursi 1: PKS (15.000 / 1 = 15.000)
        // Kursi 2: PKB (9.000 / 1 = 9.000)
        // Kursi 3: PKS (15.000 / 3 = 5.000)
        // Kursi 4: Gerindra (4.000 / 1 = 4.000)
        // Kursi 5: PKS vs PKB seri 3.000, tie break dimenangkan PKS (suara total 15.000 > 9.000)
        $hasil = $controller->hitungSainteLague($partaiVotes, 5);

        $this->assertCount(5, $hasil['kursi_menang']);

        // Verifikasi alokasi kursi
        $rekapMap = [];
        foreach ($hasil['rekap_partai'] as $r) {
            $rekapMap[$r['partai_id']] = $r['kursi'];
        }

        $this->assertEquals(3, $rekapMap[$this->partaiA->id], 'PKS harus memperoleh 3 kursi');
        $this->assertEquals(1, $rekapMap[$this->partaiB->id], 'PKB harus memperoleh 1 kursi');
        $this->assertEquals(1, $rekapMap[$this->partaiC->id], 'Gerindra harus memperoleh 1 kursi');

        // Verifikasi analisis kursi terakhir
        $analisis = $hasil['analisis_kursi_terakhir'];
        $this->assertNotNull($analisis);
        $this->assertEquals($this->partaiA->id, $analisis['pemenang_kursi_terakhir']->id);
        $this->assertEquals($this->partaiB->id, $analisis['runner_up_partai']->id);
    }

    public function test_pengguna_dapat_mengakses_halaman_simulasi_kursi(): void
    {
        $response = $this->actingAs($this->user)->get('/simulasi-kursi');
        $response->assertStatus(200);
        $response->assertInertia(fn ($page) => $page->component('Simulasi/Kursi'));
    }

    public function test_simulasi_kursi_dengan_custom_votes_skenario(): void
    {
        $payload = [
            'dapil_id' => $this->dapil->id,
            'custom_votes' => [
                $this->partaiA->id => 20000,
                $this->partaiB->id => 5000,
                $this->partaiC->id => 3000,
            ],
        ];

        $response = $this->actingAs($this->user)->get('/simulasi-kursi?' . http_build_query($payload));
        $response->assertStatus(200);
        $response->assertInertia(fn ($page) => $page
            ->component('Simulasi/Kursi')
            ->has('hasilSimulasi.kursi_menang')
        );
    }
}
