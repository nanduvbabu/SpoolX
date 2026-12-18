/** What a fabricator sends to the paint shop. */
export enum PaintItemType {
  Spool = 'SPOOL',
  Structure = 'STRUCTURE',
  Box = 'BOX',
  Support = 'SUPPORT',
  Plate = 'PLATE',
  Other = 'OTHER',
}

/** Work done to an item, in shop order. Intermediate is skipped when the system has none. */
export enum PaintStep {
  Blasting = 'BLASTING',
  Primer = 'PRIMER',
  Intermediate = 'INTERMEDIATE',
  Final = 'FINAL',
  Preservation = 'PRESERVATION',
  Dispatch = 'DISPATCH',
}

/** Where an item is: received, or the last step it passed. */
export enum PaintStage {
  Received = 'RECEIVED',
  Blasted = 'BLASTED',
  Primed = 'PRIMED',
  IntermediateCoated = 'INTERMEDIATE_COATED',
  FinalCoated = 'FINAL_COATED',
  Packed = 'PACKED',
  Dispatched = 'DISPATCHED',
}

export enum PaintResult {
  Accepted = 'ACCEPTED',
  Rejected = 'REJECTED',
}

/** Surface cleanliness grades of ISO 8501-1, from hand tool cleaning to white metal. */
export enum SurfacePrepGrade {
  St2 = 'ST_2',
  St3 = 'ST_3',
  Sa1 = 'SA_1',
  Sa2 = 'SA_2',
  Sa2Half = 'SA_2_5',
  Sa3 = 'SA_3',
}

export enum PackingMethod {
  ShrinkWrap = 'SHRINK_WRAP',
  EndCaps = 'END_CAPS',
  WoodenCrate = 'WOODEN_CRATE',
  Pallet = 'PALLET',
  Bundled = 'BUNDLED',
  Loose = 'LOOSE',
}
