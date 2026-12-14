import { HeatStatus } from '../enums/material.enums';
import { ProjectStatus } from '../enums/project-status.enum';
import { NcrSeverity, NcrStatus, NdtResult } from '../enums/quality.enums';
import { ShipmentStatus } from '../enums/shipment-status.enum';
import { SurfaceStatus } from '../enums/surface.enums';
import { WelderStatus } from '../enums/welding.enums';
import { SpoolStatus } from '../enums/spool-status.enum';
import { WeldJointStatus } from '../enums/weld-joint-status.enum';
import { StatusConfig } from '../models/common.model';

export const SPOOL_STATUS_CONFIG: Readonly<Record<SpoolStatus, StatusConfig>> = {
  [SpoolStatus.NotStarted]: {
    label: 'Not started',
    colorToken: 'neutral',
    icon: 'radio_button_unchecked',
    order: 0,
  },
  [SpoolStatus.MaterialIssued]: {
    label: 'Material issued',
    colorToken: 'info',
    icon: 'inventory_2',
    order: 1,
  },
  [SpoolStatus.FitUp]: { label: 'Fit-up', colorToken: 'info', icon: 'construction', order: 2 },
  [SpoolStatus.Welding]: {
    label: 'Welding',
    colorToken: 'info',
    icon: 'local_fire_department',
    order: 3,
  },
  [SpoolStatus.Visual]: {
    label: 'Visual inspection',
    colorToken: 'info',
    icon: 'visibility',
    order: 4,
  },
  [SpoolStatus.Ndt]: { label: 'NDT', colorToken: 'warning', icon: 'radiology', order: 5 },
  [SpoolStatus.Repair]: { label: 'Repair', colorToken: 'danger', icon: 'build', order: 6 },
  [SpoolStatus.SurfaceTreatment]: {
    label: 'Surface treatment',
    colorToken: 'info',
    icon: 'format_paint',
    order: 7,
  },
  [SpoolStatus.FinalQc]: { label: 'Final QC', colorToken: 'warning', icon: 'fact_check', order: 8 },
  [SpoolStatus.Packed]: { label: 'Packed', colorToken: 'success', icon: 'package_2', order: 9 },
  [SpoolStatus.Dispatched]: {
    label: 'Dispatched',
    colorToken: 'success',
    icon: 'local_shipping',
    order: 10,
  },
  [SpoolStatus.OnHold]: { label: 'On hold', colorToken: 'danger', icon: 'pause_circle', order: 99 },
};

/** The normal production path. Repair and On hold are side states. */
export const SPOOL_STAGE_FLOW: readonly SpoolStatus[] = [
  SpoolStatus.NotStarted,
  SpoolStatus.MaterialIssued,
  SpoolStatus.FitUp,
  SpoolStatus.Welding,
  SpoolStatus.Visual,
  SpoolStatus.Ndt,
  SpoolStatus.SurfaceTreatment,
  SpoolStatus.FinalQc,
  SpoolStatus.Packed,
  SpoolStatus.Dispatched,
];

export const WELD_JOINT_STATUS_CONFIG: Readonly<Record<WeldJointStatus, StatusConfig>> = {
  [WeldJointStatus.Pending]: {
    label: 'Pending',
    colorToken: 'neutral',
    icon: 'schedule',
    order: 0,
  },
  [WeldJointStatus.FitUpDone]: {
    label: 'Fit-up done',
    colorToken: 'info',
    icon: 'construction',
    order: 1,
  },
  [WeldJointStatus.Welded]: {
    label: 'Welded',
    colorToken: 'info',
    icon: 'local_fire_department',
    order: 2,
  },
  [WeldJointStatus.Accepted]: {
    label: 'Accepted',
    colorToken: 'success',
    icon: 'check_circle',
    order: 3,
  },
  [WeldJointStatus.Rejected]: { label: 'Rejected', colorToken: 'danger', icon: 'cancel', order: 4 },
  [WeldJointStatus.Repaired]: { label: 'Repaired', colorToken: 'warning', icon: 'build', order: 5 },
};

export const PROJECT_STATUS_CONFIG: Readonly<Record<ProjectStatus, StatusConfig>> = {
  [ProjectStatus.Planned]: { label: 'Planned', colorToken: 'neutral', icon: 'event', order: 0 },
  [ProjectStatus.Active]: { label: 'Active', colorToken: 'info', icon: 'play_circle', order: 1 },
  [ProjectStatus.OnHold]: {
    label: 'On hold',
    colorToken: 'warning',
    icon: 'pause_circle',
    order: 2,
  },
  [ProjectStatus.Completed]: {
    label: 'Completed',
    colorToken: 'success',
    icon: 'task_alt',
    order: 3,
  },
};

export const HEAT_STATUS_CONFIG: Readonly<Record<HeatStatus, StatusConfig>> = {
  [HeatStatus.PendingInspection]: {
    label: 'Pending inspection',
    colorToken: 'warning',
    icon: 'hourglass_top',
    order: 0,
  },
  [HeatStatus.Accepted]: {
    label: 'Accepted',
    colorToken: 'success',
    icon: 'check_circle',
    order: 1,
  },
  [HeatStatus.Rejected]: { label: 'Rejected', colorToken: 'danger', icon: 'cancel', order: 2 },
  [HeatStatus.Quarantined]: { label: 'Quarantined', colorToken: 'danger', icon: 'block', order: 3 },
};

export const WELDER_STATUS_CONFIG: Readonly<Record<WelderStatus, StatusConfig>> = {
  [WelderStatus.Valid]: { label: 'Qualified', colorToken: 'success', icon: 'verified', order: 0 },
  [WelderStatus.Expiring]: {
    label: 'Expiring soon',
    colorToken: 'warning',
    icon: 'schedule',
    order: 1,
  },
  [WelderStatus.Expired]: { label: 'Expired', colorToken: 'danger', icon: 'gpp_bad', order: 2 },
};

export const NDT_RESULT_CONFIG: Readonly<Record<NdtResult, StatusConfig>> = {
  [NdtResult.Pending]: { label: 'Pending', colorToken: 'warning', icon: 'hourglass_top', order: 0 },
  [NdtResult.Accepted]: {
    label: 'Accepted',
    colorToken: 'success',
    icon: 'check_circle',
    order: 1,
  },
  [NdtResult.Rejected]: { label: 'Rejected', colorToken: 'danger', icon: 'cancel', order: 2 },
};

export const NCR_STATUS_CONFIG: Readonly<Record<NcrStatus, StatusConfig>> = {
  [NcrStatus.Open]: { label: 'Open', colorToken: 'danger', icon: 'report', order: 0 },
  [NcrStatus.Closed]: { label: 'Closed', colorToken: 'success', icon: 'task_alt', order: 1 },
};

export const NCR_SEVERITY_CONFIG: Readonly<Record<NcrSeverity, StatusConfig>> = {
  [NcrSeverity.Minor]: { label: 'Minor', colorToken: 'warning', icon: 'error', order: 0 },
  [NcrSeverity.Major]: { label: 'Major', colorToken: 'danger', icon: 'emergency_home', order: 1 },
};

export const SURFACE_STATUS_CONFIG: Readonly<Record<SurfaceStatus, StatusConfig>> = {
  [SurfaceStatus.Queued]: { label: 'Queued', colorToken: 'neutral', icon: 'schedule', order: 0 },
  [SurfaceStatus.InProgress]: {
    label: 'In progress',
    colorToken: 'info',
    icon: 'format_paint',
    order: 1,
  },
  [SurfaceStatus.Completed]: {
    label: 'Completed',
    colorToken: 'success',
    icon: 'check_circle',
    order: 2,
  },
};

export const SHIPMENT_STATUS_CONFIG: Readonly<Record<ShipmentStatus, StatusConfig>> = {
  [ShipmentStatus.Planned]: { label: 'Planned', colorToken: 'neutral', icon: 'event', order: 0 },
  [ShipmentStatus.Loaded]: { label: 'Loaded', colorToken: 'info', icon: 'inventory', order: 1 },
  [ShipmentStatus.Dispatched]: {
    label: 'Dispatched',
    colorToken: 'warning',
    icon: 'local_shipping',
    order: 2,
  },
  [ShipmentStatus.Delivered]: {
    label: 'Delivered',
    colorToken: 'success',
    icon: 'where_to_vote',
    order: 3,
  },
};

export const ACTIVE_STATUS_CONFIG: Readonly<Record<'true' | 'false', StatusConfig>> = {
  true: { label: 'Active', colorToken: 'success', icon: 'check_circle', order: 0 },
  false: { label: 'Inactive', colorToken: 'neutral', icon: 'block', order: 1 },
};
