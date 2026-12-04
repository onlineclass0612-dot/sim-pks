<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class MasterWilayah extends Model
{
    protected $table = 'master_wilayah';
    public $incrementing = false;
    protected $keyType = 'string';

    protected $fillable = ['id', 'parent_id', 'tingkat', 'nama', 'dapil_id'];

    public function parent()
    {
        return $this->belongsTo(MasterWilayah::class, 'parent_id', 'id');
    }

    public function children()
    {
        return $this->hasMany(MasterWilayah::class, 'parent_id', 'id');
    }

    public function dapil()
    {
        return $this->belongsTo(MasterDapil::class, 'dapil_id');
    }

    public function tps()
    {
        return $this->hasMany(MasterTps::class, 'desa_id', 'id');
    }

    public function households()
    {
        return $this->hasMany(Household::class, 'desa_id', 'id');
    }

    public function users()
    {
        return $this->hasMany(User::class, 'wilayah_id', 'id');
    }

    public function tpsUnderKecamatan()
    {
        return $this->hasManyThrough(MasterTps::class, MasterWilayah::class, 'parent_id', 'desa_id', 'id', 'id');
    }
}
