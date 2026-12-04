<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Household extends Model
{
    protected $table = 'households';
    protected $fillable = [
        'kk_sementara',
        'desa_id',
        'rt',
        'rw',
        'alamat_patokan',
        'kepala_keluarga_alias',
        'latitude',
        'longitude',
        'relawan_id',
    ];

    public function desa()
    {
        return $this->belongsTo(MasterWilayah::class, 'desa_id', 'id');
    }

    public function relawan()
    {
        return $this->belongsTo(User::class, 'relawan_id');
    }

    public function pemilih()
    {
        return $this->hasMany(Pemilih::class, 'household_id');
    }

    public function kunjungan()
    {
        return $this->hasMany(Kunjungan::class, 'household_id');
    }
}
