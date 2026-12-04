<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // 1. Master Dapil (Daerah Pemilihan DPRD Kabupaten Bondowoso)
        Schema::create('master_dapil', function (Blueprint $table) {
            $table->id();
            $table->string('nama', 100); // e.g. "DAPIL BONDOWOSO 1"
            $table->integer('nomor_urut')->default(1);
            $table->integer('alokasi_kursi')->default(7);
            $table->timestamps();
        });

        // 2. Master Wilayah (Kecamatan & Desa)
        Schema::create('master_wilayah', function (Blueprint $table) {
            $table->string('id', 20)->primary(); // e.g. "35.11.04" (Kecamatan) or "35.11.04.2001" (Desa)
            $table->string('parent_id', 20)->nullable()->index();
            $table->enum('tingkat', ['kecamatan', 'desa']);
            $table->string('nama', 100);
            $table->foreignId('dapil_id')->nullable()->constrained('master_dapil')->nullOnDelete();
            $table->timestamps();
        });

        // 3. Master TPS
        Schema::create('master_tps', function (Blueprint $table) {
            $table->id();
            $table->string('desa_id', 20)->index();
            $table->foreign('desa_id')->references('id')->on('master_wilayah')->cascadeOnDelete();
            $table->integer('nomor_tps');
            $table->integer('dpt_l')->default(0);
            $table->integer('dpt_p')->default(0);
            $table->integer('total_dpt')->default(0);
            $table->decimal('latitude', 10, 8)->nullable();
            $table->decimal('longitude', 11, 8)->nullable();
            $table->timestamps();

            $table->unique(['desa_id', 'nomor_tps']);
        });

        // 4. Master Partai Peserta Pemilu
        Schema::create('master_partai', function (Blueprint $table) {
            $table->id();
            $table->integer('nomor_urut')->unique();
            $table->string('nama_partai', 100);
            $table->string('singkatan', 30);
            $table->string('warna_hex', 10)->default('#6B7280');
            $table->boolean('is_pks')->default(false);
            $table->string('logo_url')->nullable();
            $table->timestamps();
        });

        // 5. Master Jabatan
        Schema::create('master_jabatan', function (Blueprint $table) {
            $table->id();
            $table->string('nama_jabatan', 100);
            $table->enum('tingkat', ['dpd', 'dpc', 'dpra']);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('master_jabatan');
        Schema::dropIfExists('master_partai');
        Schema::dropIfExists('master_tps');
        Schema::dropIfExists('master_wilayah');
        Schema::dropIfExists('master_dapil');
    }
};
