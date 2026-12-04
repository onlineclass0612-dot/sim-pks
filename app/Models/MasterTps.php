<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class MasterTps extends Model
{
    protected $table = 'master_tps';
    protected $fillable = [
        'desa_id',
        'nomor_tps',
        'dpt_l',
        'dpt_p',
        'total_dpt',
        'latitude',
        'longitude',
    ];

    public function desa()
    {
        return $this->belongsTo(MasterWilayah::class, 'desa_id', 'id');
    }

    public function hasil()
    {
        return $this->hasOne(HasilTps::class, 'tps_id');
    }

    public function saksi()
    {
        return $this->hasMany(User::class, 'tps_id')->where('role', 'saksi');
    }

    public function saksiUtama()
    {
        return $this->hasOne(User::class, 'tps_id')->where('role', 'saksi')->where('is_active', true);
    }

    public function checkins()
    {
        return $this->hasMany(CheckinSaksi::class, 'tps_id');
    }

    public function latestCheckin()
    {
        return $this->hasOne(CheckinSaksi::class, 'tps_id')->latestOfMany('waktu_checkin');
    }
}
