<script>
  /**
   * Data table in a lit card: sortable columns, optional groups shown as collapsible row sections, a sticky header, and
   * an optional row menu (right-click plus a visible ⋯ button in a trailing column), and optionally columns resized by
   * dragging the edge of their header. It scrolls inside its own box both ways, so in a parent of limited height (a flex
   * column) the header stays in view and the horizontal scrollbar too.
   *
   *   <Table columns={cols} rows={people} key={(p) => p.id} label="People" />
   *
   *   <Table columns={cols} groups={teams} key={(p) => p.id} bind:sort rowMenu={menuFor} rowLabel={(p) => p.name}>
   *     {#snippet cell(person, col)}
   *       {#if col.key === 'name'}<a href="/people/{person.id}">{person.name}</a>{:else}{col.value?.(person)}{/if}
   *     {/snippet}
   *   </Table>
   *
   *   <Table columns={cols} rows={people} key={(p) => p.id} resizable bind:widths oncolumnresize={save} />
   *
   * Props:
   * - `columns`: [{ key, label, title?, value?, sortValue?, desc?, num?, center?, shrink?, header?, hideLabel?, width?,
   *     minWidth?, fixed? }]
   *     `value(row)`: the cell's text when there is no `cell` snippet. `sortValue(row)`: a comparable value; the column is
   *     sortable only with it. `desc`: the first click sorts descending (the default for `num` columns). `num`: right-
   *     aligned tabular figures. `center`: centred. `shrink`: as narrow as its content. `header`: the cell is the row's
   *     header (<th scope="row">), normally the name column. `hideLabel`: the label is for screen readers only.
   *     `title`: a longer name for the sort tooltip and the resize handle. `width`: the column's width in px until it
   *     is resized (content that doesn't fit is cut off); without one it fits its content and shares the room left.
   *     `minWidth`: how narrow a resize, or a narrow box, can make it once resized (40). `fixed`: it keeps its width (`width`, else its content's) and a
   *     resize beside it moves it instead: the handle resizes the nearest columns that aren't fixed on either side.
   * - `rows`: the rows, for a table without groups. Or
   * - `groups`: [{ key, label, rows, sub?, tone?, info? }], each a collapsible section with a header row showing its row
   *     count. `tone` puts a coloured dot before the label (any `data-tone`); `info` is InfoTip text about the group.
   * - `key(row)`: a unique id per row. It also lands on the row as `data-row`, so an app can find it again.
   * - `cell`: snippet (row, column) drawing a cell's content. Without it a cell shows `column.value(row)`.
   * - `sort` (bindable): { key, dir } with dir 1 ascending or -1 descending; null keeps the given order. Equal values
   *     keep their given order too.
   * - `collapsed` (bindable): keys of the closed groups.
   * - `selected`, `onselect(row)`: with `onselect`, rows are focusable and Enter, Space or a click selects one;
   *     `selected` is the key of the one to highlight. Leave both out when rows hold their own links and buttons.
   * - `rowMenu(row)`: context menu items for a row (see contextMenu), with a ⋯ button in a last column. `rowLabel(row)`
   *     names the row for both.
   * - `label`: the table's accessible name. `emptyGroup`: the text in an open group with no rows.
   * - `resizable`: a hairline handle between each two columns, from the header down to the bottom of the table's box:
   *     drag it, or focus it and use ←/→ (Shift for bigger steps). It moves only that edge: one of the two columns
   *     grows as much as the other shrinks (a `fixed` column between moves instead), so no other column moves. A
   *     double-click or Enter puts every column back to its own width.
   * - `widths` (bindable): { [column key]: weight }, set by resizing (or restored by the app): every column that isn't
   *     fixed, by its width in px at the time. They are proportions: the columns keep them as the table's box grows or
   *     shrinks, each down to its `minWidth` (past which the table scrolls sideways), and cut off content that doesn't
   *     fit. Until it is set, columns fit their content. `{}` puts every column back.
   * - `oncolumnresize(widths)`: called once when a drag or key press ends (or the widths are reset), to save them.
   *
   * Keyboard: the sort and group buttons are ordinary buttons. Selectable rows take Tab, Enter and Space. Shift+F10 or
   * the Menu key opens a row's menu, as does its ⋯ button. Resize handles are focusable separators (see Splitter).
   */
  import Icon from './Icon.svelte'
  import InfoTip from './InfoTip.svelte'
  import MenuButton from './menu/MenuButton.svelte'
  import Splitter from './Splitter.svelte'
  import { contextMenu } from '../lib/menu.svelte.js'
  import { announce } from '../lib/announce.js'
  import { scrollFade } from '../lib/scroll-fade.js'
  import { tooltip } from '../lib/tooltip.js'

  /**
   * @typedef {object} Column
   * @property {string} key
   * @property {string} label
   * @property {string} [title] names the column in its sort tooltip when `label` is terse
   * @property {boolean} [hideLabel]
   * @property {boolean} [header] cells are row headers (<th scope="row">)
   * @property {boolean} [num]
   * @property {boolean} [center]
   * @property {boolean} [shrink]
   * @property {boolean} [desc] sorts descending first
   * @property {(row: any) => string | number} [sortValue] makes the column sortable
   * @property {(row: any) => unknown} [value] the cell's text when there is no `cell` snippet
   * @property {number} [width] starting width in px
   * @property {number} [minWidth] the narrowest a drag makes it, in px (40)
   * @property {boolean} [fixed] keeps its width: a resize beside it moves it
   *
   * @typedef {object} Group
   * @property {string} key
   * @property {string} label
   * @property {any[]} rows
   * @property {string} [sub]
   * @property {string} [tone]
   * @property {string} [info]
   *
   * @typedef {object} Props
   * @property {Column[]} columns
   * @property {any[]} [rows]
   * @property {Group[] | null} [groups]
   * @property {(row: any) => string | number} key
   * @property {import('svelte').Snippet<[any, Column]>} [cell]
   * @property {{ key: string, dir: number } | null} [sort] bindable
   * @property {string[]} [collapsed] bindable
   * @property {string | number | null} [selected]
   * @property {(row: any) => void} [onselect]
   * @property {(row: any) => import('../lib/menu.svelte.js').MenuItem[]} [rowMenu]
   * @property {(row: any) => string} [rowLabel]
   * @property {string} [label]
   * @property {string} [emptyGroup]
   * @property {boolean} [resizable]
   * @property {Record<string, number>} [widths] bindable
   * @property {(widths: Record<string, number>) => void} [oncolumnresize]
   */
  /** @type {Props & Omit<import('svelte/elements').HTMLAttributes<HTMLDivElement>, keyof Props>} */
  let {
    columns,
    rows = [],
    groups = null,
    key,
    cell = undefined,
    sort = $bindable(null),
    collapsed = $bindable([]),
    selected = null,
    onselect = undefined,
    rowMenu = undefined,
    rowLabel = (row) => String(key(row)),
    label = undefined,
    emptyGroup = 'Nothing here.',
    resizable = false,
    widths = $bindable({}),
    oncolumnresize = undefined,
    class: className,
    ...rest
  } = $props()

  const grouped = $derived(Boolean(groups))

  // ----- column widths -----
  // The table is a grid (its rows subgrids), so each column is a track. Until a column is resized, one without a
  // `width` sizes to its content and shares the room left (as a table would); a `shrink` or `fixed` one is as wide as
  // its content. Resizing gives every column that isn't fixed a weight (`widths`): an fr track, so they keep their
  // proportions as the table's box grows or shrinks, down to their `minWidth`, past which the table scrolls sideways.
  // When no track can take the room left, an empty one after them does, so the rows still reach the edge.
  const minOf = (column) => column.minWidth ?? 40
  const trackOf = (c) => {
    if (!c.fixed && widths[c.key] != null) return `minmax(${minOf(c)}px, ${widths[c.key]}fr)`
    if (c.width != null) return `${c.width}px`
    return c.shrink || c.fixed ? 'max-content' : 'minmax(min-content, auto)'
  }
  const sized = (c) => (!c.fixed && widths[c.key] != null) || c.width != null
  const flexible = (c) => (!c.fixed && widths[c.key] != null) || (c.width == null && !c.shrink && !c.fixed)
  const tracks = $derived(
    [...columns.map(trackOf), columns.some(flexible) ? '' : 'minmax(0, 1fr)', rowMenu ? 'max-content' : ''].join(' '),
  )
  const span = $derived(columns.length + (rowMenu ? 1 : 0))

  // A handle sits on a column's right edge and moves only that edge: the nearest column on its left that isn't `fixed`
  // grows as much as the nearest one on its right shrinks, and fixed columns between them keep their width and slide
  // along, so nothing else moves. When a resize starts (or the handle takes the focus, for its value) the columns are
  // read off their headers, and the weights become their widths in px, so the drag follows the pointer exactly.
  const edges = $derived(
    columns.map((_, i) => {
      if (!resizable) return null
      const l = columns.findLastIndex((c, j) => j <= i && !c.fixed)
      const r = columns.findIndex((c, j) => j > i && !c.fixed)
      return l >= 0 && r >= 0 ? { left: columns[l], right: columns[r], l, r } : null
    }),
  )
  let start = $state(/** @type {{ base: Record<string, number>, pair: number } | null} */ (null))
  function prepare(edge, e) {
    const cells = e.currentTarget.closest('tr').children
    /** @type {Record<string, number>} */
    const base = {}
    columns.forEach((c, j) => {
      if (!c.fixed) base[c.key] = Math.round(cells[j].getBoundingClientRect().width * 10) / 10
    })
    // Already weighted: the same proportions, restated in px (nothing moves).
    if (Object.keys(widths).length) widths = base
    start = { base, pair: base[edge.left.key] + base[edge.right.key] }
  }
  const resizeTo = (edge, w) => (widths = { ...start.base, [edge.left.key]: w, [edge.right.key]: start.pair - w })
  function resetWidths() {
    widths = {}
    oncolumnresize?.(widths)
  }

  // Each edge's hairline is drawn on a whole device pixel (and a whole number of them wide): the columns' edges fall
  // between pixels, where a 1px line would be smeared over two. Kept up as the headers change size.
  /** @type {HTMLTableElement} */
  let tableEl
  /** @type {ResizeObserver | undefined} */
  let edgeObserver
  function snapEdges() {
    if (!tableEl) return
    const dpr = devicePixelRatio || 1
    tableEl.style.setProperty('--hair', `${Math.max(1, Math.round(dpr)) / dpr}px`)
    for (const handle of tableEl.querySelectorAll(':scope > thead .col-handle')) {
      const x = handle.parentElement.getBoundingClientRect().right * dpr
      handle.style.setProperty('--snap', `${(Math.round(x) - x) / dpr}px`)
    }
  }
  function observeEdge(th) {
    edgeObserver ??= new ResizeObserver(snapEdges)
    edgeObserver.observe(th)
    return () => edgeObserver.unobserve(th)
  }

  // The handles reach down to the bottom of the scroller's visible box, so a column can be resized from any row.
  let viewHeight = $state(0)
  function trackHeight(el) {
    const ro = new ResizeObserver(() => (viewHeight = el.clientHeight))
    ro.observe(el)
    return () => ro.disconnect()
  }

  const list = $derived(groups ?? [{ key: '', label: '', rows }])

  // The comparator for the sorted column, or null to keep the given order. toSorted is stable: ties keep their order.
  const compare = $derived.by(() => {
    const column = sort && columns.find((c) => c.key === sort.key && c.sortValue)
    if (!column) return null
    return (a, b) => {
      const x = column.sortValue(a)
      const y = column.sortValue(b)
      const order = typeof x === 'string' && typeof y === 'string' ? collator.compare(x, y) : x < y ? -1 : x > y ? 1 : 0
      return order * sort.dir
    }
  })
  // Text sorts the way people read it: "app2" before "app10", case and accents aside.
  const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' })
  const ordered = (items) => (compare ? items.toSorted(compare) : items)

  function sortBy(column) {
    if (sort?.key === column.key) sort = { key: column.key, dir: -sort.dir }
    else sort = { key: column.key, dir: (column.desc ?? column.num) ? -1 : 1 }
    // The new order is said once (the header's aria-sort isn't reliably read out when it changes under the focus).
    announce(`Sorted by ${(column.title ?? column.label).toLowerCase()}, ${sort.dir > 0 ? 'ascending' : 'descending'}`, { delay: 0 })
  }

  const isOpen = (group) => !collapsed.includes(group.key)
  function toggle(group) {
    collapsed = isOpen(group) ? [...collapsed, group.key] : collapsed.filter((k) => k !== group.key)
  }

  function rowKeydown(e, row) {
    if (e.target !== e.currentTarget || (e.key !== 'Enter' && e.key !== ' ')) return
    e.preventDefault()
    onselect(row)
  }

  // A no-op attachment for rows without a menu, so the markup needs no branch.
  const noMenu = () => {}
</script>

<div class={['table-card', className]} {...rest}>
  <div class="table-scroll" style:--view-h={resizable && viewHeight ? `${viewHeight}px` : undefined} {@attach scrollFade()} {@attach resizable && trackHeight}>
    <table aria-label={label} bind:this={tableEl} class:resizable style:grid-template-columns={tracks}>
      <thead>
        <tr>
          {#each columns as column, i (column.key)}
            {@const active = sort?.key === column.key && column.sortValue}
            {@const edge = edges[i]}
            <th
              scope="col"
              class:sized={sized(column)}
              {@attach resizable && observeEdge}
              class:num={column.num}
              class:center={column.center}
              class:shrink={column.shrink}
              aria-sort={active ? (sort.dir > 0 ? 'ascending' : 'descending') : undefined}
            >
              {#if column.sortValue}
                <button type="button" class="sort" {@attach tooltip(`Sort by ${(column.title ?? column.label).toLowerCase()}`)} onclick={() => sortBy(column)}>
                  <span class="label" class:sr-only={column.hideLabel}>{column.label}</span>
                  <span class="dir" class:shown={active} aria-hidden="true"><Icon name={active && sort.dir > 0 ? 'arrowUp' : 'arrowDown'} size="sm" /></span>
                </button>
              {:else}
                <span class="head" class:sr-only={column.hideLabel}>{column.label}</span>
              {/if}
              {#if edge}
                <Splitter
                  class="col-handle"
                  side="start"
                  value={widths[edge.left.key] ?? start?.base[edge.left.key] ?? 0}
                  min={minOf(edge.left)}
                  max={(start?.pair ?? Infinity) - minOf(edge.right)}
                  label="Resize the {(edge.left.title ?? edge.left.label).toLowerCase()} and {(edge.right.title ?? edge.right.label).toLowerCase()} columns"
                  onfocus={(e) => prepare(edge, e)}
                  onpointerdowncapture={(e) => prepare(edge, e)}
                  onkeydowncapture={(e) => prepare(edge, e)}
                  oninput={(w) => resizeTo(edge, w)}
                  onchange={() => oncolumnresize?.(widths)}
                  onreset={resetWidths}
                />
              {/if}
            </th>
          {/each}
          {#if rowMenu}<th scope="col" class="shrink actions"><span class="sr-only">Actions</span></th>{/if}
        </tr>
      </thead>
      {#each list as group (group.key)}
        <tbody>
          {#if grouped}
            <tr class="group-row" data-tone={group.tone}>
              <th scope="rowgroup" colspan={span}>
                <div class="group-head">
                  <button type="button" aria-expanded={isOpen(group)} onclick={() => toggle(group)}>
                    <span class="chev" class:open={isOpen(group)}><Icon name="caretRight" size="sm" /></span>
                    {#if group.tone}<span class="swatch" aria-hidden="true"></span>{/if}
                    <span class="group-label">{group.label}</span>
                    {#if group.sub}<span class="group-sub">{group.sub}</span>{/if}
                  </button>
                  {#if group.info}<InfoTip pinnable label="About {group.label}" text={group.info} />{/if}
                  <span class="group-count">{group.rows.length}</span>
                </div>
              </th>
            </tr>
          {/if}
          {#if !grouped || isOpen(group)}
            {#each ordered(group.rows) as row (key(row))}
              {@const id = key(row)}
              <tr
                data-row={id}
                class:selectable={onselect}
                class:is-selected={onselect && id === selected}
                tabindex={onselect ? 0 : undefined}
                aria-selected={onselect ? id === selected : undefined}
                onclick={onselect ? () => onselect(row) : undefined}
                onkeydown={onselect ? (e) => rowKeydown(e, row) : undefined}
                {@attach rowMenu ? contextMenu(() => rowMenu(row), rowLabel(row)) : noMenu}
              >
                {#each columns as column (column.key)}
                  <svelte:element
                    this={column.header ? 'th' : 'td'}
                    scope={column.header ? 'row' : undefined}
                    class:num={column.num}
                    class:center={column.center}
                    class:shrink={column.shrink}
                    class:row-head={column.header}
                    class:sized={sized(column)}
                  >
                    {#if cell}{@render cell(row, column)}{:else}{column.value?.(row) ?? ''}{/if}
                  </svelte:element>
                {/each}
                {#if rowMenu}<td class="shrink actions"><MenuButton items={() => rowMenu(row)} label={rowLabel(row)} /></td>{/if}
              </tr>
            {:else}
              {#if grouped}
                <tr class="empty-row"><td colspan={span} class="muted small">{emptyGroup}</td></tr>
              {/if}
            {/each}
          {/if}
        </tbody>
      {/each}
    </table>
  </div>
</div>

<style>
  /* The card is the outer box; the scroller inside it carries the fade, so the card's own edge stays solid. */
  .table-card {
    flex: 0 1 auto;
    display: flex;
    flex-direction: column;
    min-height: 0;
    overflow: clip;
    border: 1px solid transparent;
    border-radius: var(--r-lg);
    background:
      linear-gradient(var(--surface), var(--surface)) padding-box,
      var(--edge-grad);
    box-shadow: var(--edge-shadow);
  }
  /* Positioned, so visually hidden labels inside it scroll with it and cannot widen the page. scroll-padding-top keeps
     rows scrolled to from under the sticky header (36px and its hairline). */
  .table-scroll {
    position: relative;
    min-height: 0;
    overflow: auto;
    overscroll-behavior-x: contain;
    scroll-padding-top: 37px;
  }
  /* A grid whose tracks are the columns (grid-template-columns is set from them), with every section and row a
     subgrid across all of them, so a row is one box: it carries the hairline and the hover fill. At least as wide as
     its columns' content, so a narrow box scrolls sideways rather than squeezing it. */
  table {
    display: grid;
    width: 100%;
    min-width: min-content;
    font-size: 13px;
    color: var(--fg-2);
  }
  thead,
  tbody,
  tr {
    display: grid;
    grid-template-columns: subgrid;
    grid-column: 1 / -1;
  }
  tr {
    border-bottom: 1px solid var(--line);
  }
  tbody:last-child tr:last-child {
    border-bottom: 0;
  }
  th,
  td {
    padding: 8px 12px;
    text-align: left;
    align-content: center;
    font-weight: inherit;
  }
  :is(th, td):first-child {
    padding-left: 16px;
  }
  :is(th, td):last-child {
    padding-right: 16px;
  }

  /* ----- header ----- */
  thead {
    position: sticky;
    top: 0;
    z-index: var(--z-sticky);
    background: var(--surface);
  }
  thead th {
    position: relative;
    min-height: 36px;
    padding-block: 0;
    font-size: 12px;
    font-weight: var(--w-medium);
    color: var(--muted);
    white-space: nowrap;
  }
  .sort {
    all: unset;
    display: inline-flex;
    align-items: center;
    gap: var(--space-1);
    min-height: 24px;
    color: var(--muted);
    cursor: pointer;
    white-space: nowrap;
    transition: color var(--dur) var(--ease-out);
  }
  /* A header narrower than its label cuts it off. */
  .sort {
    max-width: 100%;
  }
  .label {
    min-width: 0;
    overflow: clip;
    text-overflow: ellipsis;
  }
  .head {
    display: block;
    overflow: clip;
    text-overflow: ellipsis;
  }
  .sort:hover {
    color: var(--fg-2);
  }
  .sort:focus-visible {
    border-radius: var(--r-sm);
    box-shadow: var(--ring);
  }
  th[aria-sort='ascending'] .sort,
  th[aria-sort='descending'] .sort {
    color: var(--fg);
  }
  th.num .sort {
    flex-direction: row-reverse;
  }
  /* The sort arrow's room is kept while it is hidden, so sorting by a column doesn't widen it. */
  .dir {
    display: inline-flex;
    flex: none;
    color: var(--muted);
    visibility: hidden;
  }
  .dir.shown {
    visibility: visible;
  }

  /* ----- widths ----- */
  /* A column with a set width or weight cuts off what doesn't fit in its cells. */
  .sized {
    min-width: 0;
  }
  :is(tbody th, td).sized {
    overflow: clip;
    text-overflow: ellipsis;
  }
  /* The handles are as tall as the scroller's box (a whole pixel count) and may reach a fraction of a pixel past the
     table's end; clipped to the table, they can't make it scroll (clip, unlike hidden, keeps the header sticky). */
  table.resizable {
    overflow: clip;
  }
  /* The handle straddles the edge between two columns, above the next header (it is raised over its siblings) and
     down over the rows to the bottom of the visible box, with a hairline along the edge. */
  thead :global(.col-handle) {
    position: absolute;
    top: 0;
    right: -6px;
    height: var(--view-h, 100%);
    margin: 0;
  }
  /* The resting hairline and the accent one (on hover and while dragging, over it) sit on the edge, moved onto the
     nearest device pixel (--snap, --hair: set from script). */
  thead :global(.col-handle)::before,
  thead :global(.col-handle)::after {
    left: auto;
    right: calc(50% - var(--snap, 0px));
    width: var(--hair, 1px);
    translate: none;
  }
  /* Fainter than a row's hairline: the column edges are there to find, not to divide the rows into cells. */
  thead :global(.col-handle)::before {
    content: '';
    position: absolute;
    inset-block: 0;
    background: color-mix(in srgb, var(--line) 50%, transparent);
  }
  @media (prefers-contrast: more) {
    thead :global(.col-handle)::before {
      background: var(--line);
    }
  }

  /* ----- cells ----- */
  .num {
    text-align: right;
    white-space: nowrap;
    font-family: var(--font-data);
    font-variant-numeric: tabular-nums;
  }
  .center {
    text-align: center;
  }
  .shrink {
    white-space: nowrap;
  }
  .row-head {
    color: var(--fg);
    font-weight: var(--w-medium);
    white-space: nowrap;
  }
  /* The last track, after the one left empty when every column has a width. */
  .actions {
    grid-column: -2;
  }
  td.actions {
    padding-block: 0;
  }

  /* ----- rows ----- */
  tbody tr:not(.group-row, .empty-row) {
    transition: background-color var(--dur-fast) var(--ease-out);
  }
  tbody tr:not(.group-row, .empty-row):hover {
    background: var(--fill-2);
  }
  tr.selectable {
    cursor: pointer;
  }
  tr.selectable:focus-visible {
    outline: none;
    box-shadow: inset 0 0 0 2px var(--accent);
  }
  tr.is-selected,
  tr.is-selected:hover {
    background: var(--accent-soft);
    box-shadow: inset 2px 0 0 var(--accent);
  }

  /* ----- groups ----- */
  .group-row th,
  .empty-row td {
    grid-column: 1 / -1;
  }
  .group-row th {
    padding: 0;
    background: var(--fill-1);
  }
  .group-head {
    position: relative;
    display: flex;
    align-items: center;
    gap: var(--space-1);
    padding-right: 16px;
    transition: background-color var(--dur-fast) var(--ease-out);
  }
  .group-head:hover {
    background: var(--control-2);
  }
  /* The toggle's hit area covers the whole header row; the ⓘ sits above it. */
  .group-head > button {
    all: unset;
    display: flex;
    align-items: center;
    gap: var(--space-2);
    min-width: 0;
    min-height: 24px;
    padding: 8px 12px 8px 16px;
    font-size: 13px;
    color: var(--fg);
    cursor: pointer;
    transition: color var(--dur-fast) var(--ease-out);
  }
  /* An open group's label steps back to --muted, so its rows lead; closed, it reads as --fg. */
  .group-head > button[aria-expanded='true'] {
    color: var(--muted);
  }
  .group-head > button::after {
    content: '';
    position: absolute;
    inset: 0;
  }
  .group-head > button:focus-visible::after {
    box-shadow: inset 0 0 0 2px var(--accent);
  }
  .group-head > :global(.info) {
    position: relative;
    z-index: 1;
  }
  .chev {
    display: inline-flex;
    color: var(--muted);
    rotate: 0deg;
    transition: rotate var(--dur) var(--ease-out);
  }
  .chev.open {
    rotate: 90deg;
  }
  .swatch {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: var(--tone);
  }
  .group-label {
    font-weight: var(--w-medium);
  }
  .group-sub {
    color: var(--muted);
    font-size: 12px;
  }
  .group-count {
    margin-left: auto;
    font: var(--w-medium) 11px var(--font-data);
    font-variant-numeric: tabular-nums;
    color: var(--muted);
    pointer-events: none;
  }

  @media (prefers-reduced-motion: reduce) {
    .chev {
      transition: none;
    }
  }
  @media (pointer: coarse) {
    .sort,
    .group-head > button {
      min-height: 44px;
    }
  }
</style>
