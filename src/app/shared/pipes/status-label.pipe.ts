import { Pipe, PipeTransform } from '@angular/core';
import { StatusConfig } from '@core/models';

/** `status | statusLabel: SPOOL_STATUS_CONFIG` → display label. */
@Pipe({ name: 'statusLabel' })
export class StatusLabelPipe implements PipeTransform {
  transform(status: string, configMap: Readonly<Record<string, StatusConfig>>): string {
    return configMap[status]?.label ?? status;
  }
}
