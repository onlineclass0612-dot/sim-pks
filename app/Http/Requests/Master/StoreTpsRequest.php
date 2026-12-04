<?php

namespace App\Http\Requests\Master;

use Illuminate\Foundation\Http\FormRequest;

class StoreTpsRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'desa_id' => 'required|exists:master_wilayah,id',
            'nomor_tps' => 'required|integer|min:1',
            'dpt_l' => 'nullable|integer|min:0',
            'dpt_p' => 'nullable|integer|min:0',
            'latitude' => 'nullable|numeric|between:-8.25,-7.70',
            'longitude' => 'nullable|numeric|between:113.60,114.05',
        ];
    }

    public function messages(): array
    {
        return [
            'desa_id.required' => 'Desa induk wajib dipilih.',
            'desa_id.exists' => 'Desa tidak ditemukan di sistem.',
            'nomor_tps.required' => 'Nomor TPS wajib diisi.',
            'nomor_tps.integer' => 'Nomor TPS harus berupa bilangan bulat.',
            'latitude.between' => 'Titik lintang berada di luar batas Bondowoso (-8.25 s.d -7.70).',
            'longitude.between' => 'Titik bujur berada di luar batas Bondowoso (113.60 s.d 114.05).',
        ];
    }
}
