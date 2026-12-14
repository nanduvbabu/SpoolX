import { Pipe, PipeTransform } from '@angular/core';
import { DATE_FORMAT, DATE_TIME_FORMAT, formatDate, formatRelative } from '@core/utils/date.utils';

export type AppDateStyle = 'date' | 'dateTime' | 'relative';

@Pipe({ name: 'appDate' })
export class AppDatePipe implements PipeTransform {
  transform(value: string | null | undefined, style: AppDateStyle = 'date'): string {
    switch (style) {
      case 'relative':
        return formatRelative(value);
      case 'dateTime':
        return formatDate(value, DATE_TIME_FORMAT);
      default:
        return formatDate(value, DATE_FORMAT);
    }
  }
}
