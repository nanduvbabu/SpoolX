import { IMPORT_LIMITS } from '../../constants/import.constants';
import { MESSAGES } from '../../constants/messages.constants';
import { AppError } from '../../models/common.model';
import { ImportSheet } from '../../models/import.model';
import { parseCsv } from './csv';

const E = MESSAGES.import.errors;
const BYTES_PER_MB = 1024 * 1024;

function invalid(message: string): AppError {
  return { code: 'VALIDATION', message };
}

/**
 * Reads every sheet of an .xlsx file, or a .csv file as one sheet. The Excel reader is
 * loaded on first use, so it stays out of the main bundle. Throws an AppError.
 */
export async function readWorkbook(file: File): Promise<readonly ImportSheet[]> {
  const name = file.name.toLowerCase();
  if (file.size > IMPORT_LIMITS.maxFileSizeMb * BYTES_PER_MB) {
    throw invalid(E.tooLarge(IMPORT_LIMITS.maxFileSizeMb));
  }
  if (name.endsWith('.csv')) {
    return [{ name: file.name, rows: parseCsv(await file.text()) }];
  }
  if (!name.endsWith('.xlsx')) {
    throw invalid(E.unsupported);
  }
  try {
    const { default: readXlsxFile } = await import('read-excel-file/browser');
    const sheets = await readXlsxFile(file);
    return sheets.map((sheet) => ({ name: sheet.sheet, rows: sheet.data }));
  } catch {
    throw invalid(E.unreadable);
  }
}
