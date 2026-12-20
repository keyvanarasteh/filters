import { describe, expect, it } from "vitest";
import {
  expressionFromQuery,
  expressionToQuery,
  matches,
  matchReasons,
  mergeExpressions,
  type FilterSchema,
} from "../src/index.ts";

// A "package index" domain — kinds, topics, stack, state, a bool, an int gate,
// a control field, free text and dates: every kind the kit supports once.
const schema: FilterSchema = {
  q: true,
  dates: true,
  fields: [
    { param: "kind", key: "kinds", kind: "strings" },
    { param: "excludeKind", key: "excludeKinds", kind: "strings", negate: true },
    { param: "topic", key: "topicsAny", kind: "strings", prefix: "topic" },
    { param: "lang", key: "langs", kind: "strings", prefix: "lang" },
    { param: "state", key: "state", kind: "string", match: "field" },
    { param: "pinned", key: "pinned", kind: "bool", match: "field" },
    { param: "consumersMin", key: "consumersMin", kind: "int", match: "field", min: 1 },
    { param: "sort", key: "sort", kind: "string", control: true },
  ],
};

const pkg = (overrides: Partial<{ tags: string[]; state: string; pinned: boolean; consumers: number; text: string; date: string }>) => ({
  tags: overrides.tags ?? [],
  fields: {
    state: overrides.state,
    pinned: overrides.pinned,
    consumersMin: overrides.consumers, // int field names the same key on both sides
    ...(overrides.consumers !== undefined ? { consumers: overrides.consumers } : {}),
  },
  text: overrides.text,
  date: overrides.date,
});

describe("expressionFromQuery", () => {
  it("splits comma lists, trims and dedupes", () => {
    const expr = expressionFromQuery(schema, "kind=bot, worker ,bot");
    expect(expr.kinds).toEqual(["bot", "worker"]);
  });

  it("parses bool words and drops garbage", () => {
    expect(expressionFromQuery(schema, "pinned=yes").pinned).toBe(true);
    expect(expressionFromQuery(schema, "pinned=0").pinned).toBe(false);
    expect(expressionFromQuery(schema, "pinned=maybe").pinned).toBeUndefined();
  });

  it("clamps ints to the schema bounds", () => {
    expect(expressionFromQuery(schema, "consumersMin=3").consumersMin).toBe(3);
    expect(expressionFromQuery(schema, "consumersMin=0").consumersMin).toBe(1);
    expect(expressionFromQuery(schema, "consumersMin=x").consumersMin).toBeUndefined();
  });

  it("ignores unknown params and accept-listed fields drop unknown values", () => {
    const strict: FilterSchema = {
      fields: [{ param: "kind", key: "kinds", kind: "strings", values: ["bot", "web"] }],
    };
    expect(expressionFromQuery(strict, "kind=bot,mystery&nope=1")).toEqual({ kinds: ["bot"] });
  });

  it("accepts a leading ? and URLSearchParams input", () => {
    expect(expressionFromQuery(schema, "?q=error").q).toBe("error");
    expect(expressionFromQuery(schema, new URLSearchParams("q=error")).q).toBe("error");
  });

  it("parses the prefix:value shorthand, stored unprefixed; =false never counts", () => {
    const expr = expressionFromQuery(schema, "topic:rollback=1&lang:ts=true&topic:queues=false&web:navigation=1");
    expect(expr.topicsAny).toEqual(["rollback"]);
    expect(expr.langs).toEqual(["ts"]);
    expect(expr["web:navigation"]).toBeUndefined(); // unknown facet ignored
  });

  it("merges shorthand with the plain param", () => {
    const expr = expressionFromQuery(schema, "topic=rollback&topic:queues=1");
    expect(expr.topicsAny).toEqual(["rollback", "queues"]);
  });
});

describe("expressionToQuery", () => {
  it("round-trips a parse", () => {
    const q = "kind=bot,worker&topic=rollback&state=approved&pinned=true&consumersMin=2&sort=score&q=queue error&dateFrom=2026-01-01&dateTo=2026-12-31";
    const once = expressionFromQuery(schema, q);
    const twice = expressionFromQuery(schema, expressionToQuery(schema, once));
    expect(twice).toEqual(once);
  });

  it("serializes empty as empty", () => {
    expect(expressionToQuery(schema, {})).toBe("");
  });
});

describe("mergeExpressions", () => {
  it("the view is the base, params the override", () => {
    const view = { kinds: ["bot"], sort: "score" };
    const params = expressionFromQuery(schema, "kind=web&sort=new");
    const merged = mergeExpressions(view, params);
    expect(merged.kinds).toEqual(["web"]); // override wins whole-field
    expect(merged.sort).toBe("new");
  });

  it("keeps base fields the override does not mention", () => {
    expect(mergeExpressions({ kinds: ["bot"], state: "approved" }, { sorts: undefined } as never).state).toBe("approved");
  });
});

describe("matches", () => {
  const item = pkg({
    tags: ["topic:rollback", "topic:queues", "lang:ts"],
    state: "approved",
    pinned: true,
    consumers: 3,
    text: "Queue worker retries with exponential backoff",
    date: "2026-06-01",
  });

  it("empty expression matches everything", () => {
    expect(matches(schema, {}, item)).toBe(true);
    expect(matches(schema, {}, pkg({}))).toBe(true);
  });

  it("fields AND; a field's values OR", () => {
    expect(matches(schema, expressionFromQuery(schema, "kind=web,bot"), item)).toBe(false); // tags absent
    const tagged = { ...item, tags: [...item.tags] };
    expect(matches(schema, { kinds: ["web", "topic:x"] }, tagged)).toBe(false);
    expect(matches(schema, { langs: ["ts", "py"] }, tagged)).toBe(true);
    expect(matches(schema, { langs: ["go", "py"] }, tagged)).toBe(false);
    expect(matches(schema, { langs: ["ts"], topicsAny: ["rollback", "nope"] }, tagged)).toBe(true);
    expect(matches(schema, { langs: ["ts"], topicsAny: ["rust"] }, tagged)).toBe(false);
  });

  it("negate excludes on presence", () => {
    expect(matches(schema, { excludeKinds: ["bot"] }, { tags: ["bot"] })).toBe(false);
    expect(matches(schema, { excludeKinds: ["web"] }, { tags: ["bot"] })).toBe(true);
  });

  it("tag prefixes: unprefixed values match under prefix, prefixed pass through", () => {
    expect(matches(schema, { topicsAny: ["rollback"] }, item)).toBe(true);
    expect(matches(schema, { topicsAny: ["topic:rollback"] }, item)).toBe(true);
  });

  it("string field: exact, case-insensitive", () => {
    expect(matches(schema, { state: "APPROVED" }, item)).toBe(true);
    expect(matches(schema, { state: "appro" }, item)).toBe(false); // not a substring match
  });

  it("bool field: item value coerced (missing counts false)", () => {
    expect(matches(schema, { pinned: true }, item)).toBe(true);
    expect(matches(schema, { pinned: false }, item)).toBe(false);
    expect(matches(schema, { pinned: false }, pkg({}))).toBe(true);
    expect(matches(schema, { pinned: true }, pkg({}))).toBe(false);
  });

  it("int field: gte against the named item field", () => {
    expect(matches(schema, { consumersMin: 3 }, item)).toBe(true);
    expect(matches(schema, { consumersMin: 4 }, item)).toBe(false);
    expect(matches(schema, { consumersMin: 1 }, pkg({}))).toBe(false); // missing -> 0
  });

  it("control fields parse but never match", () => {
    expect(matches(schema, { sort: "score" }, pkg({}))).toBe(true);
  });

  it("q: every whitespace token must substring-match", () => {
    expect(matches(schema, { q: "worker retries" }, item)).toBe(true);
    expect(matches(schema, { q: "worker CRON" }, item)).toBe(false);
    expect(matches(schema, { q: "anything" }, pkg({ text: "" }))).toBe(false);
  });

  it("date bounds are lexicographic on YYYY-MM-DD", () => {
    expect(matches(schema, { dateFrom: "2026-01-01", dateTo: "2026-12-31" }, item)).toBe(true);
    expect(matches(schema, { dateFrom: "2026-07-01" }, item)).toBe(false);
    expect(matches(schema, { dateTo: "2025-12-31" }, item)).toBe(false);
    expect(matches(schema, { dateFrom: "2020-01-01" }, pkg({}))).toBe(false); // no date -> fails the bound
  });
});

describe("matchReasons", () => {
  const item = pkg({
    tags: ["topic:rollback", "lang:ts"],
    state: "approved",
    pinned: true,
    consumers: 5,
    text: "retry queue",
    date: "2026-06-01",
  });

  it("lists satisfied constraints with matched values, omits unsatisfied", () => {
    const expr = expressionFromQuery(schema, "topic=rollback,rust&state=approved&consumersMin=2&q=retry");
    expect(matchReasons(schema, expr, item)).toEqual([
      "topic: rollback",
      "state: approved",
      "consumersMin: 2",
      "text: retry",
    ]);
  });

  it("omits control fields and empty expressions", () => {
    expect(matchReasons(schema, { sort: "score" }, item)).toEqual([]);
    expect(matchReasons(schema, {}, item)).toEqual([]);
  });

  it("reports dates", () => {
    expect(matchReasons(schema, { dateFrom: "2026-01-01", dateTo: "2026-12-31" }, item)).toEqual([
      "from: 2026-01-01",
      "to: 2026-12-31",
    ]);
  });
});
