<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Kunjungan extends Model
{
    protected $table = 'kunjungan';
    protected $fillable = [
        'relawan_id',
        'household_id',
        'latitude_checkin',
        'longitude_checkin',
        'waktu_kunjungan',
        'catatan',
    ];

    protected $casts = [
        'waktu_kunjungan' => 'datetime',
    ];

    public function relawan()
    {
        return $this->belongsTo(User::class, 'relawan_id');
    }

    public function household()
    {
        return $this->belongsTo(Household::class, 'household_id');
    }
}
