<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class AppSetting extends Model
{
    protected $table = 'app_settings';
    protected $primaryKey = 'key';
    public $incrementing = false;
    protected $keyType = 'string';

    protected $fillable = ['key', 'value'];

    /**
     * Ambil nilai setting berdasarkan key
     */
    public static function get(string $key, $default = null)
    {
        $setting = static::find($key);
        if (!$setting) {
            return $default;
        }

        $decoded = json_decode($setting->value, true);
        return (json_last_error() === JSON_ERROR_NONE) ? $decoded : $setting->value;
    }

    /**
     * Simpan / Perbarui nilai setting
     */
    public static function set(string $key, $value): static
    {
        $payload = is_array($value) || is_bool($value) || is_numeric($value)
            ? json_encode($value)
            : $value;

        return static::updateOrCreate(
            ['key' => $key],
            ['value' => $payload]
        );
    }

    /**
     * Status apakah Master Data terkunci untuk operasional Hari-H
     */
    public static function isMasterDataLocked(): bool
    {
        return (bool) static::get('master_data_locked', false);
    }
}
