<?php

namespace App\Services;

class PhoneNumberNormalizer
{
    /**
     * Normalisasi nomor telepon/WhatsApp ke format standar Indonesia: 08xxxxxxxxxx
     */
    public static function normalize(?string $phone): string
    {
        if (empty($phone)) {
            return '';
        }

        // Hapus karakter non-digit selain tanda plus
        $cleaned = preg_replace('/[^0-9+]/', '', trim($phone));

        // Ubah +62 menjadi 0
        if (str_starts_with($cleaned, '+62')) {
            $cleaned = '0' . substr($cleaned, 3);
        }
        // Ubah 62 menjadi 0 (jika panjang > 8 digit)
        elseif (str_starts_with($cleaned, '62') && strlen($cleaned) >= 9) {
            $cleaned = '0' . substr($cleaned, 2);
        }
        // Jika langsung angka 8 (misal 81234567890), tambahkan 0 di depan
        elseif (str_starts_with($cleaned, '8')) {
            $cleaned = '0' . $cleaned;
        }

        return $cleaned;
    }

    /**
     * Menghasilkan variasi format nomor untuk pencarian fleksibel
     */
    public static function getVariations(?string $phone): array
    {
        $normalized = self::normalize($phone);
        if (empty($normalized)) {
            return [];
        }

        $withoutZero = substr($normalized, 1); // 8xxxxxxxxxx

        return array_unique([
            $normalized,              // 08xxxxxxxxxx
            '62' . $withoutZero,      // 628xxxxxxxxxx
            '+62' . $withoutZero,     // +628xxxxxxxxxx
            $withoutZero,             // 8xxxxxxxxxx
            $phone,                   // original
        ]);
    }
}
