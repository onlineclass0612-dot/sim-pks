<?php

namespace App\Services;

class PasswordGenerator
{
    /**
     * Menghasilkan kata sandi alfanumerik yang kuat namun ramah input di HP (Mobile-Friendly).
     * Format: Prefiks "Pks" + 5 karakter acak bebas karakter ambigu (0, O, 1, l, I).
     * Contoh output: Pks8m2k4, Pks9w3t7, Pks7b4v2
     */
    public static function generate(int $length = 8): string
    {
        // Karakter alfanumerik yang jelas di layar HP dan mudah diketik (tanpa 0, O, 1, l, I)
        $chars = '23456789abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ';
        $prefix = 'Pks';

        $randomPart = '';
        $maxIndex = strlen($chars) - 1;
        $randomLength = max(3, $length - strlen($prefix));

        for ($i = 0; $i < $randomLength; $i++) {
            $randomPart .= $chars[random_int(0, $maxIndex)];
        }

        return $prefix . $randomPart;
    }
}
