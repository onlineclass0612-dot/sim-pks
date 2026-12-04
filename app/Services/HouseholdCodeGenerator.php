<?php

namespace App\Services;

use App\Models\SequenceCounter;

class HouseholdCodeGenerator
{
    /**
     * Hasilkan Kode KK Sementara Unik Atomik (Format: KK-35.11.02-00012)
     */
    public static function generateKk(string $desaId): array
    {
        $counterVal = SequenceCounter::getNextVal('kk_counter');
        $code = sprintf('KK-%s-%05d', $desaId, $counterVal);

        return [
            'counter' => $counterVal,
            'code' => $code,
        ];
    }

    /**
     * Hasilkan Kode NIK Sementara Unik Atomik (Format: NIK-35.11.02-00012-01)
     */
    public static function generateNik(string $desaId, int $counterVal, int $memberIndex): string
    {
        return sprintf('NIK-%s-%05d-%02d', $desaId, $counterVal, $memberIndex);
    }
}
