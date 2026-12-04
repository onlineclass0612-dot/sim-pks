<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class MasterDapil extends Model
{
    protected $table = 'master_dapil';
    protected $fillable = ['nama', 'nomor_urut', 'alokasi_kursi'];

    public function wilayah()
    {
        return $this->hasMany(MasterWilayah::class, 'dapil_id');
    }

    public function kecamatan()
    {
        return $this->hasMany(MasterWilayah::class, 'dapil_id')->where('tingkat', 'kecamatan');
    }

    public function desa()
    {
        return $this->hasMany(MasterWilayah::class, 'dapil_id')->where('tingkat', 'desa');
    }
}
