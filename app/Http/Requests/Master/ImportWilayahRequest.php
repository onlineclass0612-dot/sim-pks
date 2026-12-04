<?php

namespace App\Http\Requests\Master;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Auth;

class ImportWilayahRequest extends FormRequest
{
    public function authorize(): bool
    {
        return Auth::check() && Auth::user()->isAdminKabupaten();
    }

    public function rules(): array
    {
        return [
            'rows' => 'required|array|min:1|max:3000',
            'rows.*.kecamatan' => 'required|string',
            'rows.*.desa' => 'required|string',
            'rows.*.nomor_tps' => 'required|integer|min:1',
            'rows.*.dpt_l' => 'nullable|integer|min:0',
            'rows.*.dpt_p' => 'nullable|integer|min:0',
            'rows.*.latitude' => 'nullable|numeric|between:-8.25,-7.70',
            'rows.*.longitude' => 'nullable|numeric|between:113.60,114.05',
        ];
    }

    public function messages(): array
    {
        return [
            'rows.required' => 'Data impor tidak boleh kosong.',
            'rows.min' => 'Minimal sertakan 1 baris data untuk diimpor.',
            'rows.max' => 'Batas maksimal impor adalah 3.000 baris per berkas.',
            'rows.*.kecamatan.required' => 'Nama kecamatan wajib diisi.',
            'rows.*.desa.required' => 'Nama desa wajib diisi.',
            'rows.*.nomor_tps.required' => 'Nomor TPS wajib diisi.',
            'rows.*.latitude.between' => 'Titik lintang berada di luar batas Bondowoso (-8.25 s.d -7.70).',
            'rows.*.longitude.between' => 'Titik bujur berada di luar batas Bondowoso (113.60 s.d 114.05).',
        ];
    }
}
