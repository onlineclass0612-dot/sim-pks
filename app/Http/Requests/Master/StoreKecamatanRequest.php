<?php

namespace App\Http\Requests\Master;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Auth;

class StoreKecamatanRequest extends FormRequest
{
    public function authorize(): bool
    {
        return Auth::check() && Auth::user()->isAdminKabupaten();
    }

    public function rules(): array
    {
        return [
            'id' => 'required|string|max:20|unique:master_wilayah,id',
            'nama' => 'required|string|max:100',
            'dapil_id' => 'required|exists:master_dapil,id',
        ];
    }

    public function messages(): array
    {
        return [
            'id.required' => 'Kode wilayah kecamatan wajib diisi.',
            'id.unique' => 'Kode wilayah kecamatan sudah terdaftar.',
            'nama.required' => 'Nama kecamatan wajib diisi.',
            'dapil_id.required' => 'Dapil induk wajib dipilih.',
            'dapil_id.exists' => 'Dapil yang dipilih tidak valid.',
        ];
    }
}
