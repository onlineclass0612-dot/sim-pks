<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class MasterPartai extends Model
{
    protected $table = 'master_partai';
    protected $fillable = [
        'nomor_urut',
        'nama_partai',
        'singkatan',
        'warna_hex',
        'is_pks',
        'logo_url',
    ];

    protected $casts = [
        'is_pks' => 'boolean',
    ];
}
