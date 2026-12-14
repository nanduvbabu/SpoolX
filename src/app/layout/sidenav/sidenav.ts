import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { APP_NAME, APP_VERSION, NAV_SECTIONS } from '@core/constants';
import { PermissionService } from '@core/services/permission.service';

@Component({
  selector: 'app-sidenav',
  imports: [RouterLink, RouterLinkActive, MatIconModule, MatButtonModule, MatTooltipModule],
  templateUrl: './sidenav.html',
  styleUrl: './sidenav.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.collapsed]': 'collapsed()' },
})
export class Sidenav {
  readonly collapsed = input(false);
  readonly showCollapseToggle = input(true);
  readonly navigated = output();
  readonly collapseToggled = output();

  private readonly permissions = inject(PermissionService);

  protected readonly appName = APP_NAME;
  protected readonly version = APP_VERSION;
  protected readonly sections = computed(() =>
    NAV_SECTIONS.map((section) => ({
      ...section,
      items: section.items.filter((item) => this.permissions.can(item.permission)),
    })).filter((section) => section.items.length > 0),
  );
}
