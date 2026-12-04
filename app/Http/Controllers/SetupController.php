<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Services\PhoneNumberNormalizer;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;

class SetupController extends Controller
{
    public function show()
    {
        if (User::exists()) {
            return redirect()->route('login')->with('info', 'Sistem sudah diinisialisasi.');
        }

        return Inertia::render('Setup');
    }

    public function store(Request $request)
    {
        if (User::exists()) {
            return redirect()->route('login')->with('error', 'Sistem sudah diinisialisasi.');
        }

        $expectedCode = config('app.setup_code', env('KODE_AKTIVASI_SETUP', 'PKS-BDW-SETUP-2024'));

        if ($request->kode_aktivasi !== $expectedCode) {
            throw ValidationException::withMessages([
                'kode_aktivasi' => 'Kode Aktivasi Instalasi tidak valid. Silakan periksa kunci secret server Anda.',
            ]);
        }

        if ($request->filled('phone_number')) {
            $normalized = PhoneNumberNormalizer::normalize($request->phone_number);
            if ($normalized) {
                $request->merge(['phone_number' => $normalized]);
            }
        }

        $passwordInput = $request->input('password') ?? $request->input('pin');
        if ($passwordInput) {
            $request->merge(['password' => $passwordInput]);
        }

        $request->validate([
            'name' => 'required|string|max:100',
            'phone_number' => ['required', 'regex:/^08[0-9]{8,13}$/', 'unique:users,phone_number'],
            'password' => ['required', 'string', 'min:6'],
        ], [
            'phone_number.required' => 'Nomor WhatsApp wajib diisi.',
            'phone_number.regex' => 'Format nomor WhatsApp tidak valid (harus diawali 08 dan berjumlah 10-15 digit angka).',
            'phone_number.unique' => 'Nomor WhatsApp ini sudah terdaftar di sistem.',
            'password.required' => 'Kata sandi wajib diisi.',
            'password.min' => 'Kata sandi minimal 6 karakter.',
        ]);

        $user = User::create([
            'name' => $request->name,
            'phone_number' => $request->phone_number,
            'password' => Hash::make($request->password),
            'pin_hash' => Hash::make($request->password),
            'role' => 'admin_dpk', // Nilai teknis DB untuk Admin Kabupaten/Kota
            'is_active' => true,
        ]);

        Auth::login($user);

        return redirect()->route('dashboard')->with('success', 'Selamat Datang! Akun Admin Kabupaten/Kota pertama berhasil dibuat.');
    }
}
