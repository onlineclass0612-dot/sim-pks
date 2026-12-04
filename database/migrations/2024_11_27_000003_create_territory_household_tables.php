<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // 1. Households (Kartu Keluarga Sementara - Unit Rumah Tangga)
        Schema::create('households', function (Blueprint $table) {
            $table->id();
            $table->string('kk_sementara', 50)->unique(); // e.g. "KK-35.11.04-00123"
            $table->string('desa_id', 20)->index();
            $table->foreign('desa_id')->references('id')->on('master_wilayah')->cascadeOnDelete();
            $table->string('rt', 10)->nullable();
            $table->string('rw', 10)->nullable();
            $table->string('alamat_patokan')->nullable();
            $table->string('kepala_keluarga_alias', 100)->nullable(); // e.g. "Bpk. Slamet"
            $table->decimal('latitude', 10, 8); // Bounding box: -8.25 s/d -7.70
            $table->decimal('longitude', 11, 8); // Bounding box: 113.60 s/d 114.05
            $table->foreignId('relawan_id')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });

        // 2. Pemilih (Individu Hak Pilih - NIK Sementara & 5 Warna Dukungan)
        Schema::create('pemilih', function (Blueprint $table) {
            $table->id();
            $table->foreignId('household_id')->constrained('households')->cascadeOnDelete();
            $table->string('nik_sementara', 50)->unique(); // e.g. "NIK-35.11.04-00123-01"
            $table->string('nik_resmi', 20)->nullable()->index(); // Opsional jika warga berkenan
            $table->string('nama', 100);
            $table->enum('jenis_kelamin', ['L', 'P'])->default('L');
            $table->enum('hubungan_keluarga', ['kepala_keluarga', 'istri', 'anak', 'orang_tua', 'lainnya'])->default('kepala_keluarga');
            $table->enum('status_dukungan', ['pasti', 'potensial', 'ragu', 'menolak', 'belum_terpetakan'])->default('belum_terpetakan');
            $table->text('catatan_aspirasi')->nullable();
            $table->unsignedBigInteger('tps_id')->nullable()->index();
            $table->timestamps();
        });

        // 3. Kunjungan (Riwayat Kunjungan Door-to-Door)
        Schema::create('kunjungan', function (Blueprint $table) {
            $table->id();
            $table->foreignId('relawan_id')->constrained('users')->cascadeOnDelete();
            $table->foreignId('household_id')->constrained('households')->cascadeOnDelete();
            $table->decimal('latitude_checkin', 10, 8);
            $table->decimal('longitude_checkin', 11, 8);
            $table->timestamp('waktu_kunjungan');
            $table->text('catatan')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('kunjungan');
        Schema::dropIfExists('pemilih');
        Schema::dropIfExists('households');
    }
};
