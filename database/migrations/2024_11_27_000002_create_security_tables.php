<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // 1. Login Attempts (Proteksi Brute-force Server-side)
        Schema::create('login_attempts', function (Blueprint $table) {
            $table->id();
            $table->string('identifier', 100)->index(); // No. HP atau Email
            $table->string('ip_address', 45)->nullable();
            $table->integer('attempt_count')->default(1);
            $table->timestamp('locked_until')->nullable();
            $table->timestamps();
        });

        // 2. Permohonan Lupa PIN (Zero-Cost Queue)
        Schema::create('pin_reset_requests', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->string('phone_number', 20);
            $table->string('device_id', 100)->nullable();
            $table->string('ip_address', 45)->nullable();
            $table->enum('status', ['pending', 'approved', 'rejected'])->default('pending');
            $table->string('temp_pin', 10)->nullable();
            $table->foreignId('processed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('processed_at')->nullable();
            $table->timestamps();
        });

        // 3. Sequence Counters (Generator Atomik untuk NIK & KK Sementara)
        Schema::create('sequence_counters', function (Blueprint $table) {
            $table->string('key_name', 50)->primary(); // e.g. "kk_counter", "nik_counter"
            $table->unsignedBigInteger('current_val')->default(0);
            $table->timestamps();
        });

        // 4. Backup Arsip (Snapshot Terenkripsi Server-side)
        Schema::create('backup_arsip', function (Blueprint $table) {
            $table->id();
            $table->string('nama_file');
            $table->unsignedBigInteger('ukuran_bytes');
            $table->string('checksum_sha256', 64);
            $table->unsignedBigInteger('total_baris')->default(0);
            $table->foreignId('dibuat_oleh')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('backup_arsip');
        Schema::dropIfExists('sequence_counters');
        Schema::dropIfExists('pin_reset_requests');
        Schema::dropIfExists('login_attempts');
    }
};
