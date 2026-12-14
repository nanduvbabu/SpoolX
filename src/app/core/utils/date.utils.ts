import { format, formatDistanceToNowStrict, isValid, parseISO } from 'date-fns';

export const DATE_FORMAT = 'dd MMM yyyy';
export const DATE_TIME_FORMAT = 'dd MMM yyyy, HH:mm';

function parse(iso: string | null | undefined): Date | undefined {
  if (!iso) {
    return undefined;
  }
  const date = parseISO(iso);
  return isValid(date) ? date : undefined;
}

export function formatDate(iso: string | null | undefined, pattern = DATE_FORMAT): string {
  const date = parse(iso);
  return date ? format(date, pattern) : '';
}

export function formatRelative(iso: string | null | undefined): string {
  const date = parse(iso);
  return date ? `${formatDistanceToNowStrict(date)} ago` : '';
}

/** Date part of an ISO string (yyyy-MM-dd), for date inputs. */
export function toDateOnly(date: Date): string {
  return format(date, 'yyyy-MM-dd');
}
