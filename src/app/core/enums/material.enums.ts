export enum HeatStatus {
  PendingInspection = 'PENDING_INSPECTION',
  Accepted = 'ACCEPTED',
  Rejected = 'REJECTED',
  Quarantined = 'QUARANTINED',
}

export enum MaterialForm {
  Pipe = 'PIPE',
  Elbow = 'ELBOW',
  Tee = 'TEE',
  Reducer = 'REDUCER',
  Flange = 'FLANGE',
}

export enum MaterialUnit {
  Metre = 'M',
  Piece = 'PCS',
}
