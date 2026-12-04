<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class LogPerubahan extends Model
{
    protected $table = 'log_perubahan';
    public $timestamps = false; // Hanya created_at

    protected $fillable = [
        'tabel_nama',
        'record_id',
        'user_id',
        'aksi',
        'data_lama',
        'data_baru',
        'alasan',
        'ip_address',
        'created_at',
    ];

    protected $casts = [
        'data_lama' => 'array',
        'data_baru' => 'array',
        'created_at' => 'datetime',
    ];

    public function user()
    {
        return $this->belongsTo(User::class, 'user_id');
    }
}
