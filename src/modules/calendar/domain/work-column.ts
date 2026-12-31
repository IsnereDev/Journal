import { err, ok, type Result } from "@/shared/domain/result";

export type WorkColumn = {
  readonly id: string;
  readonly name: string;
  readonly position: number;
};

export type ColumnError = "invalid_column_name";
export type ColumnDirection = "left" | "right";

export const DEFAULT_COLUMN_NAMES: readonly string[] = [
  "Hacer",
  "Esperar en T3",
  "Virtual",
];
export const MAX_COLUMNS = 8;
export const COLUMN_NAME_MAX_LENGTH = 40;

export function normalizeColumnName(name: string): Result<string, ColumnError> {
  const trimmed = name.trim();
  return trimmed.length === 0 || trimmed.length > COLUMN_NAME_MAX_LENGTH
    ? err("invalid_column_name")
    : ok(trimmed);
}

export function canAddColumn(existing: number): boolean {
  return existing < MAX_COLUMNS;
}

export function reorderedColumnIds(
  ids: readonly string[],
  columnId: string,
  direction: ColumnDirection,
): string[] {
  const from = ids.indexOf(columnId);
  const to = direction === "left" ? from - 1 : from + 1;
  if (from === -1 || to < 0 || to >= ids.length) {
    return [...ids];
  }
  const reordered = [...ids];
  [reordered[from], reordered[to]] = [
    reordered[to] as string,
    reordered[from] as string,
  ];
  return reordered;
}
