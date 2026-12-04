<?php

namespace App\Http\Requests\Master;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Auth;

class StoreDesaRequest extends FormRequest
{
    public function authorize(): bool
    {
        return Auth::check() && Auth::user()->isAdminKabupaten();
    }

    public function rules(): array
    {
        return [
            'parent_id' => 'required|exists:master_wilayah,id',
            'id' => 'required|string|max:20|unique:master_wilayah,id',
            'nama' => 'required|string|max:100',
        ];
    }

    public function messages(): array
    {
        return [
            'parent_id.required' => 'Kecamatan induk wajib dipilih.',
            'parent_id.exists' => 'Kecamatan induk tidak ditemukan.',
            'id.required' => 'Kode wilayah desa/kelurahan wajib diisi.',
            'id.unique' => 'Kode wilayah desa/kelurahan sudah terdaftar.',
            'nama.required' => 'Nama desa/kelurahan wajib diisi.',
        ];
    }
}
