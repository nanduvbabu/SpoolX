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

/**
 * The moment to store for work done on a picked day: now when the day is today, otherwise
 * noon of that day, so the calendar day stays the same in every time zone of the region.
 */
export function workDate(day: Date, now: Date): string {
  if (toDateOnly(day) === toDateOnly(now)) {
    return now.toISOString();
  }
  return new Date(day.getFullYear(), day.getMonth(), day.getDate(), 12).toISOString();
}

/** Local calendar day (yyyy-MM-dd) of an ISO string. */
export function localDay(iso: string): string {
  return toDateOnly(new Date(iso));
}
