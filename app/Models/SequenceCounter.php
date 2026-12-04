<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\DB;

class SequenceCounter extends Model
{
    protected $table = 'sequence_counters';
    protected $primaryKey = 'key_name';
    public $incrementing = false;
    protected $keyType = 'string';

    protected $fillable = ['key_name', 'current_val'];

    /**
     * Mengambil nilai berikutnya secara atomik (Anti-Race Condition)
     */
    public static function getNextVal(string $keyName): int
    {
        return DB::transaction(function () use ($keyName) {
            $counter = self::lockForUpdate()->find($keyName);

            if (!$counter) {
                $counter = self::create([
                    'key_name' => $keyName,
                    'current_val' => 1,
                ]);
                return 1;
            }

            $counter->increment('current_val');
            return $counter->current_val;
        });
    }
}
