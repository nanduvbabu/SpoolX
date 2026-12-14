import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { ICellRendererAngularComp } from 'ag-grid-angular';
import { ICellRendererParams } from 'ag-grid-community';

/** Shows a 0 to 100 value as a progress bar with a percentage. */
@Component({
  selector: 'app-progress-renderer',
  imports: [MatProgressBarModule],
  template: `
    <mat-progress-bar mode="determinate" [value]="value()" [attr.aria-label]="value() + '%'" />
    <span class="value">{{ value() }}%</span>
  `,
  styles: `
    :host {
      display: flex;
      align-items: center;
      gap: var(--space-2);
      width: 100%;
      height: 100%;
    }
    mat-progress-bar {
      flex: 1 1 auto;
      border-radius: var(--radius-pill);
    }
    .value {
      min-width: 3ch;
      font: var(--mat-sys-label-medium);
      color: var(--mat-sys-on-surface-variant);
      text-align: end;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProgressRenderer implements ICellRendererAngularComp {
  protected readonly value = signal(0);

  agInit(params: ICellRendererParams): void {
    this.value.set(Number(params.value) || 0);
  }

  refresh(params: ICellRendererParams): boolean {
    this.value.set(Number(params.value) || 0);
    return true;
  }
}
