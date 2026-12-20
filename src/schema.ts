/**
 * @tgstack/filters — the AND/OR facet filter kit distilled from iQ-SourceContol
 * `ui/src/lib/qdocs-filters.ts` (515 lines, zero imports, shared by candidate
 * APIs and saved views). The source was Q-Docs-specific; the transferable
 * machinery is generic and ships here with the same semantics:
 *
 *   - query fields are ANDed; a field's repeated values are ORed (comma lists)
 *   - booleans accept true/1/yes/on vs false/0/no/off
 *   - `facet:value` shorthand params (`?topic:rollback=1`), derived from
 *     fields that declare a `prefix`
 *   - saved views merge under the parsed params
 *   - round-trip: everything `expressionFromQuery` accepts, `expressionToQuery`
 *     serializes back
 *
 * The consumer declares its fields in a schema; the same schema drives
 * parsing, serialization, the pure predicate (`matches`) and the match-reason
 * explainer. Zero dependencies, worker-safe.
 */

/** How a field's values are checked against an item. */
export type FieldKind = "strings" | "string" | "bool" | "int";

export interface FieldSpec {
  /** Query parameter name (`kind`). */
  param: string;
  /** Expression key (`kinds`) — also the item-field name for `match: "field"`. */
  key: string;
  kind: FieldKind;
  /**
   * `"tags"` (default for lists): values are checked against the item's tag
   * set, stored unprefixed and matched under `prefix:` (`topic:rollback`).
   * `"field"`: compared against `item.fields[key]` (strings exactly, bools
   * coerced, ints as `item >= value` — the qdocs `consumersMin` shape).
   */
  match?: "tags" | "field";
  /**
   * Tag prefix for tag matching; also enables the `prefix:value` shorthand
   * param (`prefix: "topic"` → `?topic:rollback=1` stores `rollback`).
   */
  prefix?: string;
  /** Presence of the value must NOT match (the qdocs `excludeKinds` shape). */
  negate?: boolean;
  /** int clamp (qdocs clamped page to >= 1 and pageSize to 1..100). */
  min?: number;
  max?: number;
  /** Control field (`sort`, `page`, `pageSize`): parsed and serialized, never matched. */
  control?: boolean;
  /** Accepted values; values outside the set are dropped at parse time. */
  values?: readonly string[];
}

export interface FilterSchema {
  fields: readonly FieldSpec[];
  /** Accept a free-text `q` param (whitespace tokens all substring-match). */
  q?: boolean;
  /** Accept `dateFrom`/`dateTo` (lexicographic YYYY-MM-DD bounds on `item.date`). */
  dates?: boolean;
}

/** The parsed expression: schema keys → values. */
export type FilterExpression = Record<string, string[] | string | boolean | number | undefined>;

const TRUE_WORDS = new Set(["true", "1", "yes", "on"]);
const FALSE_WORDS = new Set(["false", "0", "no", "off"]);

const list = (value: string): string[] => {
  const items = value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
  return [...new Set(items)]; // repeated values OR — never double-match
};

const boolOf = (value: string): boolean | undefined => {
  const v = value.toLowerCase();
  if (TRUE_WORDS.has(v)) return true;
  if (FALSE_WORDS.has(v)) return false;
  return undefined;
};

const toParams = (input: string | URLSearchParams): URLSearchParams =>
  typeof input === "string"
    ? new URLSearchParams(input.startsWith("?") ? input.slice(1) : input)
    : input;

/** Query string → typed expression. Unknown params are ignored. */
export function expressionFromQuery(schema: FilterSchema, input: string | URLSearchParams): FilterExpression {
  const params = toParams(input);
  const expr: FilterExpression = {};
  const get = (name: string) => params.get(name);

  for (const field of schema.fields) {
    const raw = get(field.param);
    if (raw === null) continue;
    if (field.kind === "strings") {
      const values = list(raw);
      const wanted = field.values ? values.filter((v) => field.values!.includes(v)) : values;
      if (wanted.length) expr[field.key] = wanted;
    } else if (field.kind === "string") {
      const v = raw.trim();
      if (v) expr[field.key] = v;
    } else if (field.kind === "bool") {
      const v = boolOf(raw);
      if (v !== undefined) expr[field.key] = v;
    } else {
      const v = Number.parseInt(raw, 10);
      if (Number.isFinite(v)) {
        expr[field.key] = Math.max(field.min ?? -Infinity, Math.min(field.max ?? Infinity, v));
      }
    }
  }

  if (schema.q && get("q")) expr.q = get("q")!.trim();
  if (schema.dates) {
    if (get("dateFrom")) expr.dateFrom = get("dateFrom")!;
    if (get("dateTo")) expr.dateTo = get("dateTo")!;
  }

  // `prefix:value=1` shorthand — the key is the tag, stored unprefixed
  // (the qdocs `?topic:navigation-state=1` rule; `=false`/`=0` never counts).
  const byPrefix = new Map(
    schema.fields.filter((f) => f.kind === "strings" && f.prefix).map((f) => [f.prefix as string, f]),
  );
  for (const [key, value] of params.entries()) {
    if (!key.includes(":") || value === "false" || value === "0") continue;
    const facet = key.slice(0, key.indexOf(":")); // includes(":") guarantees the separator
    const field = byPrefix.get(facet);
    if (!field) continue;
    const tag = key.slice((field.prefix as string).length + 1);
    if (!tag) continue;
    const existing = (expr[field.key] as string[] | undefined) ?? [];
    expr[field.key] = [...new Set([...existing, tag])];
  }

  return expr;
}

/** Expression → query string; round-trips `expressionFromQuery` output. */
export function expressionToQuery(schema: FilterSchema, expr: FilterExpression): string {
  const params = new URLSearchParams();
  for (const field of schema.fields) {
    const value = expr[field.key];
    if (value === undefined) continue;
    if (field.kind === "strings") {
      const values = value as string[];
      if (values.length) params.set(field.param, values.join(","));
    } else if (value !== "") {
      params.set(field.param, String(value));
    }
  }
  if (schema.q && typeof expr.q === "string" && expr.q) params.set("q", expr.q);
  if (schema.dates) {
    if (typeof expr.dateFrom === "string" && expr.dateFrom) params.set("dateFrom", expr.dateFrom);
    if (typeof expr.dateTo === "string" && expr.dateTo) params.set("dateTo", expr.dateTo);
  }
  return params.toString();
}

/** Saved-view merge: the view is the base, the parsed params the override (qdocs `mergeExpressions`). */
export function mergeExpressions<E extends FilterExpression>(base: E, override: E): E {
  const result = { ...base };
  for (const [key, value] of Object.entries(override)) {
    if (value !== undefined && value !== null && value !== "") (result as Record<string, unknown>)[key] = value;
  }
  return result;
}
