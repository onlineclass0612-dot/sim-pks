<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class CheckinSaksi extends Model
{
    protected $table = 'checkins_saksi';
    protected $fillable = [
        'saksi_id',
        'tps_id',
        'metode_checkin',
        'latitude',
        'longitude',
        'gmaps_url',
        'alasan_darurat',
        'waktu_checkin',
    ];

    protected $casts = [
        'waktu_checkin' => 'datetime',
    ];

    public function saksi()
    {
        return $this->belongsTo(User::class, 'saksi_id');
    }

    public function tps()
    {
        return $this->belongsTo(MasterTps::class, 'tps_id');
    }
}
