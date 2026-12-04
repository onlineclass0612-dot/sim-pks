<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SuaraTps extends Model
{
    protected $table = 'suara_tps';
    protected $fillable = [
        'hasil_tps_id',
        'partai_id',
        'jumlah_suara',
    ];

    public function hasilTps()
    {
        return $this->belongsTo(HasilTps::class, 'hasil_tps_id');
    }

    public function partai()
    {
        return $this->belongsTo(MasterPartai::class, 'partai_id');
    }
}
