<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\PinResetRequest;
use App\Models\User;
use App\Services\PhoneNumberNormalizer;
use Carbon\Carbon;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Route;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class AuthenticatedSessionController extends Controller
{
    /**
     * Tampilkan halaman login (Tema Gelap PKS)
     */
    public function create(Request $request): Response
    {
        return Inertia::render('Auth/Login', [
            'canResetPassword' => Route::has('password.request'),
            'status' => session('status'),
            'error' => session('error'),
        ]);
    }

    /**
     * Memproses login pengguna cerdas (Menggunakan Nomor WhatsApp & Kata Sandi)
     */
    public function store(Request $request): RedirectResponse
    {
        $ip = $request->ip();

        // 1. Ambil input login (Nomor WhatsApp)
        $phoneInput = trim($request->input('phone_number')
            ?? $request->input('login')
            ?? $request->input('identifier')
            ?? $request->input('email') ?? '');

        // 2. Ambil input kata sandi (mendukung kata sandi alfanumerik maupun 6-digit angka numerik saksi)
        $passwordInput = $request->input('password')
            ?? $request->input('pin');

        if (empty($phoneInput) || empty($passwordInput)) {
            throw ValidationException::withMessages([
                'phone_number' => 'Nomor WhatsApp dan Kata Sandi wajib diisi.',
            ]);
        }

        // 3. Normalisasi nomor WhatsApp
        $cleanPhone = PhoneNumberNormalizer::normalize($phoneInput);
        $phoneVariations = PhoneNumberNormalizer::getVariations($phoneInput);

        $this->checkBruteForceLock($cleanPhone ?: $phoneInput, $ip);

        // 4. Cari pengguna berdasarkan Nomor WhatsApp (atau email jika akun legacy)
        $user = User::whereIn('phone_number', $phoneVariations)
            ->when(filter_var($phoneInput, FILTER_VALIDATE_EMAIL), fn($q) => $q->orWhere('email', $phoneInput))
            ->first();

        // 5. Verifikasi Kata Sandi
        $isPasswordValid = false;
        if ($user && !empty($user->password)) {
            $isPasswordValid = Hash::check($passwordInput, $user->password);
        }

        if (!$user || !$isPasswordValid) {
            $this->recordFailedAttempt($cleanPhone ?: $phoneInput, $ip);
            throw ValidationException::withMessages([
                'phone_number' => 'Nomor WhatsApp atau Kata Sandi yang Anda masukkan salah.',
            ]);
        }

        // Cek status keaktifan user
        if (!$user->is_active) {
            throw ValidationException::withMessages([
                'phone_number' => 'Akun Anda dinonaktifkan. Silakan hubungi Admin Kabupaten/Kota.',
            ]);
        }

        // Reset catatan kegagalan login saat berhasil
        DB::table('login_attempts')->where('identifier', $cleanPhone ?: $phoneInput)->delete();

        Auth::login($user, $request->boolean('remember'));
        $request->session()->regenerate();

        // Pengalihan berbasis peran
        if ($user->isSaksi()) {
            return redirect()->intended(route('qc.input'));
        }

        if ($user->isRelawan()) {
            return redirect()->intended(route('kunjungan.index'));
        }

        return redirect()->intended(route('dashboard'));
    }

    /**
     * Memeriksa apakah akun sedang dikunci karena 5 kali kegagalan berturut-turut
     */
    protected function checkBruteForceLock(string $identifier, string $ip): void
    {
        $attempt = DB::table('login_attempts')->where('identifier', $identifier)->first();

        if ($attempt && $attempt->locked_until) {
            $lockedUntil = Carbon::parse($attempt->locked_until);
            if ($lockedUntil->isFuture()) {
                $remainingSeconds = now()->diffInSeconds($lockedUntil);
                $minutes = floor($remainingSeconds / 60);
                $seconds = $remainingSeconds % 60;
                $formattedTime = sprintf('%02d:%02d', $minutes, $seconds);

                throw ValidationException::withMessages([
                    'phone_number' => "Akun terkunci sementara karena 5 kali kegagalan. Coba lagi dalam {$formattedTime}.",
                ]);
            }
        }
    }

    /**
     * Mencatat kegagalan login
     */
    protected function recordFailedAttempt(string $identifier, string $ip): void
    {
        $attempt = DB::table('login_attempts')->where('identifier', $identifier)->first();

        if (!$attempt) {
            DB::table('login_attempts')->insert([
                'identifier' => $identifier,
                'ip_address' => $ip,
                'attempt_count' => 1,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
            return;
        }

        $newCount = $attempt->attempt_count + 1;
        $lockedUntil = null;

        if ($newCount >= 5) {
            $lockedUntil = now()->addMinutes(5); // Kunci 5 menit
        }

        DB::table('login_attempts')->where('identifier', $identifier)->update([
            'attempt_count' => $newCount,
            'locked_until' => $lockedUntil,
            'updated_at' => now(),
        ]);
    }

    /**
     * Permohonan Reset PIN (Zero-Cost Lupa PIN)
     */
    public function forgotPin(Request $request): RedirectResponse
    {
        $request->validate([
            'phone_number' => ['required', 'string'],
            'device_id' => ['nullable', 'string'],
        ]);

        $phone = $request->phone_number;
        $deviceId = $request->device_id ?? 'unknown';
        $ip = $request->ip();
        $oneHourAgo = now()->subHour();

        // 1. Batas 3 permintaan per nomor HP per jam
        $phoneRequests = DB::table('pin_reset_requests')
            ->where('phone_number', $phone)
            ->where('created_at', '>=', $oneHourAgo)
            ->count();

        // 2. Batas 5 permintaan per perangkat per jam
        $deviceRequests = DB::table('pin_reset_requests')
            ->where('device_id', $deviceId)
            ->where('created_at', '>=', $oneHourAgo)
            ->count();

        // 3. Batas 10 permintaan per IP per jam
        $ipRequests = DB::table('pin_reset_requests')
            ->where('ip_address', $ip)
            ->where('created_at', '>=', $oneHourAgo)
            ->count();

        $message = 'Permohonan reset PIN telah dicatat. Silakan hubungi Admin Kabupaten/Kota untuk mendapatkan PIN baru.';

        // Jika melewati batas laju, tetap tampilkan pesan yang sama agar aman dari enumerasi
        if ($phoneRequests >= 3 || $deviceRequests >= 5 || $ipRequests >= 10) {
            return back()->with('status', $message);
        }

        $user = User::where('phone_number', $phone)->first();

        if ($user) {
            PinResetRequest::create([
                'user_id' => $user->id,
                'phone_number' => $phone,
                'device_id' => $deviceId,
                'ip_address' => $ip,
                'status' => 'pending',
            ]);
        }

        return back()->with('status', $message);
    }

    /**
     * Logout
     */
    public function destroy(Request $request): RedirectResponse
    {
        Auth::guard('web')->logout();

        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect('/login');
    }

    /**
     * One-Click Login Akun Demo untuk Kemudahan Testing Manual
     */
    public function demoLogin(Request $request): RedirectResponse
    {
        if (!app()->environment('local', 'testing')) {
            abort(404);
        }

        $role = $request->input('role', 'admin');

        $user = match ($role) {
            'dpc', 'admin_dpc' => User::where('role', 'admin_dpc')->first() ?? User::where('phone_number', '081234567891')->first(),
            'dpra', 'operator_dpra' => User::where('role', 'operator_dpra')->first() ?? User::where('phone_number', '081234567894')->first(),
            'saksi' => User::where('role', 'saksi')->first() ?? User::where('phone_number', '081234567892')->first(),
            'relawan' => User::where('role', 'relawan')->first() ?? User::where('phone_number', '081234567893')->first(),
            default => User::where('role', 'admin_dpk')->first() ?? User::where('phone_number', '081234567890')->first(),
        };

        // Jika akun demo belum ada di DB, buat secara instan
        if (!$user) {
            $user = User::create([
                'name' => 'Admin Demo Kabupaten',
                'email' => 'admin.kab@demo.pks.id',
                'phone_number' => '081234567890',
                'pin_hash' => Hash::make('123456'),
                'password' => Hash::make('password123'),
                'role' => 'admin_dpk',
                'is_active' => true,
            ]);
        }

        Auth::login($user);
        $request->session()->regenerate();

        if ($user->isSaksi()) {
            return redirect()->intended(route('dashboard'))->with('success', "Berhasil masuk sebagai {$user->name} (Saksi TPS)");
        }

        if ($user->isRelawan()) {
            return redirect()->intended(route('dashboard'))->with('success', "Berhasil masuk sebagai {$user->name} (Relawan Lapangan)");
        }

        return redirect()->intended(route('dashboard'))->with('success', "Selamat datang di SIM PKS! Berhasil masuk 1-klik sebagai {$user->name} ({$user->role_label})");
    }
}
