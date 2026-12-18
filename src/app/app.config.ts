import {
  ApplicationConfig,
  ErrorHandler,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { MAT_FORM_FIELD_DEFAULT_OPTIONS } from '@angular/material/form-field';
import { MatIconRegistry } from '@angular/material/icon';
import {
  provideRouter,
  TitleStrategy,
  withComponentInputBinding,
  withInMemoryScrolling,
} from '@angular/router';
import { AuthRepository } from '@core/repositories/auth.repository';
import { InsightRepository } from '@core/repositories/insight.repository';
import { MaterialRepository } from '@core/repositories/material.repository';
import { MockAuthRepository } from '@core/repositories/mock/mock-auth.repository';
import { MockInsightRepository } from '@core/repositories/mock/mock-insight.repository';
import { MockMaterialRepository } from '@core/repositories/mock/mock-material.repository';
import { MockPaintItemRepository } from '@core/repositories/mock/mock-paint-item.repository';
import { MockPaintSystemRepository } from '@core/repositories/mock/mock-paint-system.repository';
import { MockProjectRepository } from '@core/repositories/mock/mock-project.repository';
import { MockQualityRepository } from '@core/repositories/mock/mock-quality.repository';
import { MockShipmentRepository } from '@core/repositories/mock/mock-shipment.repository';
import { MockSpoolRepository } from '@core/repositories/mock/mock-spool.repository';
import { MockSurfaceRepository } from '@core/repositories/mock/mock-surface.repository';
import { MockUserRepository } from '@core/repositories/mock/mock-user.repository';
import { MockWeldJointRepository } from '@core/repositories/mock/mock-weld-joint.repository';
import { MockWelderRepository } from '@core/repositories/mock/mock-welder.repository';
import { PaintItemRepository } from '@core/repositories/paint-item.repository';
import { PaintSystemRepository } from '@core/repositories/paint-system.repository';
import { ProjectRepository } from '@core/repositories/project.repository';
import { QualityRepository } from '@core/repositories/quality.repository';
import { ShipmentRepository } from '@core/repositories/shipment.repository';
import { SpoolRepository } from '@core/repositories/spool.repository';
import { SurfaceRepository } from '@core/repositories/surface.repository';
import { UserRepository } from '@core/repositories/user.repository';
import { WeldJointRepository } from '@core/repositories/weld-joint.repository';
import { WelderRepository } from '@core/repositories/welder.repository';
import { AppTitleStrategy } from '@core/services/app-title.strategy';
import { GlobalErrorHandler } from '@core/services/global-error-handler';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(
      routes,
      withComponentInputBinding(),
      withInMemoryScrolling({ scrollPositionRestoration: 'top' }),
    ),
    { provide: ErrorHandler, useClass: GlobalErrorHandler },
    { provide: TitleStrategy, useClass: AppTitleStrategy },
    { provide: MAT_FORM_FIELD_DEFAULT_OPTIONS, useValue: { appearance: 'outline' } },
    provideAppInitializer(() => {
      inject(MatIconRegistry).setDefaultFontSetClass('material-symbols-outlined');
    }),

    // Repository bindings: the only place that knows which backend is used.
    // Phase 2: Supabase*Repository. Phase 3: Http*Repository.
    { provide: AuthRepository, useClass: MockAuthRepository },
    { provide: ProjectRepository, useClass: MockProjectRepository },
    { provide: SpoolRepository, useClass: MockSpoolRepository },
    { provide: WeldJointRepository, useClass: MockWeldJointRepository },
    { provide: WelderRepository, useClass: MockWelderRepository },
    { provide: MaterialRepository, useClass: MockMaterialRepository },
    { provide: QualityRepository, useClass: MockQualityRepository },
    { provide: SurfaceRepository, useClass: MockSurfaceRepository },
    { provide: ShipmentRepository, useClass: MockShipmentRepository },
    { provide: PaintItemRepository, useClass: MockPaintItemRepository },
    { provide: PaintSystemRepository, useClass: MockPaintSystemRepository },
    { provide: InsightRepository, useClass: MockInsightRepository },
    { provide: UserRepository, useClass: MockUserRepository },
  ],
};
