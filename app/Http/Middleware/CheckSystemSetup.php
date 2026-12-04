<?php

namespace App\Http\Middleware;

use App\Models\User;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Symfony\Component\HttpFoundation\Response;

class CheckSystemSetup
{
    /**
     * Handle an incoming request.
     */
    public function handle(Request $request, Closure $next): Response
    {
        // Cache hanya saat sistem sudah memiliki user (true) agar tidak menembak DB di setiap request.
        // Saat unit test berjalan, selalu cek langsung agar skenario RefreshDatabase akurat.
        if (app()->runningUnitTests()) {
            $hasUsers = User::exists();
        } else {
            $hasUsers = Cache::get('system:has_users') === true;
            if (!$hasUsers) {
                $hasUsers = User::exists();
                if ($hasUsers) {
                    Cache::put('system:has_users', true, now()->addMinutes(10));
                }
            }
        }

        // Jika belum ada user dan bukan membuka halaman setup atau demo login, arahkan ke /setup
        if (!$hasUsers && !$request->is('setup*') && !$request->is('demo-login*')) {
            return redirect()->route('setup.index');
        }

        // Jika sudah ada user dan mencoba membuka halaman setup, kunci permanen dan alihkan ke login
        if ($hasUsers && $request->is('setup*')) {
            return redirect()->route('login')->with('info', 'Sistem sudah diinisialisasi.');
        }

        return $next($request);
    }
}
