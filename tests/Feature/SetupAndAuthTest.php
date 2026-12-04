<?php

namespace Tests\Feature;

use App\Models\PinResetRequest;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class SetupAndAuthTest extends TestCase
{
    use RefreshDatabase;

    public function test_uninitialized_system_redirects_to_setup(): void
    {
        $response = $this->get('/login');
        $response->assertRedirect(route('setup.index'));
    }

    public function test_setup_page_can_be_rendered_when_no_users(): void
    {
        $response = $this->get('/setup');
        $response->assertStatus(200);
    }

    public function test_setup_fails_with_invalid_activation_code(): void
    {
        $response = $this->post('/setup', [
            'kode_aktivasi' => 'WRONG-SECRET',
            'name' => 'Admin Test',
            'phone_number' => '081234567890',
            'password' => '123456',
        ]);

        $response->assertSessionHasErrors('kode_aktivasi');
        $this->assertDatabaseCount('users', 0);
    }

    public function test_setup_succeeds_and_creates_first_admin_kabupaten(): void
    {
        $response = $this->post('/setup', [
            'kode_aktivasi' => 'PKS-BDW-SETUP-2024',
            'name' => 'Admin Utama Bondowoso',
            'phone_number' => '081234567890',
            'password' => '123456',
        ]);

        $response->assertRedirect(route('dashboard'));
        $this->assertDatabaseHas('users', [
            'name' => 'Admin Utama Bondowoso',
            'phone_number' => '081234567890',
            'role' => 'admin_dpk',
        ]);

        $this->assertAuthenticated();
    }

    public function test_setup_is_permanently_locked_after_first_admin_exists(): void
    {
        User::create([
            'name' => 'Existing Admin',
            'phone_number' => '081234567890',
            'password' => Hash::make('123456'),
            'role' => 'admin_dpk',
            'is_active' => true,
        ]);

        $response = $this->get('/setup');
        $response->assertRedirect(route('login'));
    }

    public function test_login_with_phone_and_valid_pin(): void
    {
        $user = User::create([
            'name' => 'Saksi TPS 01',
            'phone_number' => '089876543210',
            'password' => Hash::make('654321'),
            'role' => 'saksi',
            'is_active' => true,
        ]);

        $response = $this->post('/login', [
            'phone_number' => '089876543210',
            'password' => '654321',
        ]);

        $this->assertAuthenticatedAs($user);
        $response->assertRedirect(route('qc.input'));
    }

    public function test_login_fails_with_invalid_pin(): void
    {
        User::create([
            'name' => 'Relawan Desa',
            'phone_number' => '081112223334',
            'password' => Hash::make('112233'),
            'role' => 'relawan',
            'is_active' => true,
        ]);

        $response = $this->post('/login', [
            'phone_number' => '081112223334',
            'password' => '999999',
        ]);

        $response->assertSessionHasErrors('phone_number');
        $this->assertGuest();
    }

    public function test_forgot_pin_request_records_into_queue(): void
    {
        $user = User::create([
            'name' => 'Kader PKS',
            'phone_number' => '085556667778',
            'password' => Hash::make('123456'),
            'role' => 'relawan',
            'is_active' => true,
        ]);

        $response = $this->post('/forgot-pin', [
            'phone_number' => '085556667778',
            'device_id' => 'device_test_123',
        ]);

        $response->assertSessionHas('status');
        $this->assertDatabaseHas('pin_reset_requests', [
            'user_id' => $user->id,
            'phone_number' => '085556667778',
            'device_id' => 'device_test_123',
            'status' => 'pending',
        ]);
    }

    public function test_one_click_demo_login_authenticates_admin_kabupaten(): void
    {
        $response = $this->post('/demo-login', ['role' => 'admin']);

        $response->assertRedirect(route('dashboard'));
        $this->assertAuthenticated();
        $this->assertEquals('admin_dpk', auth()->user()->role);
    }
}
