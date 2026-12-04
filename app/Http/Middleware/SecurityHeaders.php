<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class SecurityHeaders
{
    /**
     * Menambahkan HTTP Security Headers untuk melindungi dari Clickjacking,
     * MIME sniffing, dan membatasi izin fitur browser sesuai standar OWASP.
     */
    public function handle(Request $request, Closure $next): Response
    {
        $response = $next($request);

        // 1. Mencegah Clickjacking (Halaman tidak boleh di-embed dalam iframe eksternal)
        $response->headers->set('X-Frame-Options', 'SAMEORIGIN');

        // 2. Mencegah browser menafsirkan file di luar MIME-type aslinya (MIME Sniffing)
        $response->headers->set('X-Content-Type-Options', 'nosniff');

        // 3. Mengontrol informasi referrer yang dikirim saat navigasi
        $response->headers->set('Referrer-Policy', 'strict-origin-when-cross-origin');

        // 4. Pembatasan izin perangkat keras (kamera & GPS hanya diizinkan untuk domain sendiri)
        $response->headers->set('Permissions-Policy', 'camera=(self), geolocation=(self)');

        return $response;
    }
}
