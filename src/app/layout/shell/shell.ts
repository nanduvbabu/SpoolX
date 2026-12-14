import { BreakpointObserver } from '@angular/cdk/layout';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatSidenavModule } from '@angular/material/sidenav';
import { RouterOutlet } from '@angular/router';
import { STORAGE_KEYS } from '@core/constants';
import { map } from 'rxjs';
import { Footer } from '../footer/footer';
import { Sidenav } from '../sidenav/sidenav';
import { Toolbar } from '../toolbar/toolbar';

const MOBILE_QUERY = '(max-width: 959.98px)';

@Component({
  selector: 'app-shell',
  imports: [MatSidenavModule, RouterOutlet, Sidenav, Toolbar, Footer],
  templateUrl: './shell.html',
  styleUrl: './shell.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Shell {
  protected readonly isMobile = toSignal(
    inject(BreakpointObserver)
      .observe(MOBILE_QUERY)
      .pipe(map((state) => state.matches)),
    { initialValue: false },
  );
  protected readonly mobileOpen = signal(false);
  protected readonly collapsed = signal(
    localStorage.getItem(STORAGE_KEYS.sidenavCollapsed) === 'true',
  );

  protected toggleNav(): void {
    if (this.isMobile()) {
      this.mobileOpen.update((open) => !open);
    } else {
      this.toggleCollapse();
    }
  }

  protected toggleCollapse(): void {
    this.collapsed.update((value) => !value);
    localStorage.setItem(STORAGE_KEYS.sidenavCollapsed, String(this.collapsed()));
  }

  protected onNavigate(): void {
    if (this.isMobile()) {
      this.mobileOpen.set(false);
    }
  }
}
