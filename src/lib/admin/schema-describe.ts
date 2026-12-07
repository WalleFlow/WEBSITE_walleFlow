import type { z } from 'zod';

/**
 * Normalized description of a zod schema, used to generate admin forms from the content
 * schemas (never raw JSON). Supports what `src/content/schema` uses: objects, strings
 * (incl. email/url formats and `'' | string` unions), booleans, numbers, enums, arrays
 * and optionals.
 */
export type FieldNode =
  | { kind: 'object'; fields: [string, FieldNode][] }
  | { kind: 'string'; max?: number; format?: string }
  | { kind: 'boolean' }
  | { kind: 'number' }
  | { kind: 'enum'; options: string[] }
  | { kind: 'array'; element: FieldNode; min?: number; max?: number }
  | { kind: 'optional'; inner: FieldNode }
  | { kind: 'unsupported' };

interface ZodInternals {
  _zod: { def: Record<string, unknown> & { type: string } };
  maxLength?: number | null;
  format?: string | null;
}

function internals(schema: unknown): ZodInternals {
  return schema as ZodInternals;
}

export function describeSchema(schema: z.ZodType): FieldNode {
  const node = internals(schema);
  const def = node._zod.def;
  switch (def.type) {
    case 'object': {
      const shape = def.shape as Record<string, z.ZodType>;
      return { kind: 'object', fields: Object.entries(shape).map(([key, value]) => [key, describeSchema(value)]) };
    }
    case 'string':
      return { kind: 'string', max: node.maxLength ?? undefined, format: node.format ?? undefined };
    case 'boolean':
      return { kind: 'boolean' };
    case 'number':
      return { kind: 'number' };
    case 'enum':
      return { kind: 'enum', options: Object.values(def.entries as Record<string, string>) };
    case 'optional':
      return { kind: 'optional', inner: describeSchema(def.innerType as z.ZodType) };
    case 'array': {
      let min: number | undefined;
      let max: number | undefined;
      for (const check of (def.checks as { _zod: { def: Record<string, unknown> } }[] | undefined) ?? []) {
        const c = check._zod.def;
        if (c.check === 'min_length') min = c.minimum as number;
        if (c.check === 'max_length') max = c.maximum as number;
        if (c.check === 'length_equals') min = max = c.length as number;
      }
      return { kind: 'array', element: describeSchema(def.element as z.ZodType), min, max };
    }
    case 'union': {
      // `'' | string-format` (optional URL, phone…): edited as a plain string, except a phone
      // (`'' | e164`), which keeps its format so it gets the calling-code control.
      const options = (def.options as z.ZodType[]).map(describeSchema);
      const text =
        options.find((o) => o.kind === 'string' && o.format === 'e164') ?? options.find((o) => o.kind === 'string');
      return text ?? { kind: 'unsupported' };
    }
    case 'literal':
      return { kind: 'string' };
    case 'pipe':
      return describeSchema(def.in as z.ZodType);
    case 'default':
    case 'catch':
    case 'nullable':
      return describeSchema(def.innerType as z.ZodType);
    default:
      return { kind: 'unsupported' };
  }
}

/** Empty value for a node (new array items, enabling an optional object). */
export function emptyValue(node: FieldNode): unknown {
  switch (node.kind) {
    case 'object':
      return Object.fromEntries(
        node.fields.filter(([, child]) => child.kind !== 'optional').map(([key, child]) => [key, emptyValue(child)]),
      );
    case 'string':
      return '';
    case 'boolean':
      return false;
    case 'number':
      return 0;
    case 'enum':
      return node.options[0] ?? '';
    case 'array':
      return Array.from({ length: node.min ?? 0 }, () => emptyValue(node.element));
    case 'optional':
      return undefined;
    default:
      return null;
  }
}

export type Path = (string | number)[];

export function getAt(value: unknown, path: Path): unknown {
  let current: unknown = value;
  for (const key of path) {
    if (current === null || typeof current !== 'object') return undefined;
    current = (current as Record<string | number, unknown>)[key];
  }
  return current;
}

/** Immutable set: returns a copy of `value` with `path` replaced (undefined deletes object keys). */
export function setAt(value: unknown, path: Path, next: unknown): unknown {
  if (path.length === 0) return next;
  const [head, ...rest] = path as [string | number, ...Path];
  if (typeof head === 'number') {
    const array = Array.isArray(value) ? [...value] : [];
    array[head] = setAt(array[head], rest, next);
    return array;
  }
  const object = value && typeof value === 'object' && !Array.isArray(value) ? { ...(value as Record<string, unknown>) } : {};
  const updated = setAt(object[head], rest, next);
  if (updated === undefined) delete object[head];
  else object[head] = updated;
  return object;
}
