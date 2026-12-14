/**
 * Spool number, for example SP-1042-01. Shops number spools in their own way, so any
 * letters, digits and the separators - / . _ are accepted, as on imported spool lists.
 */
export const SPOOL_NO_REGEX = /^[A-Za-z0-9][A-Za-z0-9\-/._]*$/;
/** Line number, for example 6"-P-1042-A1A. Same freedom as spool numbers, plus the inch mark. */
export const LINE_NO_REGEX = /^[A-Za-z0-9][A-Za-z0-9\-/._"]*$/;
export const EMAIL_MAX_LENGTH = 120;
export const PASSWORD_MIN_LENGTH = 6;

export const SPOOL_LIMITS = {
  spoolNoMaxLength: 40,
  lineNoMaxLength: 40,
  isoDrawingMaxLength: 40,
  revisionMaxLength: 4,
  remarksMaxLength: 500,
  sizeInchMin: 0.5,
  sizeInchMax: 48,
  weightKgMin: 1,
  weightKgMax: 20000,
  jointCountMin: 1,
  jointCountMax: 60,
} as const;

/** Project code, for example P-2401. */
export const PROJECT_CODE_REGEX = /^P-\d{4}$/;
/** Welder code, for example W-0231. */
export const WELDER_CODE_REGEX = /^W-\d{4}$/;
/** Heat number: letters, digits and dashes, 4 to 20 characters. */
export const HEAT_NO_REGEX = /^[A-Z0-9-]{4,20}$/;
/** UAE vehicle plate as used on site passes, for example AD 1 23456. */
export const VEHICLE_NO_REGEX = /^[A-Z]{2,3} \d{1,2} \d{3,5}$/;

export const TEXT_LIMITS = {
  shortText: 60,
  longText: 500,
} as const;

/** Welder qualifications expiring within this many days show as "expiring". */
export const WELDER_EXPIRY_WARNING_DAYS = 30;
