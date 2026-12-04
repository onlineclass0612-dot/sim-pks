<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        // 1. Pastikan setiap user yang hanya memiliki pin_hash disinkronkan ke password
        DB::statement("UPDATE users SET password = pin_hash WHERE (password IS NULL OR password = '') AND pin_hash IS NOT NULL");

        // 2. Modifikasi tabel users agar phone_number wajib (atau nullable untuk backward compatibility jika ada user tanpa HP)
        Schema::table('users', function (Blueprint $table) {
            // Kolom email dan pin_hash tetap dibiarkan ada/nullable agar tidak merusak foreign key atau relasi lama,
            // namun seluruh alur autentikasi dan validasi beralih 100% ke phone_number dan password.
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        // Tidak diperlukan rollback karena data tersinkronisasi aman
    }
};
