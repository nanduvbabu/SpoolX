import { ShipmentStatus } from '../enums/shipment-status.enum';
import { AuditFields, ListQuery } from './common.model';

export interface Shipment extends AuditFields {
  readonly shipmentNo: string;
  readonly projectId: string;
  readonly destination: string;
  readonly vehicleNo: string;
  readonly driverName: string;
  readonly status: ShipmentStatus;
  readonly plannedDate: string;
  readonly dispatchedAt?: string;
  readonly deliveredAt?: string;
  readonly spoolIds: readonly string[];
}

export interface CreateShipmentDto {
  readonly projectId: string;
  readonly destination: string;
  readonly vehicleNo: string;
  readonly driverName: string;
  readonly plannedDate: string;
  readonly spoolIds: readonly string[];
}

export interface ShipmentFilter {
  readonly status: ShipmentStatus;
  readonly projectId: string;
}

export type ShipmentQuery = ListQuery<ShipmentFilter>;

export interface ShipmentRow extends Shipment {
  readonly spoolCount: number;
  readonly totalWeightKg: number;
}
