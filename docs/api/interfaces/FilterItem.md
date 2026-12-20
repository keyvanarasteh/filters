[**@tgstack/filters**](../README.md)

***

[@tgstack/filters](../README.md) / FilterItem

# Interface: FilterItem

Defined in: [match.ts:10](https://github.com/keyvanarasteh/filters/blob/master/src/match.ts#L10)

Data shape the predicate accepts.

## Properties

### date?

> `optional` **date?**: `string`

Defined in: [match.ts:18](https://github.com/keyvanarasteh/filters/blob/master/src/match.ts#L18)

`YYYY-MM-DD` for `dateFrom`/`dateTo` bounds.

***

### fields?

> `optional` **fields?**: `Record`\<`string`, `unknown`\>

Defined in: [match.ts:14](https://github.com/keyvanarasteh/filters/blob/master/src/match.ts#L14)

Scalar fields keyed by the schema's expression keys.

***

### tags?

> `optional` **tags?**: readonly `string`[]

Defined in: [match.ts:12](https://github.com/keyvanarasteh/filters/blob/master/src/match.ts#L12)

Tag keys (`topic:rollback`, `lang:ts`, `surface:web`).

***

### text?

> `optional` **text?**: `string`

Defined in: [match.ts:16](https://github.com/keyvanarasteh/filters/blob/master/src/match.ts#L16)

Free-text haystack for `q` (title/summary/…).
