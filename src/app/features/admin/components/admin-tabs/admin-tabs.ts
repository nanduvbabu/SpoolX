import { ChangeDetectionStrategy, Component } from '@angular/core';
import { MatTabsModule } from '@angular/material/tabs';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { APP_LINKS, MESSAGES } from '@core/constants';

@Component({
  selector: 'app-admin-tabs',
  imports: [MatTabsModule, RouterLink, RouterLinkActive],
  template: `
    <nav mat-tab-nav-bar class="tab-nav" [tabPanel]="panel" mat-stretch-tabs="false">
      <a
        mat-tab-link
        [routerLink]="links.adminUsers"
        routerLinkActive
        #a="routerLinkActive"
        [active]="a.isActive"
        >{{ text.users }}</a
      >
      <a
        mat-tab-link
        [routerLink]="links.adminSettings"
        routerLinkActive
        #b="routerLinkActive"
        [active]="b.isActive"
        >{{ text.settings }}</a
      >
    </nav>
    <mat-tab-nav-panel #panel />
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminTabs {
  protected readonly links = APP_LINKS;
  protected readonly text = MESSAGES.admin.tabs;
}
