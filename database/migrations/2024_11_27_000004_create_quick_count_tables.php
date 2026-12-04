<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // 1. Checkins Saksi di TPS
        Schema::create('checkins_saksi', function (Blueprint $table) {
            $table->id();
            $table->foreignId('saksi_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('tps_id')->constrained('master_tps')->cascadeOnDelete();
            $table->enum('metode_checkin', ['gps', 'gmaps_link', 'darurat_alasan'])->default('gps');
            $table->decimal('latitude', 10, 8)->nullable();
            $table->decimal('longitude', 11, 8)->nullable();
            $table->text('gmaps_url')->nullable();
            $table->text('alasan_darurat')->nullable();
            $table->timestamp('waktu_checkin');
            $table->timestamps();
        });

        // 2. Hasil TPS (Rekapitulasi Formulir C1 Plano)
        Schema::create('hasil_tps', function (Blueprint $table) {
            $table->id();
            $table->foreignId('tps_id')->unique()->constrained('master_tps')->cascadeOnDelete();
            $table->foreignId('saksi_id')->constrained('users')->cascadeOnDelete();
            $table->integer('suara_sah')->default(0);
            $table->integer('suara_tidak_sah')->default(0);
            $table->integer('total_pengguna_hak_pilih')->default(0); // Validasi: suara_sah + suara_tidak_sah
            $table->integer('dpt_hadir')->default(0);
            $table->integer('dptb_hadir')->default(0);
            $table->integer('dpk_hadir')->default(0);
            $table->string('foto_c1_url')->nullable();
            $table->enum('status', ['draft', 'dikirim', 'terverifikasi', 'ditolak'])->default('draft');
            $table->text('catatan_verifikasi')->nullable();
            $table->foreignId('verified_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('verified_at')->nullable();
            $table->timestamps();
        });

        // 3. Suara TPS (Rincian Suara per Partai)
        Schema::create('suara_tps', function (Blueprint $table) {
            $table->id();
            $table->foreignId('hasil_tps_id')->constrained('hasil_tps')->cascadeOnDelete();
            $table->foreignId('partai_id')->constrained('master_partai')->cascadeOnDelete();
            $table->integer('jumlah_suara')->default(0);
            $table->timestamps();

            $table->unique(['hasil_tps_id', 'partai_id']);
        });

        // 4. Log Perubahan (Audit Trail Forensik Suara)
        Schema::create('log_perubahan', function (Blueprint $table) {
            $table->id();
            $table->string('tabel_nama', 50);
            $table->unsignedBigInteger('record_id');
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->enum('aksi', ['INSERT', 'UPDATE', 'DELETE']);
            $table->json('data_lama')->nullable();
            $table->json('data_baru')->nullable();
            $table->text('alasan')->nullable();
            $table->string('ip_address', 45)->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('log_perubahan');
        Schema::dropIfExists('suara_tps');
        Schema::dropIfExists('hasil_tps');
        Schema::dropIfExists('checkins_saksi');
    }
};
