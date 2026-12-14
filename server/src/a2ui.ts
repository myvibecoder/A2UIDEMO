/**
 * Tiny, typed helpers for emitting A2UI v1.0 agent-to-renderer messages
 * against the A2UI basic catalog.
 *
 * Spec: https://a2ui.org  ·  Catalog: BASIC_CATALOG_ID below.
 */

export const A2UI_VERSION = '1.0' as const;
export const BASIC_CATALOG_ID = 'https://a2ui.org/specification/v1_0/catalogs/basic/catalog.json';

/** A flat component node: children are referenced by id, never nested inline. */
export type Component = {id: string; component: string} & Record<string, unknown>;

export type A2uiMessage =
  | {version: '1.0'; createSurface: {surfaceId: string; catalogId: string; components?: Component[]; dataModel?: Record<string, unknown>}}
  | {version: '1.0'; updateComponents: {surfaceId: string; components: Component[]}}
  | {version: '1.0'; updateDataModel: {surfaceId: string; path?: string; value: unknown}}
  | {version: '1.0'; deleteSurface: {surfaceId: string}};

// ---------- messages ----------

export const createSurface = (surfaceId: string, components: Component[], dataModel: Record<string, unknown> = {}): A2uiMessage => ({
  version: A2UI_VERSION,
  createSurface: {surfaceId, catalogId: BASIC_CATALOG_ID, components, dataModel},
});

export const updateComponents = (surfaceId: string, components: Component[]): A2uiMessage => ({
  version: A2UI_VERSION,
  updateComponents: {surfaceId, components},
});

export const updateDataModel = (surfaceId: string, path: string, value: unknown): A2uiMessage => ({
  version: A2UI_VERSION,
  updateDataModel: {surfaceId, path, value},
});

// ---------- dynamic values ----------

/** Bind to the data model. Relative paths ("price") resolve against a list template item. */
export const bind = (path: string) => ({'@path': path});
export const fmt = (template: string) => ({'@call': 'formatString', args: {value: template}});
export const money = (path: string, currency = 'USD') => ({
  '@call': 'formatCurrency',
  args: {value: bind(path), currency, decimals: 0},
});

/** A button action that is sent back to the agent as an event. */
export const event = (name: string, context: Record<string, unknown> = {}) => ({event: {name, context}});

// ---------- components (basic catalog) ----------

type Opts = Record<string, unknown>;

export const text = (id: string, value: unknown, opts: Opts = {}): Component => ({id, component: 'Text', text: value, ...opts});
export const caption = (id: string, value: unknown, opts: Opts = {}) => text(id, value, {variant: 'caption', ...opts});
export const icon = (id: string, name: string, opts: Opts = {}): Component => ({id, component: 'Icon', name, ...opts});
export const image = (id: string, url: unknown, opts: Opts = {}): Component => ({id, component: 'Image', url, fit: 'cover', ...opts});
export const row = (id: string, children: string[] | {path: string; componentId: string}, opts: Opts = {}): Component => ({id, component: 'Row', children, ...opts});
export const column = (id: string, children: string[] | {path: string; componentId: string}, opts: Opts = {}): Component => ({id, component: 'Column', children, ...opts});
export const list = (id: string, path: string, componentId: string, opts: Opts = {}): Component => ({id, component: 'List', children: {path, componentId}, ...opts});
export const card = (id: string, child: string, opts: Opts = {}): Component => ({id, component: 'Card', child, ...opts});
export const divider = (id: string): Component => ({id, component: 'Divider'});
export const tabs = (id: string, items: Array<{title: string; child: string}>): Component => ({id, component: 'Tabs', tabs: items});
export const textField = (id: string, label: string, path: string, opts: Opts = {}): Component => ({id, component: 'TextField', label, value: bind(path), ...opts});
export const dateInput = (id: string, label: string, path: string, opts: Opts = {}): Component => ({id, component: 'DateTimeInput', label, value: bind(path), enableDate: true, ...opts});
export const slider = (id: string, label: string, path: string, min: number, max: number): Component => ({id, component: 'Slider', label, value: bind(path), min, max, steps: max - min});

/** Button + its Text label, returned as two components. */
export function button(id: string, label: unknown, action: unknown, variant: 'default' | 'primary' | 'borderless' = 'default'): Component[] {
  return [
    {id, component: 'Button', child: `${id}_label`, action, variant},
    text(`${id}_label`, label),
  ];
}
