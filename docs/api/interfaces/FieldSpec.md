[**@tgstack/filters**](../README.md)

***

[@tgstack/filters](../README.md) / FieldSpec

# Interface: FieldSpec

Defined in: [schema.ts:23](https://github.com/keyvanarasteh/filters/blob/master/src/schema.ts#L23)

## Properties

### control?

> `optional` **control?**: `boolean`

Defined in: [schema.ts:47](https://github.com/keyvanarasteh/filters/blob/master/src/schema.ts#L47)

Control field (`sort`, `page`, `pageSize`): parsed and serialized, never matched.

***

### key

> **key**: `string`

Defined in: [schema.ts:27](https://github.com/keyvanarasteh/filters/blob/master/src/schema.ts#L27)

Expression key (`kinds`) — also the item-field name for `match: "field"`.

***

### kind

> **kind**: [`FieldKind`](../type-aliases/FieldKind.md)

Defined in: [schema.ts:28](https://github.com/keyvanarasteh/filters/blob/master/src/schema.ts#L28)

***

### match?

> `optional` **match?**: `"tags"` \| `"field"`

Defined in: [schema.ts:35](https://github.com/keyvanarasteh/filters/blob/master/src/schema.ts#L35)

`"tags"` (default for lists): values are checked against the item's tag
set, stored unprefixed and matched under `prefix:` (`topic:rollback`).
`"field"`: compared against `item.fields[key]` (strings exactly, bools
coerced, ints as `item >= value` — the qdocs `consumersMin` shape).

***

### max?

> `optional` **max?**: `number`

Defined in: [schema.ts:45](https://github.com/keyvanarasteh/filters/blob/master/src/schema.ts#L45)

***

### min?

> `optional` **min?**: `number`

Defined in: [schema.ts:44](https://github.com/keyvanarasteh/filters/blob/master/src/schema.ts#L44)

int clamp (qdocs clamped page to >= 1 and pageSize to 1..100).

***

### negate?

> `optional` **negate?**: `boolean`

Defined in: [schema.ts:42](https://github.com/keyvanarasteh/filters/blob/master/src/schema.ts#L42)

Presence of the value must NOT match (the qdocs `excludeKinds` shape).

***

### param

> **param**: `string`

Defined in: [schema.ts:25](https://github.com/keyvanarasteh/filters/blob/master/src/schema.ts#L25)

Query parameter name (`kind`).

***

### prefix?

> `optional` **prefix?**: `string`

Defined in: [schema.ts:40](https://github.com/keyvanarasteh/filters/blob/master/src/schema.ts#L40)

Tag prefix for tag matching; also enables the `prefix:value` shorthand
param (`prefix: "topic"` → `?topic:rollback=1` stores `rollback`).

***

### values?

> `optional` **values?**: readonly `string`[]

Defined in: [schema.ts:49](https://github.com/keyvanarasteh/filters/blob/master/src/schema.ts#L49)

Accepted values; values outside the set are dropped at parse time.
