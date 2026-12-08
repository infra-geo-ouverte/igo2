import { provideHttpClient } from '@angular/common/http';
import {
  ApplicationConfig,
  DOCUMENT,
  EnvironmentProviders,
  inject,
  provideAppInitializer,
  provideZonelessChangeDetection
} from '@angular/core';
import { importProvidersFrom } from '@angular/core';
import { MAT_FORM_FIELD_DEFAULT_OPTIONS } from '@angular/material/form-field';
import {
  MAT_TOOLTIP_DEFAULT_OPTIONS,
  MatTooltipDefaultOptions
} from '@angular/material/tooltip';
import { BrowserModule } from '@angular/platform-browser';
import { provideAnimations } from '@angular/platform-browser/animations';
import { provideRouter } from '@angular/router';
import { ServiceWorkerModule } from '@angular/service-worker';

import { provideAuthentification, withUserIgo } from '@igo2/auth';
import { withMicrosoftSupport } from '@igo2/auth/microsoft';
import { provideIcon } from '@igo2/common/icon';
import { IgoCoreModule } from '@igo2/core';
import { provideAnalytics, withMatomo } from '@igo2/core/analytics';
import { ConfigService, provideConfig } from '@igo2/core/config';
import { provideTranslation, withAsyncConfig } from '@igo2/core/language';
import { RouteService } from '@igo2/core/route';
import {
  provideProjection,
  provideStyle,
  withGeostyler,
  withMapbox
} from '@igo2/geo';
import { provideOffline, withIndexedDb } from '@igo2/geo/offline';
import { loadTheme } from '@igo2/utils';

import { first } from 'rxjs';

import { environment } from '../environments';
import { PortalModule } from './pages';

const DEFAULT_THEME = 'blue-theme';

const TOOLTIP_OPTIONS: MatTooltipDefaultOptions = {
  showDelay: 500,
  hideDelay: 0,
  touchendHideDelay: 0,
  disableTooltipInteractivity: true
};

export const appConfig: ApplicationConfig = {
  providers: [
    provideZonelessChangeDetection(),
    importProvidersFrom(
      BrowserModule,
      IgoCoreModule,
      PortalModule,
      ServiceWorkerModule.register('ngsw-worker.js', {
        enabled: environment.igo.app.pwa.enabled,
        registrationStrategy: 'registerWithDelay:5000'
      })
    ),
    provideHttpClient(),
    provideAnimations(),
    provideRouter([]),
    provideConfig({
      default: environment.igo,
      path: './config/config.json'
    }),
    provideAnalytics(withMatomo()),
    provideTranslation(withAsyncConfig()),
    provideAuthentification(
      {},
      withMicrosoftSupport('add'),
      withMicrosoftSupport('b2c'),
      withUserIgo()
    ),
    ...(environment.igo.app.offline ? [provideOffline(withIndexedDb())] : []),
    provideIcon(),
    provideTheme(),
    provideProjection(),
    provideStyle(withGeostyler(), withMapbox()),
    RouteService,
    { provide: MAT_TOOLTIP_DEFAULT_OPTIONS, useValue: TOOLTIP_OPTIONS },
    {
      provide: MAT_FORM_FIELD_DEFAULT_OPTIONS,
      useValue: { appearance: 'fill' }
    }
  ]
};

function provideTheme(): EnvironmentProviders {
  return provideAppInitializer(() => {
    const initializerFn = () => {
      const configService = inject(ConfigService);
      const document = inject(DOCUMENT);
      configService.isLoaded$
        .pipe(first((isLoaded) => isLoaded))
        .subscribe(() => {
          const theme = configService.getConfig('theme', DEFAULT_THEME);
          if (theme === DEFAULT_THEME) {
            return;
          }
          loadTheme(document, theme);
          document.body.classList.remove(DEFAULT_THEME);
          document.body.classList.add(theme);
        });
      return;
    };
    return initializerFn();
  });
}
