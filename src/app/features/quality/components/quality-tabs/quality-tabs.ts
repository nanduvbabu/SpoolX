import { ChangeDetectionStrategy, Component } from '@angular/core';
import { MatTabsModule } from '@angular/material/tabs';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { APP_LINKS, MESSAGES } from '@core/constants';

@Component({
  selector: 'app-quality-tabs',
  imports: [MatTabsModule, RouterLink, RouterLinkActive],
  template: `
    <nav mat-tab-nav-bar class="tab-nav" [tabPanel]="panel" mat-stretch-tabs="false">
      <a
        mat-tab-link
        [routerLink]="links.ndt"
        routerLinkActive
        #a="routerLinkActive"
        [active]="a.isActive"
        >{{ text.ndt }}</a
      >
      <a
        mat-tab-link
        [routerLink]="links.ncrs"
        routerLinkActive
        #b="routerLinkActive"
        [active]="b.isActive"
        >{{ text.ncrs }}</a
      >
    </nav>
    <mat-tab-nav-panel #panel />
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class QualityTabs {
  protected readonly links = APP_LINKS;
  protected readonly text = MESSAGES.quality.tabs;
}
