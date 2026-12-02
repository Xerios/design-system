<script>
  /**
   * One applied filter as a joined pill (Linear's filter chips): the field it looks at, the condition, the value and a ✕,
   * split by hairlines. The condition is a select of the others; the value opens a panel under it with whatever edits
   * it (an OptionList, a calendar…); the ✕ removes the filter. FilterBar draws these from data; use one directly for a
   * filter row of your own.
   *
   *   <FilterChip field={{ label: 'Status', icon: 'circleDashed' }} operator="is" operators={['is', 'is not']}
   *     onoperator={(op) => (f.op = op)} onremove={() => remove(f)}>
   *     {#snippet value()}<Icon name="checkCircle" size="sm" />Done{/snippet}
   *     {#snippet panel({ close })}<OptionList bind:value={f.value} options={STATUSES} label="Status" />{/snippet}
   *   </FilterChip>
   *
   * field: { label, icon?, tone? } (an Icon name; `tone` colours it through [data-tone], as OptionList's options).
   * operator: the condition shown ("is", "after", "is above"), muted between the field and the value. operators: the
   * conditions it can switch to; with more than one the condition is a select whose list opens over the chip, the
   * chosen condition on top of its own text (where the browser supports appearance: base-select; elsewhere the native
   * list), else plain text. onoperator(op).
   * implicit: a condition the chip leaves unsaid (off by default): while it is the operator there is no condition
   * segment ("Easy apply | ✕" rather than "Easy apply | only | ✕"), and a press on the field's name opens the list of
   * conditions; any other shows as usual ("Easy apply | excluded | ✕"). onremove(): the ✕ (removeLabel names it, default "Remove filter").
   * open (bindable): whether the value's panel is open. onclose(): after the panel closes, however it closed.
   * value: snippet drawing the value on its button. panel: snippet ({ close }) drawing the editor in the panel; close()
   * closes it and puts the focus back on the value. Without an operator or a value the chip leaves that part out
   * (a filter that is on or off: "Easy apply | only | ✕").
   * focus(part?): puts the focus on the value button (else the condition, else the ✕), or with 'chip' on the chip itself.
   * The chip itself takes the focus too, from Tab or a press on a part that isn't a control (the field's name), and is
   * ringed while it has it. Keyboard: on the chip, Enter opens the condition's list (or, with no condition to choose,
   * the value's panel). Delete or Backspace removes the filter (onremove) from anywhere on it: the chip, the condition
   * (on the field's name while it is unsaid, where a press opens the list rather than selecting the chip), the value or
   * the ✕; not from an open condition list or the value's panel. After the chip, the condition, the value and the ✕
   * are in the tab order. On the condition, Enter, Space or the arrows
   * open its list, as on any select. On the value, Enter, Space or ArrowDown opens the panel; Esc in it closes it, and
   * Tab past its last control closes it and moves on. The group is named by its parts ("Status is Done").
   * Other attributes (class…) and attachments go to the group.
   */
  import { tick } from 'svelte'
  import Icon from '../Icon.svelte'
  import AnchoredPanel from '../AnchoredPanel.svelte'
  import { tooltip } from '../../lib/tooltip.js'
  import { composing } from '../../lib/dom.js'
  import ConditionSelect from './ConditionSelect.svelte'

  /**
   * @typedef {object} Props
   * @property {{ label: string, icon?: string, tone?: string }} field
   * @property {string} [operator]
   * @property {string[]} [operators]
   * @property {string} [implicit]
   * @property {(op: string) => void} [onoperator]
   * @property {() => void} onremove
   * @property {string} [removeLabel]
   * @property {boolean} [open] bindable
   * @property {() => void} [onclose]
   * @property {import('svelte').Snippet} [value]
   * @property {import('svelte').Snippet<[{ close: () => void }]>} [panel]
   */
  /** @type {Props & Omit<import('svelte/elements').HTMLAttributes<HTMLDivElement>, keyof Props>} */
  let {
    field,
    operator,
    operators = [],
    implicit,
    onoperator,
    onremove,
    removeLabel = 'Remove filter',
    open = $bindable(false),
    onclose,
    value,
    panel,
    class: className,
    ...rest
  } = $props()

  const uid = $props.id()
  /** @type {HTMLButtonElement | undefined} */
  let valueButton = $state()
  /** @type {ConditionSelect | undefined} */
  let opSelect = $state()
  /** @type {HTMLButtonElement | undefined} */
  let removeButton = $state()
  /** @type {HTMLDivElement | undefined} */
  let root = $state()
  const choosable = $derived(operators.length > 1)
  /** The condition left unsaid: no segment of its own. */
  const unsaid = $derived(!!operator && operator === implicit)

  /** @param {'chip'} [part] */
  export function focus(part) {
    if (part === 'chip') root?.focus()
    else (valueButton ?? opSelect ?? removeButton)?.focus()
  }

  /** Whether a key comes from inside an open condition list (its options have the keys then). @param {EventTarget | null} target */
  function inOpenList(target) {
    try {
      return !!(/** @type {Element} */ (target)?.closest?.('select')?.matches(':open'))
    } catch {
      return false
    }
  }

  /** Keys on the chip: Delete or Backspace from anywhere on it (the chip, its condition, value or ✕) removes the filter;
   *  Enter on the chip itself opens it. @param {KeyboardEvent} e */
  function onChipKey(e) {
    if (e.ctrlKey || e.metaKey || e.altKey || composing(e) || e.defaultPrevented) return
    if (e.key === 'Delete' || e.key === 'Backspace') {
      if (inOpenList(e.target)) return
      onremove()
    } else if (e.key === 'Enter' && e.target === e.currentTarget) {
      if (opSelect) opSelect.open()
      else if (panel && valueButton) open = true
      else return
    } else return
    e.preventDefault()
  }

  /** @param {boolean} refocus */
  function close(refocus) {
    if (!open) return
    open = false
    if (refocus) valueButton?.focus()
    onclose?.()
  }

  /** A condition picked. Moving to or from the unsaid one swaps the select for another (over the name, or a segment of
   *  its own), so the focus follows it to the new one. @param {string} op */
  async function pickOperator(op) {
    const was = unsaid
    onoperator?.(op)
    await tick()
    if (unsaid !== was && !root?.contains(document.activeElement)) opSelect?.focus()
  }

  /** @param {KeyboardEvent} e */
  function onValueKey(e) {
    if (e.key === 'ArrowDown' && !open && panel) {
      e.preventDefault()
      open = true
    }
  }
</script>

<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<!-- Focusable on purpose: the chip is one thing to act on as a whole (Enter, Delete), named by its parts. -->
<div
  bind:this={root}
  class={['filter-chip', className]}
  role="group"
  tabindex="0"
  aria-keyshortcuts="Enter Delete Backspace"
  aria-labelledby={[`${uid}-name`, operator && !unsaid && `${uid}-op`, value && `${uid}-value`].filter(Boolean).join(' ')}
  {...rest}
  onkeydown={onChipKey}
>
  <span class="seg field" class:covered={unsaid && choosable} id="{uid}-field">
    {#if field.icon}<span class="field-icon" data-tone={field.tone}><Icon name={field.icon} size="sm" /></span>{/if}
    <span class="name" id="{uid}-name">{field.label}</span>
    {#if unsaid && choosable}
      <ConditionSelect
        bind:this={opSelect}
        cover
        label="{field.label} condition"
        value={operator}
        options={operators}
        onchange={pickOperator}
      />
    {/if}
  </span>
  {#if operator && !unsaid && choosable}
    <ConditionSelect
      bind:this={opSelect}
      id="{uid}-op"
      label="{field.label} condition"
      value={operator}
      options={operators}
      onchange={pickOperator}
    />
  {:else if operator && !unsaid}
    <span class="seg op" id="{uid}-op">{operator}</span>
  {/if}
  {#if value}
    <button
      bind:this={valueButton}
      type="button"
      class="seg value"
      id="{uid}-value"
      aria-haspopup={panel ? 'dialog' : undefined}
      aria-expanded={panel ? open : undefined}
      disabled={!panel}
      onclick={() => (open ? close(true) : (open = true))}
      onkeydown={onValueKey}><span class="value-text">{@render value()}</span></button
    >
  {/if}
  <button bind:this={removeButton} type="button" class="seg remove" aria-label={removeLabel} {@attach tooltip(removeLabel)} onclick={onremove}>
    <Icon name="x" size="sm" />
  </button>
</div>

{#if open && panel && valueButton}
  <AnchoredPanel anchor={valueButton} label={field.label} onclose={close}>
    {@render panel({ close: () => close(true) })}
  </AnchoredPanel>
{/if}

<style>
  /* Segments on one light control fill, split by hairlines that run the pill's full height. */
  /* Chrome, not content: its field name and condition are plain spans, which base.css doesn't cover. */
  .filter-chip {
    user-select: none;
    display: inline-flex;
    align-items: stretch;
    flex: none;
    max-width: 100%;
    min-height: 26px;
    border-radius: var(--r-sm);
    background: var(--control-2);
    font: var(--w-medium) 12px/14px var(--font-body);
    white-space: nowrap;
  }
  /* The chip itself, focused (by Tab or a press on its name): ringed as a focused control is, whichever way it got the
     focus, since Enter and Delete then act on it. */
  /* While the focus is on one of its parts (however it got there: a press leaves no focus ring on the part), or its
     condition's list or its value's panel is open, a fainter ring (--accent-line) marks the chip as the one being
     changed, and the one Delete would remove. :where keeps it under the focus ring's specificity, which wins if both
     apply. */
  .filter-chip:focus-within,
  .filter-chip:has(:where(.value[aria-expanded='true'])) {
    outline: 2px solid var(--accent-line);
    outline-offset: 2px;
  }
  /* A rule of its own: a browser without :open drops the whole rule. */
  .filter-chip:has(:where(:global(.condition-select:open))) {
    outline: 2px solid var(--accent-line);
    outline-offset: 2px;
  }
  .filter-chip:focus {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
  }
  /* Every part keeps its width but the value, which gives way when the chip is short of room (an ellipsis). */
  .seg {
    flex: none;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-width: 0;
    padding: 0 var(--space-2);
    border: 0;
    border-radius: 0;
    background: none;
    color: var(--fg);
    font: inherit;
    transition:
      background-color var(--dur) var(--ease-out),
      color var(--dur) var(--ease-out);
  }
  /* The condition (ConditionSelect) is a segment of its own, drawn there. */
  .seg + .seg,
  .seg + :global(.condition-select),
  :global(.condition-select) + .seg {
    border-inline-start: 1px solid var(--line);
  }
  .seg:first-child {
    border-start-start-radius: inherit;
    border-end-start-radius: inherit;
  }
  .seg:last-child {
    border-start-end-radius: inherit;
    border-end-end-radius: inherit;
  }
  .field-icon {
    display: inline-flex;
    color: var(--muted);
  }
  .field-icon[data-tone] {
    color: var(--tone);
  }
  /* The condition, a step back (--fg-2) between the field and the value it joins (they lead), as ConditionSelect draws it. */
  .op {
    color: var(--fg-2);
  }
  /* The field's name with the condition's select laid over it (ConditionSelect's cover): the segment shows its states. */
  .field.covered {
    position: relative;
    cursor: pointer;
  }
  .field.covered:has(:global(.condition-select:hover)) {
    background: var(--control-3);
  }
  .field.covered:has(:global(.condition-select:active)) {
    background: var(--control-4);
  }
  /* A rule of its own: a browser without :open drops the whole rule. */
  .field.covered:has(:global(.condition-select:open)) {
    background: var(--control-4);
  }
  .field.covered:has(:global(.condition-select:focus-visible)) {
    outline: 2px solid var(--accent);
    outline-offset: -2px;
  }
  /* clip, not hidden: an element with overflow: hidden is a scroll container, which Chrome may put on a layer of its own
     while the pointer is over it, redrawing its text with other smoothing (the text seems to shift as it is hovered). */
  .value {
    flex: 0 1 auto;
    max-width: 280px;
    overflow: clip;
    color: var(--fg);
  }
  /* A block, so plain text gets its ellipsis; richer content (an inline-flex summary) fits itself in with max-width. */
  .value-text {
    display: block;
    min-width: 0;
    overflow: clip;
    text-overflow: ellipsis;
  }
  /* An icon may brighten as it is hovered (no text to shift). */
  .remove:hover,
  .remove:active {
    color: var(--fg);
  }
  .remove {
    justify-content: center;
    min-width: 26px;
    padding: 0;
    color: var(--muted);
  }
  button.seg {
    cursor: pointer;
  }
  button.seg:hover:not(:disabled) {
    background: var(--control-3);
  }
  button.seg:active:not(:disabled),
  button.seg[aria-expanded='true'] {
    background: var(--control-4);
  }
  .value:disabled {
    cursor: default;
  }
  /* Inside the pill, so the next segment doesn't cover the ring. */
  button.seg:focus-visible {
    outline-offset: -2px;
  }

  @media (forced-colors: active) {
    .filter-chip {
      outline: 1px solid CanvasText;
      outline-offset: -1px;
    }
    .seg + .seg,
    .seg + :global(.condition-select),
    :global(.condition-select) + .seg {
      border-color: CanvasText;
    }
  }
</style>
