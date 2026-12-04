<?php

namespace App\Services;

class SainteLagueService
{
    /**
     * Hitung Alokasi Kursi dengan Algoritma Murni Sainte-Laguë (Pembagi Ganjil: 1, 3, 5, 7, ...)
     *
     * @param array $partaiVotes Format: [$partaiId => ['partai' => $partaiModel, 'suara' => $intVotes]]
     * @param int $alokasiKursi Total kursi yang diperebutkan di dapil tersebut
     * @return array
     */
    public function calculate(array $partaiVotes, int $alokasiKursi): array
    {
        $kursiMenang = [];
        $partaiState = [];

        foreach ($partaiVotes as $partaiId => $data) {
            $partaiState[$partaiId] = [
                'partai' => $data['partai'],
                'suara_asli' => (int) $data['suara'],
                'kursi_diperoleh' => 0,
                'pembagi_berikutnya' => 1,
            ];
        }

        // Cari perolehan kursi step by step
        for ($k = 1; $k <= $alokasiKursi; $k++) {
            $highestQuotient = -1;
            $winningPartaiId = null;
            $usedDivisor = 1;

            foreach ($partaiState as $pId => $st) {
                if ($st['suara_asli'] <= 0) {
                    continue;
                }

                $divisor = (2 * $st['kursi_diperoleh']) + 1; // 1, 3, 5, 7, dst
                $quotient = $st['suara_asli'] / $divisor;

                if ($quotient > $highestQuotient) {
                    $highestQuotient = $quotient;
                    $winningPartaiId = $pId;
                    $usedDivisor = $divisor;
                } elseif ($quotient == $highestQuotient && $winningPartaiId !== null) {
                    // Tie-break 1: Prioritas suara total asli terbanyak
                    if ($st['suara_asli'] > $partaiState[$winningPartaiId]['suara_asli']) {
                        $highestQuotient = $quotient;
                        $winningPartaiId = $pId;
                        $usedDivisor = $divisor;
                    }
                }
            }

            if ($winningPartaiId !== null) {
                $partaiState[$winningPartaiId]['kursi_diperoleh']++;
                $partaiState[$winningPartaiId]['pembagi_berikutnya'] = (2 * $partaiState[$winningPartaiId]['kursi_diperoleh']) + 1;

                $kursiMenang[] = [
                    'nomor_kursi' => $k,
                    'partai_id' => $winningPartaiId,
                    'partai' => $partaiState[$winningPartaiId]['partai'],
                    'nilai_pembagi' => $usedDivisor,
                    'nilai_akhir' => round($highestQuotient, 2),
                ];
            }
        }

        // Analisis Kursi Terakhir & Margin Rapuh (Fragile Seat Analysis)
        $analisisKursiTerakhir = null;
        if (count($kursiMenang) === $alokasiKursi) {
            $kursiTerakhir = end($kursiMenang);
            $pemenangTerakhirId = $kursiTerakhir['partai_id'];
            $nilaiKursiTerakhir = $kursiTerakhir['nilai_akhir'];

            $runnerUpQuotient = -1;
            $runnerUpPartai = null;
            $runnerUpDivisor = 1;

            foreach ($partaiState as $pId => $st) {
                if ($pId === $pemenangTerakhirId || $st['suara_asli'] <= 0) {
                    continue;
                }

                $div = (2 * $st['kursi_diperoleh']) + 1;
                $q = $st['suara_asli'] / $div;

                if ($q > $runnerUpQuotient) {
                    $runnerUpQuotient = $q;
                    $runnerUpPartai = $st['partai'];
                    $runnerUpDivisor = $div;
                }
            }

            $suaraDibutuhkan = 0;
            if ($runnerUpPartai) {
                $suaraTarget = ceil($nilaiKursiTerakhir * $runnerUpDivisor);
                $suaraDibutuhkan = max(1, (int) ($suaraTarget - $partaiState[$runnerUpPartai->id]['suara_asli'] + 1));
            }

            $analisisKursiTerakhir = [
                'pemenang_kursi_terakhir' => $kursiTerakhir['partai'],
                'nilai_pembagi_pemenang' => $kursiTerakhir['nilai_pembagi'],
                'nilai_pemenang' => $nilaiKursiTerakhir,
                'runner_up_partai' => $runnerUpPartai,
                'nilai_runner_up' => round($runnerUpQuotient, 2),
                'margin_suara_butuh' => $suaraDibutuhkan,
            ];
        }

        // Rekapitulasi Perolehan Kursi Seluruh Partai
        $rekapPartai = [];
        foreach ($partaiState as $pId => $st) {
            $rekapPartai[] = [
                'partai_id' => $pId,
                'nomor_urut' => $st['partai']->nomor_urut,
                'nama_partai' => $st['partai']->nama_partai,
                'singkatan' => $st['partai']->singkatan,
                'warna_hex' => $st['partai']->warna_hex,
                'is_pks' => (bool) $st['partai']->is_pks,
                'suara' => $st['suara_asli'],
                'kursi' => $st['kursi_diperoleh'],
            ];
        }

        usort($rekapPartai, function ($a, $b) {
            if ($b['kursi'] !== $a['kursi']) {
                return $b['kursi'] <=> $a['kursi'];
            }
            return $b['suara'] <=> $a['suara'];
        });

        return [
            'alokasi_kursi' => $alokasiKursi,
            'kursi_menang' => $kursiMenang,
            'rekap_partai' => $rekapPartai,
            'analisis_kursi_terakhir' => $analisisKursiTerakhir,
        ];
    }
}
