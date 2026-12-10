// Convert AppKit ARROW_STREAM query results into plain JS records.
//
// The JSON_ARRAY analytics format stringifies every non-string value on the
// wire (the SQL Statement Execution API's inline-JSON behavior): numbers
// arrive as "4.99", nested structs/arrays arrive as JSON *strings*. That
// breaks every rollup and the nested recipe/config structures. Arrow keeps
// real types — but with three quirks this module normalizes:
//   1. Int64 columns surface as JS bigint → converted to number
//   2. List columns surface as Vector, Struct columns as StructRow proxies
//      → converted to plain arrays/objects (safe to spread/mutate)
//   3. Timestamp columns are declared <MICROSECOND> but the values are
//      epoch MILLISECONDS (verified against the reference warehouse) →
//      converted to ISO-8601 strings
import { Bool, Float, Int, List, Struct, Timestamp, Utf8, type DataType, type Field, type Table } from 'apache-arrow';

export function tableToRecords(table: Table): Record<string, unknown>[] {
  const fields = table.schema.fields as readonly Field[];
  // apache-arrow's unparameterized Table types toArray() as any[]; the casts
  // below narrow each cell through the schema field types.
  // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
  const rows: Record<string, unknown>[] = table.toArray();
  const out: Record<string, unknown>[] = new Array<Record<string, unknown>>(rows.length);
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const rec: Record<string, unknown> = {};
    for (const f of fields) {
      rec[f.name] = coerce(row[f.name], f.type as DataType);
    }
    out[i] = rec;
  }
  return out;
}

function coerce(value: unknown, type: DataType): unknown {
  if (value === null || value === undefined) return null;
  if (type instanceof Int || type instanceof Float) return Number(value);
  if (type instanceof Bool || type instanceof Utf8) return value;
  if (type instanceof Timestamp) return timestampToIso(value);
  if (type instanceof Struct) {
    const src = value as Record<string, unknown>;
    const rec: Record<string, unknown> = {};
    for (const child of type.children as readonly Field[]) {
      rec[child.name] = coerce(src[child.name], child.type as DataType);
    }
    return rec;
  }
  if (type instanceof List) {
    const vec = value as { toArray?: () => unknown[] };
    const arr = typeof vec.toArray === 'function' ? vec.toArray() : Array.from(value as Iterable<unknown>);
    const elemType = (type.children as readonly Field[])[0]?.type as DataType | undefined;
    return arr.map((v) => (elemType ? coerce(v, elemType) : v));
  }
  return value;
}

// Wire values are epoch milliseconds despite the declared MICROSECOND unit.
function timestampToIso(value: unknown): string {
  return new Date(Number(value)).toISOString();
}
