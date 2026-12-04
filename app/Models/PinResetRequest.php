<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PinResetRequest extends Model
{
    protected $table = 'pin_reset_requests';
    protected $fillable = [
        'user_id',
        'phone_number',
        'device_id',
        'ip_address',
        'status',
        'temp_pin',
        'processed_by',
        'processed_at',
    ];

    protected $casts = [
        'processed_at' => 'datetime',
    ];

    public function user()
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function processor()
    {
        return $this->belongsTo(User::class, 'processed_by');
    }
}
