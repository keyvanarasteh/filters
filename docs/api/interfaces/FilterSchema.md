[**@tgstack/filters**](../README.md)

***

[@tgstack/filters](../README.md) / FilterSchema

# Interface: FilterSchema

Defined in: [schema.ts:52](https://github.com/keyvanarasteh/filters/blob/master/src/schema.ts#L52)

## Properties

### dates?

> `optional` **dates?**: `boolean`

Defined in: [schema.ts:57](https://github.com/keyvanarasteh/filters/blob/master/src/schema.ts#L57)

Accept `dateFrom`/`dateTo` (lexicographic YYYY-MM-DD bounds on `item.date`).

***

### fields

> **fields**: readonly [`FieldSpec`](FieldSpec.md)[]

Defined in: [schema.ts:53](https://github.com/keyvanarasteh/filters/blob/master/src/schema.ts#L53)

***

### q?

> `optional` **q?**: `boolean`

Defined in: [schema.ts:55](https://github.com/keyvanarasteh/filters/blob/master/src/schema.ts#L55)

Accept a free-text `q` param (whitespace tokens all substring-match).
