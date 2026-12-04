<?php

namespace App\Http\Controllers;

use App\Models\MasterPartai;
use Illuminate\Http\Request;
use Inertia\Inertia;

class MasterPartaiController extends Controller
{
    public function index()
    {
        $partaiList = MasterPartai::orderBy('nomor_urut')->get();

        return Inertia::render('Master/Partai', [
            'partaiList' => $partaiList,
        ]);
    }

    public function store(Request $request)
    {
        $request->validate([
            'nomor_urut' => 'required|integer|min:1',
            'singkatan' => 'required|string|max:30',
            'nama_partai' => 'required|string|max:100',
            'warna_hex' => ['required', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'is_pks' => 'boolean',
        ]);

        MasterPartai::updateOrCreate(
            ['nomor_urut' => $request->nomor_urut],
            [
                'singkatan' => $request->singkatan,
                'nama_partai' => $request->nama_partai,
                'warna_hex' => $request->warna_hex,
                'is_pks' => $request->boolean('is_pks'),
            ]
        );

        return back()->with('success', 'Data partai berhasil disimpan.');
    }
}
