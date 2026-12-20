/**
 * The pure predicate and the match-reason explainer — the qdocs
 * `candidateMatches`/`matchReasons` pair generalized to a schema. Fields AND;
 * a field's values OR. Items expose a flat shape so the matcher never knows
 * the consumer's domain.
 */
import type { FieldSpec, FilterExpression, FilterSchema } from "./schema.ts";

/** Data shape the predicate accepts. */
export interface FilterItem {
  /** Tag keys (`topic:rollback`, `lang:ts`, `surface:web`). */
  tags?: readonly string[];
  /** Scalar fields keyed by the schema's expression keys. */
  fields?: Record<string, unknown>;
  /** Free-text haystack for `q` (title/summary/…). */
  text?: string;
  /** `YYYY-MM-DD` for `dateFrom`/`dateTo` bounds. */
  date?: string;
}

const tagSet = (item: FilterItem): Set<string> => new Set(item.tags ?? []);

const fieldValue = (item: FilterItem, key: string): unknown => item.fields?.[key];

/** Unset/empty is "nothing there" — the qdocs `has` semantics. */
const isEmpty = (value: unknown): boolean =>
  value === null || value === undefined || value === false || value === "" || value === 0;

function checkField(field: FieldSpec, value: string[] | string | boolean | number | undefined, tags: Set<string>, item: FilterItem): boolean {
  const usesTags = field.match === undefined ? field.kind === "strings" : field.match === "tags";

  if (field.kind === "strings") {
    const values = (value as string[]) ?? [];
    if (!values.length) return true;
    const normalized = field.prefix ? values.map((v) => (v.includes(":") ? v : `${field.prefix}:${v}`)) : values;
    const hit = usesTags
      ? normalized.some((v) => tags.has(v))
      : normalized.some((v) => v === String(fieldValue(item, field.key) ?? ""));
    return field.negate ? !hit : hit;
  }

  if (field.control) return true;

  if (field.kind === "string") {
    const wanted = (value as string)?.toLowerCase();
    if (!wanted) return true;
    const actual = String(fieldValue(item, field.key) ?? "").toLowerCase();
    return actual === wanted;
  }

  if (field.kind === "bool") {
    const wanted = Boolean(value);
    const actual = Boolean(fieldValue(item, field.key) ?? false);
    return wanted === actual;
  }

  // int + match field: `item >= value` (the qdocs consumersMin gate)
  const wanted = typeof value === "number" ? value : undefined;
  if (wanted === undefined) return true;
  const actual = Number(fieldValue(item, field.key) ?? 0);
  return actual >= wanted;
}

/**
 * AND between present constraints, OR within a field's values.
 * Unknown expression keys are ignored — the schema is the contract.
 */
export function matches(schema: FilterSchema, expr: FilterExpression, item: FilterItem): boolean {
  const tags = tagSet(item);

  for (const field of schema.fields) {
    const value = expr[field.key];
    if (value === undefined) continue;
    if (!checkField(field, value, tags, item)) return false;
  }

  if (typeof expr.q === "string" && expr.q) {
    const haystack = (item.text ?? "").toLowerCase();
    const parts = expr.q.split(/\s+/).filter(Boolean);
    if (!parts.every((part) => haystack.includes(part.toLowerCase()))) return false;
  }

  const date = item.date ?? "";
  if (typeof expr.dateFrom === "string" && expr.dateFrom && date.slice(0, 10) < expr.dateFrom) return false;
  if (typeof expr.dateTo === "string" && expr.dateTo && date.slice(0, 10) > expr.dateTo) return false;

  return true;
}

/**
 * Which constraints the item satisfies, in human form — the "why is this
 * shown" list from qdocs `matchReasons`. Unsatisfied constraints are omitted;
 * satisfied ones render as `param: value(s)`.
 */
export function matchReasons(schema: FilterSchema, expr: FilterExpression, item: FilterItem): string[] {
  const reasons: string[] = [];
  const tags = tagSet(item);

  for (const field of schema.fields) {
    const value = expr[field.key];
    if (value === undefined) continue;
    if (field.control) continue;
    if (!checkField(field, value, tags, item)) continue;

    if (field.kind === "strings") {
      const values = value as string[];
      const matched = values.filter((v) => {
        const normalized = field.prefix && !v.includes(":") ? `${field.prefix}:${v}` : v;
        return field.match === "field" ? String(fieldValue(item, field.key) ?? "") === v : tags.has(normalized);
      });
      reasons.push(`${field.param}: ${(matched.length ? matched : values).join(", ")}`);
    } else {
      reasons.push(`${field.param}: ${String(value)}`);
    }
  }

  if (typeof expr.q === "string" && expr.q) reasons.push(`text: ${expr.q}`);
  if (typeof expr.dateFrom === "string" && expr.dateFrom) reasons.push(`from: ${expr.dateFrom}`);
  if (typeof expr.dateTo === "string" && expr.dateTo) reasons.push(`to: ${expr.dateTo}`);

  return reasons;
}
