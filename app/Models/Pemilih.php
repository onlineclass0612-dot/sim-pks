<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Pemilih extends Model
{
    protected $table = 'pemilih';
    protected $fillable = [
        'household_id',
        'nik_sementara',
        'nik_resmi',
        'nama',
        'jenis_kelamin',
        'hubungan_keluarga',
        'status_dukungan',
        'catatan_aspirasi',
        'tps_id',
    ];

    public function household()
    {
        return $this->belongsTo(Household::class, 'household_id');
    }

    public function tps()
    {
        return $this->belongsTo(MasterTps::class, 'tps_id');
    }

    /**
     * Kode Warna CSS Hex sesuai PRD Bagian 4.4
     */
    public function getWarnaStatusAttribute(): string
    {
        return match ($this->status_dukungan) {
            'pasti' => '#10B981',       // Hijau
            'potensial' => '#0EA5E9',   // Biru
            'ragu' => '#EAB308',        // Kuning
            'menolak' => '#991B1B',     // Marun
            default => '#6B7280',       // Abu-abu
        };
    }
}
