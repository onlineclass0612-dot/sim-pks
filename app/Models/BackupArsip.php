<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class BackupArsip extends Model
{
    protected $table = 'backup_arsip';

    protected $fillable = [
        'nama_file',
        'ukuran_bytes',
        'checksum_sha256',
        'total_baris',
        'dibuat_oleh',
    ];

    public function pembuat()
    {
        return $this->belongsTo(User::class, 'dibuat_oleh');
    }
}
