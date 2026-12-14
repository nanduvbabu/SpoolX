import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { IMPORT_FILE_TYPES, IMPORT_LIMITS, MESSAGES } from '@core/constants';
import { ImportRowStatus } from '@core/enums';
import {
  ImportChoiceOption,
  ImportField,
  ImportInput,
  ImportMapping,
  ImportRowResult,
  ImportSheet,
} from '@core/models';
import { toAppError } from '@core/utils/error.utils';
import { toCsv } from '@core/utils/import/csv';
import {
  autoMap,
  cellText,
  columnLetter,
  findHeaderRow,
  missingRequired,
} from '@core/utils/import/import-cells';
import { readWorkbook } from '@core/utils/import/read-workbook';
import { Observable } from 'rxjs';
import { DataGrid } from '../data-grid/data-grid';
import { importPreviewColumns } from './import-dialog.columns';

export interface ImportDialogData<K extends string, T> {
  readonly title: string;
  /** What the rows are, for the success message: "spools", "heat numbers". */
  readonly noun: string;
  readonly fields: readonly ImportField<K>[];
  readonly templateFileName: string;
  /** Projects to pick for rows that have no project of their own. */
  readonly projects: readonly ImportChoiceOption[];
  readonly validate: (input: ImportInput<K>) => readonly ImportRowResult<T>[];
  readonly submit: (values: readonly T[]) => Observable<unknown>;
}

type Step = 'file' | 'map' | 'preview';

const PREVIEW_GRID_HEIGHT = 380;

/** Size for MatDialog.open: wide enough for the column matching and the row check. */
export const IMPORT_DIALOG_CONFIG = {
  width: '1100px',
  maxWidth: '96vw',
  autoFocus: false,
} as const;

/**
 * Imports rows from an Excel or CSV file in three steps: choose the file, match its columns
 * to fields, then check every row. Only rows without problems are saved.
 */
@Component({
  selector: 'app-import-dialog',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatDialogModule,
    MatFormFieldModule,
    MatIconModule,
    MatProgressBarModule,
    MatSelectModule,
    MatSlideToggleModule,
    DataGrid,
  ],
  templateUrl: './import-dialog.html',
  styleUrl: './import-dialog.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ImportDialog<K extends string, T> {
  protected readonly data = inject<ImportDialogData<K, T>>(MAT_DIALOG_DATA);
  private readonly dialogRef = inject(MatDialogRef<ImportDialog<K, T>, boolean>);
  private readonly destroyRef = inject(DestroyRef);
  private readonly fb = inject(NonNullableFormBuilder);

  protected readonly text = MESSAGES.import;
  protected readonly common = MESSAGES.common;
  protected readonly fileTypes = IMPORT_FILE_TYPES;
  protected readonly fileHint = MESSAGES.import.fileHint(IMPORT_LIMITS.maxRows);
  protected readonly columns = importPreviewColumns<T>();
  protected readonly gridHeight = PREVIEW_GRID_HEIGHT;

  protected readonly step = signal<Step>('file');
  protected readonly reading = signal(false);
  protected readonly saving = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly fileName = signal('');
  protected readonly sheets = signal<readonly ImportSheet[]>([]);
  protected readonly results = signal<readonly ImportRowResult<T>[]>([]);

  protected readonly form = this.fb.group({
    sheet: this.fb.control(0),
    project: this.fb.control(''),
    problemsOnly: this.fb.control(false),
    mapping: this.fb.record<number | null>(
      Object.fromEntries(this.data.fields.map((f) => [f.key, null])),
    ),
  });

  private readonly sheetIndex = toSignal(this.form.controls.sheet.valueChanges, {
    initialValue: 0,
  });
  private readonly mapping = toSignal(this.form.controls.mapping.valueChanges, {
    initialValue: this.form.controls.mapping.getRawValue(),
  });
  private readonly problemsOnly = toSignal(this.form.controls.problemsOnly.valueChanges, {
    initialValue: false,
  });

  protected readonly sheet = computed(() => this.sheets()[this.sheetIndex()]);
  protected readonly headerIndex = computed(() => {
    const sheet = this.sheet();
    return sheet ? findHeaderRow(sheet.rows, this.data.fields, IMPORT_LIMITS.headerScanRows) : 0;
  });
  protected readonly headerRowText = computed(() => this.text.headerRow(this.headerIndex() + 1));
  /** The file's columns, labelled "B · Spool No" like Excel shows them. */
  protected readonly fileColumns = computed(() => {
    const header = this.sheet()?.rows[this.headerIndex()] ?? [];
    return header
      .map((cell, index) => ({ index, label: `${columnLetter(index)} · ${cellText(cell)}` }))
      .filter((column) => cellText(header[column.index]) !== '');
  });
  protected readonly fieldRows = this.data.fields.map((field) => ({
    field,
    hint: field.required
      ? this.text.required
      : field.defaultText
        ? this.text.ifEmpty(field.defaultText)
        : '',
  }));
  protected readonly missing = computed(() =>
    missingRequired(this.data.fields, this.mapping() as ImportMapping<K>),
  );
  protected readonly missingText = computed(() =>
    this.missing().length
      ? this.text.errors.missingRequired(
          this.missing()
            .map((f) => f.label)
            .join(', '),
        )
      : '',
  );
  protected readonly readyValues = computed(() =>
    this.results().flatMap((r) => (r.value === undefined ? [] : [r.value])),
  );
  protected readonly problemCount = computed(
    () => this.results().filter((r) => r.status === ImportRowStatus.Error).length,
  );
  protected readonly summary = computed(() =>
    this.text.summary(this.readyValues().length, this.problemCount()),
  );
  protected readonly importLabel = computed(() => this.text.importRows(this.readyValues().length));
  protected readonly visibleResults = computed(() =>
    this.problemsOnly()
      ? this.results().filter((r) => r.status === ImportRowStatus.Error)
      : this.results(),
  );

  constructor() {
    this.form.controls.sheet.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.applyAutoMapping());
  }

  protected onFileChosen(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (file) {
      this.read(file);
    }
  }

  protected onDrop(event: DragEvent): void {
    event.preventDefault();
    const file = event.dataTransfer?.files[0];
    if (file) {
      this.read(file);
    }
  }

  protected allowDrop(event: DragEvent): void {
    event.preventDefault();
  }

  protected downloadTemplate(): void {
    const csv = toCsv([
      this.data.fields.map((f) => f.label),
      this.data.fields.map((f) => f.example),
    ]);
    // The byte order mark makes Excel read the file as UTF-8 (inch marks, degree signs).
    const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${this.data.templateFileName}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  protected checkRows(): void {
    const sheet = this.sheet();
    if (!sheet || this.missing().length) {
      return;
    }
    const header = this.headerIndex();
    this.results.set(
      this.data.validate({
        rows: sheet.rows.slice(header + 1),
        firstRowNumber: header + 2,
        mapping: this.form.controls.mapping.getRawValue() as ImportMapping<K>,
        choice: this.form.controls.project.value,
      }),
    );
    this.form.controls.problemsOnly.setValue(false);
    this.error.set(null);
    this.step.set('preview');
  }

  protected back(): void {
    this.error.set(null);
    this.step.set(this.step() === 'preview' ? 'map' : 'file');
  }

  protected submit(): void {
    const values = this.readyValues();
    if (!values.length || this.saving()) {
      return;
    }
    this.saving.set(true);
    this.error.set(null);
    this.data
      .submit(values)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => this.dialogRef.close(true),
        error: (error: unknown) => {
          this.saving.set(false);
          this.error.set(toAppError(error).message);
        },
      });
  }

  private read(file: File): void {
    this.reading.set(true);
    this.error.set(null);
    readWorkbook(file)
      .then((sheets) => {
        const index = sheets.findIndex((s) => s.rows.length > 1);
        const chosen = sheets[index];
        if (!chosen) {
          throw toAppError({ code: 'VALIDATION', message: this.text.errors.empty });
        }
        if (chosen.rows.length > IMPORT_LIMITS.maxRows + IMPORT_LIMITS.headerScanRows) {
          throw toAppError({
            code: 'VALIDATION',
            message: this.text.errors.tooManyRows(IMPORT_LIMITS.maxRows),
          });
        }
        this.fileName.set(file.name);
        this.sheets.set(sheets);
        this.form.controls.sheet.setValue(index);
        this.applyAutoMapping();
        this.step.set('map');
      })
      .catch((error: unknown) => this.error.set(toAppError(error).message))
      .finally(() => this.reading.set(false));
  }

  private applyAutoMapping(): void {
    const header = this.sheet()?.rows[this.headerIndex()] ?? [];
    this.form.controls.mapping.setValue(autoMap(header, this.data.fields));
  }
}
