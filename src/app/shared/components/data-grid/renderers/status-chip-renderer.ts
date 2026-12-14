import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { StatusConfig } from '@core/models';
import { ICellRendererAngularComp } from 'ag-grid-angular';
import { ICellRendererParams } from 'ag-grid-community';
import { StatusChip } from '../../status-chip/status-chip';

export interface StatusChipRendererParams {
  readonly configMap: Readonly<Record<string, StatusConfig>>;
}

@Component({
  selector: 'app-status-chip-renderer',
  imports: [StatusChip],
  template: `
    @if (config(); as c) {
      <app-status-chip [config]="c" [compact]="true" />
    }
  `,
  styles: `
    :host {
      display: flex;
      align-items: center;
      height: 100%;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StatusChipRenderer implements ICellRendererAngularComp {
  protected readonly config = signal<StatusConfig | undefined>(undefined);

  agInit(params: ICellRendererParams & StatusChipRendererParams): void {
    this.apply(params);
  }

  refresh(params: ICellRendererParams & StatusChipRendererParams): boolean {
    this.apply(params);
    return true;
  }

  private apply(params: ICellRendererParams & StatusChipRendererParams): void {
    this.config.set(params.configMap[String(params.value)]);
  }
}
