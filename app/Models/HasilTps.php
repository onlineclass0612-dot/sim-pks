<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class HasilTps extends Model
{
    protected $table = 'hasil_tps';
    protected $fillable = [
        'tps_id',
        'saksi_id',
        'suara_sah',
        'suara_tidak_sah',
        'total_pengguna_hak_pilih',
        'dpt_hadir',
        'dptb_hadir',
        'dpk_hadir',
        'foto_c1_url',
        'status',
        'catatan_verifikasi',
        'verified_by',
        'verified_at',
    ];

    protected $casts = [
        'verified_at' => 'datetime',
        'suara_sah' => 'integer',
        'suara_tidak_sah' => 'integer',
        'total_pengguna_hak_pilih' => 'integer',
    ];

    public function tps()
    {
        return $this->belongsTo(MasterTps::class, 'tps_id');
    }

    public function saksi()
    {
        return $this->belongsTo(User::class, 'saksi_id');
    }

    public function verifikator()
    {
        return $this->belongsTo(User::class, 'verified_by');
    }

    public function suaraPartai()
    {
        return $this->hasMany(SuaraTps::class, 'hasil_tps_id');
    }

    /**
     * Validasi Matematika C1 sesuai PRD Bagian 4.6
     * Suara Sah + Suara Tidak Sah == Total Pengguna Hak Pilih
     */
    public function isValidMath(): bool
    {
        return ($this->suara_sah + $this->suara_tidak_sah) === $this->total_pengguna_hak_pilih;
    }
}
