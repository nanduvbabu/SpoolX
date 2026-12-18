import { ColDef } from 'ag-grid-community';
import { MESSAGES, SURFACE_PREP_LABELS } from '@core/constants';
import { PaintCoat, PaintSystem } from '@core/models';
import { keyColumn, labelColumn, textColumn } from '@shared/components/data-grid/columns';

const text = MESSAGES.paint;

function coatText(coat: PaintCoat | undefined): string {
  return coat ? text.coatRange(coat.product, coat.dftMinMicrons, coat.dftMaxMicrons) : '';
}

function totalDft(system: PaintSystem | undefined): string {
  if (!system) {
    return '';
  }
  const coats = [system.primer, system.intermediate, system.final].filter(
    (c): c is PaintCoat => !!c,
  );
  return text.microns(
    coats.reduce((sum, c) => sum + c.dftMinMicrons, 0),
    coats.reduce((sum, c) => sum + c.dftMaxMicrons, 0),
  );
}

export function buildPaintSystemColumns(): ColDef<PaintSystem>[] {
  return [
    keyColumn<PaintSystem>('code', 'Code', { width: 100 }),
    textColumn<PaintSystem>('name', 'Name', { width: 240 }),
    labelColumn<PaintSystem>('surfacePrep', text.surfacePrep, SURFACE_PREP_LABELS, { width: 120 }),
    textColumn<PaintSystem>('profileMinMicrons', text.profile, {
      width: 120,
      valueGetter: (p) =>
        p.data ? text.microns(p.data.profileMinMicrons, p.data.profileMaxMicrons) : '',
    }),
    textColumn<PaintSystem>('primer', text.primer, {
      width: 220,
      valueGetter: (p) => coatText(p.data?.primer),
    }),
    textColumn<PaintSystem>('intermediate', text.intermediate, {
      width: 220,
      valueGetter: (p) => coatText(p.data?.intermediate),
    }),
    textColumn<PaintSystem>('final', text.final, {
      width: 220,
      valueGetter: (p) => coatText(p.data?.final),
    }),
    textColumn<PaintSystem>('id', text.totalDftLabel, {
      width: 110,
      sortable: false,
      valueGetter: (p) => totalDft(p.data),
    }),
    textColumn<PaintSystem>('colour', text.colour, { width: 140 }),
    textColumn<PaintSystem>('active', 'Status', {
      width: 100,
      valueGetter: (p) => (p.data?.active ? text.active : text.inactive),
    }),
  ];
}
