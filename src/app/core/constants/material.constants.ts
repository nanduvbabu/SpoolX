import { MaterialForm, MaterialUnit } from '../enums/material.enums';
import { NdtMethod } from '../enums/quality.enums';
import { SurfaceSystem } from '../enums/surface.enums';
import { WeldProcess } from '../enums/welding.enums';
import { MaterialGrade } from '../enums/material-grade.enum';
import { WeldType } from '../enums/weld-joint-status.enum';

export const MATERIAL_GRADE_LABELS: Readonly<Record<MaterialGrade, string>> = {
  [MaterialGrade.A106GrB]: 'A106 Gr.B',
  [MaterialGrade.A333Gr6]: 'A333 Gr.6',
  [MaterialGrade.A312Tp304L]: 'A312 TP304L',
  [MaterialGrade.A312Tp316L]: 'A312 TP316L',
  [MaterialGrade.A335P11]: 'A335 P11',
  [MaterialGrade.A790Duplex]: 'A790 S31803 (Duplex)',
};

export const WELD_TYPE_LABELS: Readonly<Record<WeldType, string>> = {
  [WeldType.Butt]: 'Butt weld',
  [WeldType.Socket]: 'Socket weld',
  [WeldType.Fillet]: 'Fillet weld',
};

export const PIPE_SCHEDULES = [
  'SCH 10S',
  'SCH 40',
  'SCH 40S',
  'SCH 80',
  'SCH 80S',
  'SCH 160',
  'XS',
] as const;

export const NDT_PERCENT_OPTIONS = [0, 5, 10, 20, 100] as const;

/** Fabrication shop in Mussafah (ICAD), Abu Dhabi. */
export const FABRICATION_BAYS = [
  'Mussafah Bay A',
  'Mussafah Bay B',
  'Mussafah Bay C',
  'Mussafah Bay D',
  'Mussafah Yard',
] as const;

export const MATERIAL_FORM_LABELS: Readonly<Record<MaterialForm, string>> = {
  [MaterialForm.Pipe]: 'Pipe',
  [MaterialForm.Elbow]: 'Elbow 90°',
  [MaterialForm.Tee]: 'Equal tee',
  [MaterialForm.Reducer]: 'Reducer',
  [MaterialForm.Flange]: 'Weld neck flange',
};

export const MATERIAL_UNIT_LABELS: Readonly<Record<MaterialUnit, string>> = {
  [MaterialUnit.Metre]: 'm',
  [MaterialUnit.Piece]: 'pcs',
};

export const WELD_PROCESS_LABELS: Readonly<Record<WeldProcess, string>> = {
  [WeldProcess.Smaw]: 'SMAW',
  [WeldProcess.Gtaw]: 'GTAW',
  [WeldProcess.GtawSmaw]: 'GTAW + SMAW',
  [WeldProcess.Fcaw]: 'FCAW',
};

export const NDT_METHOD_LABELS: Readonly<Record<NdtMethod, string>> = {
  [NdtMethod.Rt]: 'Radiography (RT)',
  [NdtMethod.Ut]: 'Ultrasonic (UT)',
  [NdtMethod.Mt]: 'Magnetic particle (MT)',
  [NdtMethod.Pt]: 'Penetrant (PT)',
};

export const SURFACE_SYSTEM_LABELS: Readonly<Record<SurfaceSystem, string>> = {
  [SurfaceSystem.BlastEpoxy]: 'Blast Sa 2½ + epoxy',
  [SurfaceSystem.BlastZincEpoxy]: 'Blast + zinc primer + epoxy + PU',
  [SurfaceSystem.Galvanizing]: 'Hot-dip galvanizing',
  [SurfaceSystem.PicklingPassivation]: 'Pickling and passivation',
};

export const MATERIAL_LOCATIONS = [
  'Store rack A',
  'Store rack B',
  'Pipe yard 1',
  'Pipe yard 2',
  'Quarantine area',
] as const;

export const SUPPLIERS = [
  'Gulf Pipe Supplies LLC',
  'Mussafah Steel Trading',
  'Al Ain Piping Components',
  'Emirates Alloy Stockists',
] as const;

export const UAE_DESTINATIONS = [
  'Habshan site laydown',
  'Ruwais Industrial Complex gate 3',
  'Mina Zayed jetty (for Das Island)',
  'Bu Hasa field camp',
  'Jebel Dhanna Terminal',
  'Shah gas plant laydown',
] as const;
