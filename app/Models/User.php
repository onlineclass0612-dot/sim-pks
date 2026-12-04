<?php

namespace App\Models;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;

class User extends Authenticatable
{
    /** @use HasFactory<\Database\Factories\UserFactory> */
    use HasFactory, Notifiable;

    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'name',
        'phone_number',
        'pin_hash',
        'email',
        'password',
        'role',
        'kecamatan_id',
        'desa_id',
        'wilayah_id',
        'tps_id',
        'is_active',
    ];

    /**
     * The attributes that should be hidden for serialization.
     *
     * @var list<string>
     */
    protected $hidden = [
        'password',
        'pin_hash',
        'remember_token',
    ];

    /**
     * The accessors to append to the model's array and JSON form.
     *
     * @var list<string>
     */
    protected $appends = [
        'role_label',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'is_active' => 'boolean',
        ];
    }

    /**
     * Helper Peran & Otorisasi
     */
    public function isAdminKabupaten(): bool
    {
        return $this->role === 'admin_dpk';
    }

    public function isAdminDpk(): bool
    {
        return $this->isAdminKabupaten();
    }

    public function isAdminDpc(): bool
    {
        return $this->role === 'admin_dpc';
    }

    public function isAnyAdmin(): bool
    {
        return in_array($this->role, ['admin_dpk', 'admin_dpc']);
    }

    public function isOperatorDpra(): bool
    {
        return $this->role === 'operator_dpra';
    }

    public function isSaksi(): bool
    {
        return $this->role === 'saksi';
    }

    public function isRelawan(): bool
    {
        return $this->role === 'relawan';
    }

    /**
     * Generate kata sandi alfanumerik kuat dan mobile-friendly (default: 8 karakter)
     */
    public static function generateSecurePassword(int $length = 8): string
    {
        return \App\Services\PasswordGenerator::generate($length);
    }

    /**
     * Label resmi peran (Wajib: "Admin Kabupaten/Kota", BUKAN "Admin DPK")
     */
    public function getRoleLabelAttribute(): string
    {
        return match ($this->role) {
            'admin_dpk' => 'Admin Kabupaten/Kota',
            'admin_dpc' => 'Admin DPC',
            'operator_dpra' => 'Operator DPRa',
            'saksi' => 'Saksi TPS',
            'relawan' => 'Relawan',
            default => 'Pengguna',
        };
    }

    public function kecamatan()
    {
        return $this->belongsTo(MasterWilayah::class, 'kecamatan_id', 'id');
    }

    public function desa()
    {
        return $this->belongsTo(MasterWilayah::class, 'desa_id', 'id');
    }

    public function wilayah()
    {
        return $this->belongsTo(MasterWilayah::class, 'wilayah_id', 'id');
    }

    public function tps()
    {
        return $this->belongsTo(MasterTps::class, 'tps_id');
    }

    public function assignedDesa()
    {
        return $this->belongsToMany(MasterWilayah::class, 'user_wilayah', 'user_id', 'wilayah_id');
    }

    /**
     * Dapatkan seluruh ID desa/kelurahan yang ditugaskan kepada personil ini (1 atau banyak desa)
     *
     * @return array<string>
     */
    public function getAssignedDesaIds(): array
    {
        $ids = [];
        if ($this->relationLoaded('assignedDesa')) {
            $ids = $this->assignedDesa->pluck('id')->toArray();
        } else {
            $ids = $this->assignedDesa()->pluck('master_wilayah.id')->toArray();
        }

        if ($this->desa_id && !in_array($this->desa_id, $ids)) {
            $ids[] = $this->desa_id;
        }

        if ($this->wilayah_id && !in_array($this->wilayah_id, $ids) && strlen($this->wilayah_id) > 8) {
            $ids[] = $this->wilayah_id;
        }

        return array_values(array_unique(array_filter($ids)));
    }
}
