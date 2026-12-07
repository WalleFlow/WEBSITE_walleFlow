'use client';

import { ArrowDown, ArrowUp, Plus, X } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { PhoneInput } from '@/components/admin/PhoneInput';
import { adminMessages, fmt } from '@/lib/admin/messages';
import { emptyValue, getAt, setAt, type FieldNode, type Path } from '@/lib/admin/schema-describe';
import { cn } from '@/lib/cn';

const { fields, common, validation } = { ...adminMessages, validation: adminMessages.common.validation };
const labels: Record<string, string> = fields.labels;
const optionLabels: Record<string, string> = { ...fields.routes, ...fields.enums };

export interface SchemaColumn {
  key: string;
  label: string;
}

export interface SchemaFieldsProps {
  node: FieldNode;
  columns: SchemaColumn[];
  values: Record<string, unknown>;
  onChange: (next: Record<string, unknown>) => void;
  /** `${column}.${path}` → zod issue code. */
  errors?: Record<string, string>;
  /** Hints keyed by path with array indices as `*`, e.g. `tracking.gtm.id`. */
  hints?: Record<string, string>;
  idPrefix: string;
}

function humanize(key: string): string {
  return labels[key] ?? key.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, (c) => c.toUpperCase());
}

function hintKey(path: Path): string {
  return path.map((p) => (typeof p === 'number' ? '*' : p)).join('.');
}

function domId(prefix: string, column: string, path: Path): string {
  return `${prefix}-${column}-${path.join('-')}`.replace(/[^A-Za-z0-9_-]/g, '_');
}

/**
 * Form fields generated from a zod schema description, one input per column (EN | ES side
 * by side, or a single column). Arrays add/remove/reorder items in every column at once so
 * both languages keep the same structure.
 */
export function SchemaFields(props: SchemaFieldsProps) {
  return <NodeView {...props} path={[]} name={null} depth={0} />;
}

interface NodeViewProps extends SchemaFieldsProps {
  path: Path;
  name: string | null;
  depth: number;
}

function updateAll(props: NodeViewProps, transform: (current: unknown, column: string) => unknown) {
  const next: Record<string, unknown> = {};
  for (const column of props.columns) {
    next[column.key] = setAt(props.values[column.key], props.path, transform(getAt(props.values[column.key], props.path), column.key));
  }
  props.onChange(next);
}

function NodeView(props: NodeViewProps) {
  const { node, path, name, depth } = props;
  const label = name === null ? '' : typeof name === 'string' ? name : '';

  if (node.kind === 'object') {
    // A titled container holding a single group (e.g. the "Correos" card holding `emails`):
    // render the group's fields directly instead of repeating the title as a legend.
    const only = node.fields.length === 1 ? node.fields[0] : undefined;
    if (name === null && only && only[1].kind === 'object') {
      return <NodeView {...props} node={only[1]} path={[...path, only[0]]} name={null} depth={depth + 1} />;
    }
    const children = node.fields.map(([key, child]) => (
      <NodeView key={key} {...props} node={child} path={[...path, key]} name={humanize(key)} depth={depth + 1} />
    ));
    if (name === null) return <div className="flex flex-col gap-5">{children}</div>;
    return (
      <fieldset className={cn('flex min-w-0 flex-col gap-4 rounded-[12px] border border-forest/10 p-4', depth > 2 ? 'bg-white' : 'bg-cream/40')}>
        <legend className="px-1 text-[0.8125rem] font-bold text-forest">{label}</legend>
        {children}
      </fieldset>
    );
  }

  if (node.kind === 'optional') {
    if (node.inner.kind === 'string') return <LeafRow {...props} node={node.inner} optional />;
    const first = props.columns[0]?.key ?? '';
    const present = getAt(props.values[first], path) !== undefined;
    const toggleId = domId(props.idPrefix, 'opt', path);
    return (
      <div className="flex flex-col gap-3">
        <label htmlFor={toggleId} className="flex cursor-pointer items-center gap-2 text-[0.8125rem] font-bold">
          <input
            id={toggleId}
            type="checkbox"
            className="size-4 accent-forest"
            checked={present}
            onChange={(e) => updateAll(props, () => (e.target.checked ? emptyValue(node.inner) : undefined))}
          />
          {fmt('{include}: {label}', { include: fields.include, label })}
        </label>
        {present ? <NodeView {...props} node={node.inner} /> : null}
      </div>
    );
  }

  if (node.kind === 'array') return <ArrayView {...props} node={node} />;
  return <LeafRow {...props} />;
}

function ArrayView(props: NodeViewProps & { node: Extract<FieldNode, { kind: 'array' }> }) {
  const { node, path, columns, values } = props;
  const lengths = columns.map((c) => {
    const v = getAt(values[c.key], path);
    return Array.isArray(v) ? v.length : 0;
  });
  const count = Math.max(0, ...lengths);
  const fixed = node.min !== undefined && node.min === node.max;
  const canAdd = !fixed && (node.max === undefined || count < node.max);
  const canRemove = !fixed && count > (node.min ?? 0);

  const mutate = (fn: (items: unknown[]) => unknown[]) =>
    updateAll(props, (current) => {
      const items = Array.isArray(current) ? [...current] : [];
      while (items.length < count) items.push(emptyValue(node.element));
      return fn(items);
    });

  const isLeaf = node.element.kind !== 'object' && node.element.kind !== 'array';

  return (
    <fieldset className="flex min-w-0 flex-col gap-3 rounded-[12px] border border-forest/10 bg-cream/40 p-4">
      <legend className="px-1 text-[0.8125rem] font-bold text-forest">{props.name}</legend>
      {Array.from({ length: count }, (_, index) => {
        const itemLabel = fmt(fields.item, { n: index + 1 });
        const controls = (
          <div className="flex gap-1">
            {!fixed ? (
              <>
                <IconButton label={`${common.moveUp} · ${itemLabel}`} disabled={index === 0} onClick={() => mutate((items) => swap(items, index, index - 1))}>
                  <ArrowUp className="size-3.5" />
                </IconButton>
                <IconButton label={`${common.moveDown} · ${itemLabel}`} disabled={index === count - 1} onClick={() => mutate((items) => swap(items, index, index + 1))}>
                  <ArrowDown className="size-3.5" />
                </IconButton>
              </>
            ) : null}
            {canRemove ? (
              <IconButton label={`${fields.removeItem} · ${itemLabel}`} onClick={() => mutate((items) => items.filter((_, i) => i !== index))}>
                <X className="size-3.5" />
              </IconButton>
            ) : null}
          </div>
        );
        return (
          <div key={index} className="rounded-[10px] border border-forest/10 bg-white p-3">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-[0.75rem] font-bold text-muted">{itemLabel}</span>
              {controls}
            </div>
            {isLeaf ? (
              <LeafRow {...props} node={node.element} path={[...path, index]} name={itemLabel} hideLabel />
            ) : (
              <NodeView {...props} node={node.element} path={[...path, index]} name={null} depth={props.depth + 1} />
            )}
          </div>
        );
      })}
      {canAdd ? (
        <div>
          <Button variant="secondary" size="sm" onClick={() => mutate((items) => [...items, emptyValue(node.element)])}>
            <Plus aria-hidden className="size-3.5" />
            {fields.addItem}
          </Button>
        </div>
      ) : null}
    </fieldset>
  );
}

function swap(items: unknown[], a: number, b: number): unknown[] {
  const next = [...items];
  const tmp = next[a];
  next[a] = next[b];
  next[b] = tmp;
  return next;
}

function IconButton({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className="inline-flex size-7 items-center justify-center rounded-[7px] border border-forest/15 bg-white text-ink transition-colors hover:bg-mist disabled:opacity-35"
    >
      {children}
    </button>
  );
}

function errorText(code: string | undefined): string | undefined {
  if (!code) return undefined;
  const map: Record<string, string> = validation;
  return map[code] ?? validation.custom;
}

function LeafRow(props: NodeViewProps & { optional?: boolean; hideLabel?: boolean }) {
  const { node, path, columns, values, idPrefix, errors, hints, optional, hideLabel } = props;
  const label = props.name ?? '';
  const hint = hints?.[hintKey(path)];
  const multiline = node.kind === 'string' && (node.max ?? 0) > 160;
  const single = columns.length === 1;
  const hintId = domId(idPrefix, 'hint', path);

  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      {!hideLabel && !(single && node.kind === 'boolean') ? (
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-[0.8125rem] font-bold text-ink" id={domId(idPrefix, 'label', path)}>
            {label}
            {optional ? <span className="ml-1.5 font-normal text-muted">({common.optional})</span> : null}
          </span>
        </div>
      ) : null}
      <div className={cn('grid gap-3', single ? 'grid-cols-1' : 'md:grid-cols-2')}>
        {columns.map((column) => {
          const id = domId(idPrefix, column.key, path);
          const value = getAt(values[column.key], path);
          const error = errorText(errors?.[`${column.key}.${path.join('.')}`]);
          const set = (next: unknown) => {
            props.onChange({ ...values, [column.key]: setAt(values[column.key], path, next) });
          };
          const aria = {
            'aria-label': single ? label : `${label} (${column.label})`,
            'aria-invalid': error ? true : undefined,
            'aria-describedby': error ? `${id}-error` : hint ? hintId : undefined,
          } as const;
          let control: ReactNode = null;
          if (node.kind === 'boolean') {
            control = (
              <label htmlFor={id} className="flex h-10 cursor-pointer items-center gap-2 text-[0.875rem]">
                <input id={id} type="checkbox" className="size-4 accent-forest" checked={value === true} onChange={(e) => set(e.target.checked)} aria-label={aria['aria-label']} />
                {single ? label : column.label}
              </label>
            );
          } else if (node.kind === 'enum') {
            control = (
              <Select id={id} value={typeof value === 'string' ? value : ''} onChange={(e) => set(e.target.value)} {...aria}>
                {node.options.map((option) => (
                  <option key={option} value={option}>
                    {optionLabels[option] ?? option}
                  </option>
                ))}
              </Select>
            );
          } else if (node.kind === 'number') {
            control = <Input id={id} type="number" value={typeof value === 'number' ? value : 0} onChange={(e) => set(Number(e.target.value))} {...aria} />;
          } else if (node.kind === 'string') {
            const text = typeof value === 'string' ? value : '';
            const onText = (raw: string) => set(optional && raw === '' ? undefined : raw);
            const type = node.format === 'email' ? 'email' : node.format === 'url' ? 'url' : 'text';
            control = node.format === 'e164' ? (
              <PhoneInput id={id} value={text} onChange={onText} countryLabel={common.phoneCountry} {...aria} />
            ) : multiline ? (
              <Textarea id={id} value={text} maxLength={node.max} rows={text.length > 240 ? 5 : 3} onChange={(e) => onText(e.target.value)} {...aria} />
            ) : (
              <Input id={id} type={type} value={text} maxLength={node.max} onChange={(e) => onText(e.target.value)} {...aria} />
            );
          } else {
            control = <p className="text-[0.8125rem] text-muted">{common.none}</p>;
          }
          const max = node.kind === 'string' ? node.max : undefined;
          const length = typeof value === 'string' ? value.length : 0;
          return (
            <div key={column.key} className="flex min-w-0 flex-col gap-1">
              {!single && node.kind !== 'boolean' ? (
                <span className="text-[0.6875rem] font-bold tracking-[0.06em] text-muted" aria-hidden>
                  {column.label}
                  {max ? <span className="float-right font-normal tabular-nums">{fmt(common.characters, { count: length, max })}</span> : null}
                </span>
              ) : null}
              {control}
              {error ? (
                <p id={`${id}-error`} className="admin-error text-[0.8125rem] font-bold">
                  {error}
                </p>
              ) : null}
            </div>
          );
        })}
      </div>
      {hint ? (
        <p id={hintId} className="text-[0.8125rem] text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
