import { ChangeDetectionStrategy, Component } from '@angular/core';
import { MatTabsModule } from '@angular/material/tabs';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { APP_LINKS, MESSAGES } from '@core/constants';

@Component({
  selector: 'app-welders-tabs',
  imports: [MatTabsModule, RouterLink, RouterLinkActive],
  template: `
    <nav mat-tab-nav-bar class="tab-nav" [tabPanel]="panel" mat-stretch-tabs="false">
      <a
        mat-tab-link
        [routerLink]="links.welders"
        routerLinkActive
        #a="routerLinkActive"
        [routerLinkActiveOptions]="{ exact: true }"
        [active]="a.isActive"
        >{{ text.welders }}</a
      >
      <a
        mat-tab-link
        [routerLink]="links.wps"
        routerLinkActive
        #b="routerLinkActive"
        [active]="b.isActive"
        >{{ text.wps }}</a
      >
    </nav>
    <mat-tab-nav-panel #panel />
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WeldersTabs {
  protected readonly links = APP_LINKS;
  protected readonly text = MESSAGES.welders.tabs;
}
