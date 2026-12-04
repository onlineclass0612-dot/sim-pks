<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class PasswordController extends Controller
{
    /**
     * Memperbarui kata sandi akun pengguna.
     * Mendukung kata sandi alfanumerik maupun kata sandi angka 6-digit lapangan.
     */
    public function update(Request $request): RedirectResponse
    {
        $user = $request->user();

        // 1. Validasi konfirmasi dan panjang minimal (minimal 6 karakter)
        $request->validate([
            'current_password' => ['required', 'string'],
            'password' => ['required', 'string', 'min:6', 'confirmed'],
        ], [
            'current_password.required' => 'Kata sandi saat ini wajib diisi.',
            'password.required' => 'Kata sandi baru wajib diisi.',
            'password.min' => 'Kata sandi baru minimal 6 karakter.',
            'password.confirmed' => 'Konfirmasi kata sandi baru tidak cocok.',
        ]);

        // 2. Verifikasi kecocokan kata sandi lama
        $currentPasswordValid = false;
        if (!empty($user->password) && Hash::check($request->current_password, $user->password)) {
            $currentPasswordValid = true;
        } elseif (!empty($user->pin_hash) && Hash::check($request->current_password, $user->pin_hash)) {
            $currentPasswordValid = true;
        }

        if (!$currentPasswordValid) {
            throw ValidationException::withMessages([
                'current_password' => 'Kata sandi saat ini yang Anda masukkan salah.',
            ]);
        }

        // 3. Simpan kata sandi baru (sinkronkan ke kolom password dan pin_hash)
        $newPassword = $request->password;
        $user->update([
            'password' => Hash::make($newPassword),
            'pin_hash' => Hash::make($newPassword),
        ]);

        return back()->with('success', 'Kata sandi berhasil diperbarui.');
    }
}
