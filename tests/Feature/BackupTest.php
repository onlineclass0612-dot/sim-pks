<?php

namespace Tests\Feature;

use App\Models\BackupArsip;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class BackupTest extends TestCase
{
    use RefreshDatabase;

    protected User $adminKabupaten;
    protected User $relawan;

    protected function setUp(): void
    {
        parent::setUp();

        $this->adminKabupaten = User::create([
            'name' => 'Admin Kabupaten Bondowoso',
            'phone_number' => '081234567891',
            'pin_hash' => Hash::make('123456'),
            'role' => 'admin_dpk',
            'is_active' => true,
        ]);

        $this->relawan = User::create([
            'name' => 'Relawan Desa',
            'phone_number' => '081234567892',
            'pin_hash' => Hash::make('123456'),
            'role' => 'relawan',
            'is_active' => true,
        ]);
    }

    public function test_admin_kabupaten_dapat_mengakses_halaman_backup(): void
    {
        $response = $this->actingAs($this->adminKabupaten)->get('/pengaturan/backup');
        $response->assertStatus(200);
        $response->assertInertia(fn ($page) => $page->component('Pengaturan/Backup'));
    }

    public function test_relawan_tidak_dapat_mengakses_halaman_backup(): void
    {
        $response = $this->actingAs($this->relawan)->get('/pengaturan/backup');
        // Relawan secara otomatis dialihkan ke ruang lingkup kerjanya (kunjungan)
        $response->assertRedirect(route('kunjungan.index'));
    }

    public function test_operator_dpra_ditolak_mengakses_halaman_backup(): void
    {
        $operator = User::create([
            'name' => 'Operator Desa',
            'phone_number' => '081234567893',
            'pin_hash' => Hash::make('123456'),
            'role' => 'operator_dpra',
            'is_active' => true,
        ]);

        $response = $this->actingAs($operator)->get('/pengaturan/backup');
        $response->assertStatus(403);
    }

    public function test_admin_kabupaten_dapat_mengekspor_snapshot_database(): void
    {
        $response = $this->actingAs($this->adminKabupaten)->getJson('/pengaturan/backup/export');
        $response->assertStatus(200);
        $response->assertJsonStructure([
            'success',
            'fileName',
            'checksum',
            'snapshot' => [
                'app',
                'exported_at',
                'summary',
                'data',
            ],
        ]);

        $this->assertDatabaseHas('backup_arsip', [
            'dibuat_oleh' => $this->adminKabupaten->id,
        ]);
    }

    public function test_admin_kabupaten_dapat_mencatat_arsip_terenkripsi(): void
    {
        $payload = [
            'nama_file' => 'SIM_PKS_CADANGAN_20241127.simpks',
            'ukuran_bytes' => 102400,
            'checksum_sha256' => hash('sha256', 'mock_encrypted_content'),
            'total_baris' => 150,
        ];

        $response = $this->actingAs($this->adminKabupaten)->post('/pengaturan/backup/simpan-arsip', $payload);
        $response->assertRedirect();
        $response->assertSessionHas('success');

        $this->assertDatabaseHas('backup_arsip', [
            'nama_file' => 'SIM_PKS_CADANGAN_20241127.simpks',
            'total_baris' => 150,
        ]);
    }
}
