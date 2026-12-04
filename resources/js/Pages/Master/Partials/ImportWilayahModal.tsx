import React, { useState } from 'react';
import { router } from '@inertiajs/react';
import ExportImportModal from '@/Components/ExportImportModal';
import { AlertCircle, Check } from 'lucide-react';
import { Wilayah, ParsedTpsRow } from '@/types/master';
import { downloadStyledExcel, loadFirstWorksheet } from '@/lib/excelHelper';

interface ImportWilayahModalProps {
    isOpen: boolean;
    onClose: () => void;
    kecamatanList: Wilayah[];
    canImport: boolean;
    isExporting: boolean;
    exportSuccessMsg: string | null;
    onExportExcel: () => Promise<void> | void;
    scopeLabel: string;
}

export default function ImportWilayahModal({
    isOpen,
    onClose,
    kecamatanList,
    canImport,
    isExporting,
    exportSuccessMsg,
    onExportExcel,
    scopeLabel,
}: ImportWilayahModalProps) {
    const [parsingFile, setParsingFile] = useState(false);
    const [uploadingImport, setUploadingImport] = useState(false);
    const [fileError, setFileError] = useState<string | null>(null);
    const [parsedRows, setParsedRows] = useState<ParsedTpsRow[]>([]);

    const handleClose = () => {
        onClose();
        setParsedRows([]);
        setFileError(null);
    };

    const downloadTemplate = async () => {
        await downloadStyledExcel({
            sheetName: 'Template Wilayah & TPS',
            columns: [
                { header: 'No', key: 'no', width: 6 },
                { header: 'Nama Kecamatan*', key: 'kecamatan', width: 22 },
                { header: 'Nama Desa / Kelurahan*', key: 'desa', width: 26 },
                { header: 'Kode Desa (Opsional)', key: 'desa_id', width: 20 },
                { header: 'Nomor TPS*', key: 'nomor_tps', width: 14 },
                { header: 'DPT Laki-laki', key: 'dpt_l', width: 16 },
                { header: 'DPT Perempuan', key: 'dpt_p', width: 16 },
                { header: 'Latitude (Opsional)', key: 'latitude', width: 18 },
                { header: 'Longitude (Opsional)', key: 'longitude', width: 18 },
            ],
            rows: [
                { no: 1, kecamatan: 'Bondowoso', desa: 'Dabasah', desa_id: '35.11.01.2001', nomor_tps: 1, dpt_l: 142, dpt_p: 155, latitude: -7.9135, longitude: 113.821 },
                { no: 2, kecamatan: 'Bondowoso', desa: 'Dabasah', desa_id: '35.11.01.2001', nomor_tps: 2, dpt_l: 138, dpt_p: 149, latitude: -7.9142, longitude: 113.8215 },
                { no: 3, kecamatan: 'Bondowoso', desa: 'Kotakulon', desa_id: '', nomor_tps: 1, dpt_l: 150, dpt_p: 160, latitude: '', longitude: '' },
                { no: 4, kecamatan: 'Tenggarang', desa: 'Tenggarang', desa_id: '35.11.02.2001', nomor_tps: 1, dpt_l: 165, dpt_p: 172, latitude: -7.921, longitude: 113.85 },
            ],
            fileName: 'Template_Import_Wilayah_dan_TPS_Bondowoso.xlsx',
        });
    };

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setParsingFile(true);
        setFileError(null);
        setParsedRows([]);

        try {
            const worksheet = await loadFirstWorksheet(file);
            if (!worksheet) {
                setFileError('Berkas Excel kosong atau tidak memiliki lembar kerja.');
                setParsingFile(false);
                return;
            }

            const headerMap: { [key: string]: number } = {};
            const headerRow = worksheet.getRow(1);
            headerRow.eachCell((cell, colNumber) => {
                const val = String(cell.value || '').trim().toLowerCase();
                if (val.includes('kecamatan')) headerMap['kecamatan'] = colNumber;
                else if (val.includes('kode') && val.includes('desa')) headerMap['desa_id'] = colNumber;
                else if (val.includes('desa') || val.includes('kelurahan')) headerMap['desa'] = colNumber;
                else if (val.includes('tps')) headerMap['nomor_tps'] = colNumber;
                else if (val.includes('dpt') && (val.includes('l') || val.includes('laki'))) headerMap['dpt_l'] = colNumber;
                else if (val.includes('dpt') && (val.includes('p') || val.includes('perempuan'))) headerMap['dpt_p'] = colNumber;
                else if (val.includes('lat')) headerMap['latitude'] = colNumber;
                else if (val.includes('long') || val.includes('lng') || val.includes('bujur')) headerMap['longitude'] = colNumber;
            });

            if (!headerMap['kecamatan']) headerMap['kecamatan'] = 2;
            if (!headerMap['desa']) headerMap['desa'] = 3;
            if (!headerMap['desa_id']) headerMap['desa_id'] = 4;
            if (!headerMap['nomor_tps']) headerMap['nomor_tps'] = 5;
            if (!headerMap['dpt_l']) headerMap['dpt_l'] = 6;
            if (!headerMap['dpt_p']) headerMap['dpt_p'] = 7;
            if (!headerMap['latitude']) headerMap['latitude'] = 8;
            if (!headerMap['longitude']) headerMap['longitude'] = 9;

            const results: ParsedTpsRow[] = [];
            const seenTps = new Set<string>();

            const validKecNames = new Map<string, string>();
            kecamatanList.forEach((k) => {
                validKecNames.set(k.nama.toLowerCase().trim(), k.nama);
                const clean = k.nama.toLowerCase().replace(/kecamatan|kec\.?/g, '').trim();
                validKecNames.set(clean, k.nama);
                validKecNames.set(k.id.toLowerCase().trim(), k.nama);
            });

            worksheet.eachRow((row, rowNumber) => {
                if (rowNumber === 1) return;

                const kecRaw = String(row.getCell(headerMap['kecamatan'])?.value || '').trim();
                const desaRaw = String(row.getCell(headerMap['desa'])?.value || '').trim();
                const desaIdRaw = String(row.getCell(headerMap['desa_id'])?.value || '').trim();
                const tpsRaw = String(row.getCell(headerMap['nomor_tps'])?.value || '').trim();
                const dptLRaw = String(row.getCell(headerMap['dpt_l'])?.value || '').trim();
                const dptPRaw = String(row.getCell(headerMap['dpt_p'])?.value || '').trim();
                const latRaw = String(row.getCell(headerMap['latitude'])?.value || '').trim();
                const lngRaw = String(row.getCell(headerMap['longitude'])?.value || '').trim();

                if (!kecRaw && !desaRaw && !tpsRaw) return;

                let status: 'valid' | 'invalid' = 'valid';
                let errorMsg = '';

                const cleanKec = kecRaw.toLowerCase().replace(/kecamatan|kec\.?/g, '').trim();
                const matchedKec = validKecNames.get(cleanKec) || validKecNames.get(kecRaw.toLowerCase().trim());
                if (!matchedKec) {
                    status = 'invalid';
                    errorMsg = `Kecamatan '${kecRaw}' tidak dikenali.`;
                }

                if (status === 'valid' && !desaRaw) {
                    status = 'invalid';
                    errorMsg = 'Nama desa wajib diisi.';
                }

                const tpsNum = parseInt(tpsRaw.replace(/[^0-9]/g, ''), 10);
                if (status === 'valid' && (isNaN(tpsNum) || tpsNum <= 0)) {
                    status = 'invalid';
                    errorMsg = 'Nomor TPS tidak valid.';
                }

                if (status === 'valid') {
                    const uniqueKey = `${cleanKec}_${desaRaw.toLowerCase().trim()}_${tpsNum}`;
                    if (seenTps.has(uniqueKey)) {
                        status = 'invalid';
                        errorMsg = `TPS ${tpsNum} Desa ${desaRaw} duplikat di berkas ini.`;
                    } else {
                        seenTps.add(uniqueKey);
                    }
                }

                const latNum = latRaw ? parseFloat(latRaw) : undefined;
                const lngNum = lngRaw ? parseFloat(lngRaw) : undefined;
                if (status === 'valid' && latNum !== undefined && (isNaN(latNum) || latNum < -8.25 || latNum > -7.70)) {
                    status = 'invalid';
                    errorMsg = 'Latitude di luar batas Bondowoso (-8.25 s/d -7.70).';
                }
                if (status === 'valid' && lngNum !== undefined && (isNaN(lngNum) || lngNum < 113.60 || lngNum > 114.05)) {
                    status = 'invalid';
                    errorMsg = 'Longitude di luar batas Bondowoso (113.60 s/d 114.05).';
                }

                results.push({
                    kecamatan: matchedKec || kecRaw,
                    desa: desaRaw,
                    desa_id: desaIdRaw || undefined,
                    nomor_tps: isNaN(tpsNum) ? 0 : tpsNum,
                    dpt_l: parseInt(dptLRaw.replace(/[^0-9]/g, ''), 10) || 0,
                    dpt_p: parseInt(dptPRaw.replace(/[^0-9]/g, ''), 10) || 0,
                    latitude: latNum,
                    longitude: lngNum,
                    status,
                    errorMsg,
                });
            });

            if (results.length === 0) {
                setFileError('Tidak ditemukan baris data pada berkas yang diunggah.');
            }

            setParsedRows(results);
        } catch (err: any) {
            setFileError('Gagal membaca berkas Excel: ' + (err?.message || 'Format tidak didukung.'));
        } finally {
            setParsingFile(false);
        }
    };

    const submitImport = () => {
        const validRows = parsedRows.filter((r) => r.status === 'valid');
        if (validRows.length === 0) {
            setFileError('Tidak ada baris data valid yang dapat diimpor.');
            return;
        }

        setUploadingImport(true);
        router.post(
            route('master.wilayah.import'),
            {
                rows: validRows.map((r) => ({
                    kecamatan: r.kecamatan,
                    desa: r.desa,
                    desa_id: r.desa_id,
                    nomor_tps: r.nomor_tps,
                    dpt_l: r.dpt_l,
                    dpt_p: r.dpt_p,
                    latitude: r.latitude,
                    longitude: r.longitude,
                })),
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    handleClose();
                },
                onError: () => {
                    setUploadingImport(false);
                },
                onFinish: () => {
                    setUploadingImport(false);
                },
            }
        );
    };

    const validCount = parsedRows.filter((r) => r.status === 'valid').length;
    const invalidCount = parsedRows.filter((r) => r.status === 'invalid').length;

    return (
        <ExportImportModal
            isOpen={isOpen}
            onClose={handleClose}
            maxWidth="4xl"
            title="Export & Import Data Wilayah & TPS"
            subtitle="Kelola rekapitulasi teritori Dapil, Kecamatan, Desa, dan TPS dalam format spreadsheet resmi (.xlsx)."
            exportTab={{
                title: 'Unduh Rekapitulasi Wilayah & TPS',
                description:
                    'Mengekspor seluruh data teritori meliputi Dapil, kode & nama Kecamatan, Desa/Kelurahan, Nomor TPS, rincian DPT (L/P), koordinat GPS, serta saksi yang bertugas.',
                infoBadges: [
                    `Cakupan: ${scopeLabel}`,
                    'Format: Excel (.xlsx)',
                ],
                buttonLabel: 'Unduh Rekap Wilayah & TPS (.xlsx)',
                isExporting,
                onExport: onExportExcel,
                successMessage: exportSuccessMsg,
            }}
            importTab={
                canImport
                    ? {
                          templateDescription:
                              'Gunakan format kolom resmi agar sistem mengenali kecamatan, desa, dan nomor TPS secara otomatis.',
                          templateButtonLabel: 'Unduh Template Wilayah (.xlsx)',
                          onDownloadTemplate: downloadTemplate,
                          uploadDescription:
                              'Pilih berkas Excel (.xlsx) hasil pengisian data Desa, Nomor TPS, dan rincian DPT.',
                          onFileChange: handleFileUpload,
                          parsingFile,
                          fileError,
                          totalCount: parsedRows.length,
                          validCount,
                          invalidCount,
                          extraSummaryBadge: (
                              <span className="px-2.5 py-1 rounded-lg bg-blue-100 dark:bg-blue-950/60 font-bold text-blue-700 dark:text-blue-400 sm:ml-auto">
                                  {new Set(parsedRows.map((r) => `${r.kecamatan}_${r.desa}`)).size} Desa Terdeteksi
                              </span>
                          ),
                          previewTable: (
                              <div className="overflow-x-auto border border-neutral-200 dark:border-neutral-800 rounded-2xl max-h-56 overflow-y-auto">
                                  <table className="w-full text-left text-xs">
                                      <thead className="bg-neutral-50 dark:bg-neutral-950/80 text-neutral-500 sticky top-0 border-b border-neutral-200 dark:border-neutral-800 font-semibold">
                                          <tr>
                                              <th className="py-2 px-3">Status</th>
                                              <th className="py-2 px-3">Kecamatan</th>
                                              <th className="py-2 px-3">Desa / Kelurahan</th>
                                              <th className="py-2 px-3">TPS</th>
                                              <th className="py-2 px-3">DPT L/P</th>
                                              <th className="py-2 px-3">Koordinat</th>
                                              <th className="py-2 px-3">Keterangan</th>
                                          </tr>
                                      </thead>
                                      <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800 font-medium">
                                          {parsedRows.map((row, idx) => (
                                              <tr
                                                  key={idx}
                                                  className={
                                                      row.status === 'invalid'
                                                          ? 'bg-rose-50/40 dark:bg-rose-950/20'
                                                          : 'hover:bg-neutral-50/50 dark:hover:bg-neutral-800/20'
                                                  }
                                              >
                                                  <td className="py-2 px-3">
                                                      {row.status === 'valid' ? (
                                                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                                                              <Check className="w-3.5 h-3.5" />
                                                              <span>OK</span>
                                                          </span>
                                                      ) : (
                                                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-600 dark:text-rose-400">
                                                              <AlertCircle className="w-3.5 h-3.5" />
                                                              <span>Gagal</span>
                                                          </span>
                                                      )}
                                                  </td>
                                                  <td className="py-2 px-3 font-semibold text-neutral-800 dark:text-neutral-200">
                                                      {row.kecamatan}
                                                  </td>
                                                  <td className="py-2 px-3 font-semibold text-neutral-800 dark:text-neutral-200">
                                                      {row.desa}
                                                  </td>
                                                  <td className="py-2 px-3 font-mono font-bold text-orange-600">
                                                      TPS {row.nomor_tps}
                                                  </td>
                                                  <td className="py-2 px-3 text-neutral-500 font-mono text-[11px]">
                                                      {row.dpt_l} / {row.dpt_p}
                                                  </td>
                                                  <td className="py-2 px-3 text-[10px] font-mono text-neutral-500">
                                                      {row.latitude && row.longitude ? `${row.latitude}, ${row.longitude}` : '-'}
                                                  </td>
                                                  <td className="py-2 px-3 text-[11px]">
                                                      {row.status === 'invalid' ? (
                                                          <span className="text-rose-600 dark:text-rose-400 font-semibold">{row.errorMsg}</span>
                                                      ) : (
                                                          <span className="text-neutral-400">Siap diimpor</span>
                                                      )}
                                                  </td>
                                              </tr>
                                          ))}
                                      </tbody>
                                  </table>
                              </div>
                          ),
                          uploadingImport,
                          submitLabel: `Terapkan Import (${validCount} TPS)`,
                          onSubmitImport: submitImport,
                          footerNote:
                              '*Desa yang belum ada di database akan dibuat otomatis di bawah naungan kecamatannya.',
                      }
                    : undefined
            }
        />
    );
}
