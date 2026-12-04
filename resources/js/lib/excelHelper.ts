import type { Column, Worksheet } from 'exceljs';

interface DownloadExcelOptions {
    sheetName: string;
    columns: Partial<Column>[];
    rows: Record<string, unknown>[];
    fileName: string;
    headerArgb?: string;
    customizeWorksheet?: (worksheet: Worksheet) => void;
}

/**
 * Lazy-load ExcelJS hanya saat fitur Export / Import / Template dijalankan
 * agar bundle halaman utama tetap ringan.
 */
export async function downloadStyledExcel({
    sheetName,
    columns,
    rows,
    fileName,
    headerArgb = 'FFE65100',
    customizeWorksheet,
}: DownloadExcelOptions): Promise<void> {
    const ExcelJSImport = await import('exceljs');
    const ExcelJS = ExcelJSImport.default ?? ExcelJSImport;

    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'SIM PKS Bondowoso';
    workbook.created = new Date();

    const worksheet = workbook.addWorksheet(sheetName);
    worksheet.columns = columns;

    rows.forEach((row) => {
        worksheet.addRow(row);
    });

    const headerRow = worksheet.getRow(1);
    headerRow.eachCell((cell) => {
        cell.fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: headerArgb },
        };
        cell.font = {
            bold: true,
            color: { argb: 'FFFFFFFF' },
            size: 11,
        };
        cell.alignment = { vertical: 'middle', horizontal: 'center' };
    });
    headerRow.height = 28;

    if (customizeWorksheet) {
        customizeWorksheet(worksheet);
    }

    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName.endsWith('.xlsx') ? fileName : `${fileName}.xlsx`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

/**
 * Membaca lembar kerja pertama (.xlsx / .xls) di sisi klien secara dinamis.
 */
export async function loadFirstWorksheet(file: File): Promise<Worksheet | undefined> {
    const ExcelJSImport = await import('exceljs');
    const ExcelJS = ExcelJSImport.default ?? ExcelJSImport;

    const arrayBuffer = await file.arrayBuffer();
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(arrayBuffer);

    return workbook.worksheets[0];
}
