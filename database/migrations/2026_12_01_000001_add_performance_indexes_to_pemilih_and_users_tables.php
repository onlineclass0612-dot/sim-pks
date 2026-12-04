<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Menambahkan indeks performa B-Tree pada kolom yang paling sering
     * difilter dan diagregasi untuk mendukung skala puluhan ribu data.
     */
    public function up(): void
    {
        Schema::table('pemilih', function (Blueprint $table) {
            $table->index('status_dukungan', 'idx_pemilih_status_dukungan');
            $table->index(['household_id', 'status_dukungan'], 'idx_pemilih_household_status');
        });

        Schema::table('users', function (Blueprint $table) {
            $table->index('role', 'idx_users_role');
            $table->index(['role', 'is_active'], 'idx_users_role_active');
        });

        Schema::table('kunjungan', function (Blueprint $table) {
            $table->index('waktu_kunjungan', 'idx_kunjungan_waktu');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('pemilih', function (Blueprint $table) {
            $table->dropIndex('idx_pemilih_status_dukungan');
            $table->dropIndex('idx_pemilih_household_status');
        });

        Schema::table('users', function (Blueprint $table) {
            $table->dropIndex('idx_users_role');
            $table->dropIndex('idx_users_role_active');
        });

        Schema::table('kunjungan', function (Blueprint $table) {
            $table->dropIndex('idx_kunjungan_waktu');
        });
    }
};
