<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class CheckRoleAccess
{
    /**
     * Handle an incoming request.
     */
    public function handle(Request $request, Closure $next, ...$allowedRoles): Response
    {
        $user = $request->user();

        if (!$user) {
            return redirect()->route('login');
        }

        // Pengalihan otomatis untuk Saksi
        if ($user->isSaksi()) {
            if (!$request->is('qc/input*') && !$request->is('ganti-pin*') && !$request->is('profile*') && !$request->is('logout*')) {
                return redirect()->route('qc.input');
            }
        }

        // Pengalihan otomatis untuk Relawan
        if ($user->isRelawan()) {
            if (!$request->is('kunjungan*') && !$request->is('ganti-pin*') && !$request->is('profile*') && !$request->is('logout*')) {
                return redirect()->route('kunjungan.index');
            }
        }

        // Pembatasan rute jika role parameter diberikan
        if (!empty($allowedRoles) && !in_array($user->role, $allowedRoles)) {
            abort(403, 'Akses ditolak. Anda tidak memiliki izin untuk membuka halaman ini.');
        }

        return $next($request);
    }
}
