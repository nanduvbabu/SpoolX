import { ChangeDetectionStrategy, Component, effect, input, signal } from '@angular/core';
import { toDataURL } from 'qrcode';

@Component({
  selector: 'app-qr-code',
  template: `
    @if (dataUrl(); as src) {
      <img [src]="src" [width]="size()" [height]="size()" [alt]="label()" />
    } @else {
      <div class="placeholder" [style.width.px]="size()" [style.height.px]="size()"></div>
    }
  `,
  styles: `
    :host {
      display: inline-block;
      line-height: 0;
    }
    img {
      border-radius: var(--radius-sm);
      background: #fff;
    }
    .placeholder {
      border-radius: var(--radius-sm);
      background: var(--mat-sys-surface-container-high);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class QrCode {
  readonly value = input.required<string>();
  readonly label = input.required<string>();
  readonly size = input(128);
  protected readonly dataUrl = signal<string | null>(null);

  constructor() {
    effect((onCleanup) => {
      let cancelled = false;
      onCleanup(() => (cancelled = true));
      toDataURL(this.value(), { margin: 1, width: this.size() * 2, errorCorrectionLevel: 'M' })
        .then((url) => !cancelled && this.dataUrl.set(url))
        .catch(() => !cancelled && this.dataUrl.set(null));
    });
  }
}
