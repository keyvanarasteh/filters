[**@tgstack/filters**](../README.md)

***

[@tgstack/filters](../README.md) / matchReasons

# Function: matchReasons()

> **matchReasons**(`schema`, `expr`, `item`): `string`[]

Defined in: [match.ts:95](https://github.com/keyvanarasteh/filters/blob/master/src/match.ts#L95)

Which constraints the item satisfies, in human form — the "why is this
shown" list from qdocs `matchReasons`. Unsatisfied constraints are omitted;
satisfied ones render as `param: value(s)`.

## Parameters

### schema

[`FilterSchema`](../interfaces/FilterSchema.md)

### expr

[`FilterExpression`](../type-aliases/FilterExpression.md)

### item

[`FilterItem`](../interfaces/FilterItem.md)

## Returns

`string`[]
