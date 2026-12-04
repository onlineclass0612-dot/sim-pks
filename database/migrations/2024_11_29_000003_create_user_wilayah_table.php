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
        Schema::create('user_wilayah', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
            $table->string('wilayah_id', 20);
            $table->foreign('wilayah_id')->references('id')->on('master_wilayah')->cascadeOnDelete();
            $table->unique(['user_id', 'wilayah_id']);
            $table->timestamps();
        });

        // Backfill data awal: untuk pengguna yang sudah memiliki desa_id / wilayah_id tingkat desa
        $users = DB::table('users')
            ->whereNotNull('desa_id')
            ->orWhere(function ($q) {
                $q->whereIn('role', ['operator_dpra', 'relawan'])->whereNotNull('wilayah_id');
            })
            ->get();

        foreach ($users as $u) {
            $desaId = $u->desa_id ?? $u->wilayah_id;
            if ($desaId) {
                // Pastikan desa ada di master_wilayah
                $exists = DB::table('master_wilayah')->where('id', $desaId)->exists();
                if ($exists) {
                    DB::table('user_wilayah')->insertOrIgnore([
                        'user_id' => $u->id,
                        'wilayah_id' => $desaId,
                        'created_at' => now(),
                        'updated_at' => now(),
                    ]);
                }
            }
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('user_wilayah');
    }
};
