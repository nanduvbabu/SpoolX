import { DOCUMENT } from '@angular/common';
import { effect, inject, Injectable, signal } from '@angular/core';
import { STORAGE_KEYS } from '../constants/app.constants';

const DARK_CLASS = 'dark-theme';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly document = inject(DOCUMENT);
  private readonly dark = signal(this.initialPreference());

  readonly isDark = this.dark.asReadonly();

  constructor() {
    effect(() => {
      const isDark = this.dark();
      this.document.documentElement.classList.toggle(DARK_CLASS, isDark);
      localStorage.setItem(STORAGE_KEYS.theme, isDark ? 'dark' : 'light');
    });
  }

  toggle(): void {
    this.dark.update((value) => !value);
  }

  private initialPreference(): boolean {
    const stored = localStorage.getItem(STORAGE_KEYS.theme);
    if (stored) {
      return stored === 'dark';
    }
    return this.document.defaultView?.matchMedia('(prefers-color-scheme: dark)').matches ?? false;
  }
}
