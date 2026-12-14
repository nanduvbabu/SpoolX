import { themeQuartz } from 'ag-grid-community';
import { GRID_HEADER_HEIGHT, GRID_ROW_HEIGHT } from '@core/constants';

/** AG Grid theme built from Material system variables, so it follows light and dark mode. */
export const APP_GRID_THEME = themeQuartz.withParams({
  // Inherit the page's color-scheme so light-dark() tokens resolve correctly in dark mode.
  browserColorScheme: 'inherit',
  fontFamily: 'inherit',
  fontSize: 14,
  backgroundColor: 'var(--mat-sys-surface)',
  foregroundColor: 'var(--mat-sys-on-surface)',
  headerBackgroundColor: 'var(--mat-sys-surface-container-low)',
  headerTextColor: 'var(--mat-sys-on-surface-variant)',
  headerFontWeight: 600,
  borderColor: 'var(--mat-sys-outline-variant)',
  rowBorder: { color: 'var(--mat-sys-outline-variant)' },
  accentColor: 'var(--mat-sys-primary)',
  rowHoverColor: 'var(--mat-sys-surface-container)',
  selectedRowBackgroundColor: 'var(--mat-sys-secondary-container)',
  oddRowBackgroundColor: 'var(--mat-sys-surface)',
  wrapperBorderRadius: 'var(--radius-md)',
  rowHeight: GRID_ROW_HEIGHT,
  headerHeight: GRID_HEADER_HEIGHT,
  spacing: 6,
  cellHorizontalPadding: 14,
});
