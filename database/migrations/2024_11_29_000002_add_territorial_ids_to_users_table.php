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
        Schema::table('users', function (Blueprint $table) {
            $table->string('kecamatan_id', 20)->nullable()->index()->after('role');
            $table->string('desa_id', 20)->nullable()->index()->after('kecamatan_id');

            $table->foreign('kecamatan_id')->references('id')->on('master_wilayah')->nullOnDelete();
            $table->foreign('desa_id')->references('id')->on('master_wilayah')->nullOnDelete();
        });

        // Backfill data wilayah untuk pengguna yang sudah ada
        $users = DB::table('users')->get();
        foreach ($users as $u) {
            $kecamatanId = null;
            $desaId = null;
            $tpsId = $u->tps_id;

            if ($u->role === 'admin_dpc' && $u->wilayah_id) {
                $kecamatanId = $u->wilayah_id;
            } elseif (in_array($u->role, ['operator_dpra', 'relawan']) && $u->wilayah_id) {
                $desaId = $u->wilayah_id;
                $parentKec = DB::table('master_wilayah')->where('id', $desaId)->value('parent_id');
                $kecamatanId = $parentKec;
            } elseif ($u->role === 'saksi' && $u->tps_id) {
                $tps = DB::table('master_tps')->where('id', $u->tps_id)->first();
                if ($tps) {
                    $desaId = $tps->desa_id;
                    $parentKec = DB::table('master_wilayah')->where('id', $desaId)->value('parent_id');
                    $kecamatanId = $parentKec;
                }
            }

            DB::table('users')->where('id', $u->id)->update([
                'kecamatan_id' => $kecamatanId,
                'desa_id' => $desaId,
            ]);
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropForeign(['kecamatan_id']);
            $table->dropForeign(['desa_id']);
            $table->dropColumn(['kecamatan_id', 'desa_id']);
        });
    }
};
