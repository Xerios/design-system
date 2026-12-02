<script>
  /**
   * A span between two of a given list of dates, picked from that list: a compact range picker for when only some
   * days or moments can be chosen, at irregular times (say, when a job ran). No calendar and no typing.
   *
   *   <DateRangeSelect bind:value={span} dates={runs} id="runs" label="Runs" />
   *
   * value (bindable): [from, to], each one of `dates`, from ≤ to (equal for one date); ['', ''] for none.
   * dates: ISO days ('2026-11-18') or ISO moments ('2026-11-18T14:30:00Z'), in any order; they are ordered as text, so
   * keep to one form and one offset. The list shows them newest first with the month's short name ('18 Nov', the year
   * when it isn't this year), under a heading per month when they span more than one (monthRuns in lib/dates.js),
   * moments with the time in the user's time zone. The button shows the span as briefly as it can be said
   * (formatSpan in lib/dates.js): '3–18 Nov' in one month, '28 Oct – 3 Nov' across months, '14:30–16:00 18 Nov' on one
   * day; a moment's time only where the day alone is ambiguous (both ends on the same day, or another date on that
   * end's day). The year shows once, at the end, when both ends are in the same past year; not at all when it is this
   * year; on both ends when they differ.
   * shortcuts: ready-made spans above the list, [{ label, range(dates) }], range given the dates oldest first and
   * returning [from, to], or null to show it disabled. Default: Most recent, Last 3, This month (dateListShortcuts in
   * lib/dates.js); [] for none. One press sets it and closes.
   * placeholder: the button's text with no value. error, info, note, hideLabel, disabled: as Select's.
   * The button opens a panel with the shortcuts and the list. The first press in the list starts a new span, the second
   * ends it (either way round; the same date again picks it alone) and closes; the dates between are tinted as the
   * pointer or the keyboard moves. Closing before the second press keeps the old span. A hint at the top of the panel says which
   * press is next, read out as it changes.
   * Keyboard: ArrowDown, ArrowUp, Enter or Space on the button opens the panel with the focus on the list. In the list,
   * ArrowUp / ArrowDown move a date, PageUp / PageDown ten, Home / End to the newest / oldest, Enter or Space picks.
   * Esc closes; Tab and Shift+Tab move between the shortcuts and the list, and close the panel past either end.
   * Other attributes and attachments go to the button.
   */
  import { tick } from 'svelte'
  import Icon from '../Icon.svelte'
  import FieldLabel from './FieldLabel.svelte'
  import RangeShortcuts from './RangeShortcuts.svelte'
  import { invalid } from '../../lib/invalid.js'
  import { editedError } from '../../lib/edited-error.svelte.js'
  import { topLayer, pressedOutside } from '../../lib/dom.js'
  import { pop } from '../../lib/motion.js'
  import { reveal } from '../../lib/reveal.js'
  import DashOutline from '../DashOutline.svelte'
  import { compare, dateListShortcuts, dayOf, formatShort, formatSpan, monthRuns } from '../../lib/dates.js'

  /**
   * @typedef {object} Props
   * @property {[string, string]} [value] bindable
   * @property {string[]} dates
   * @property {string} id
   * @property {string} label
   * @property {{ label: string, range: (dates: string[]) => [string, string] | null }[]} [shortcuts]
   * @property {string} [placeholder]
   * @property {boolean} [hideLabel]
   * @property {string} [error]
   * @property {string} [info]
   * @property {string} [note] dimmed text after the label, e.g. '(optional)'
   * @property {boolean} [disabled]
   */
  /** @type {Props & Omit<import('svelte/elements').HTMLButtonAttributes, keyof Props>} */
  let {
    value = $bindable(['', '']),
    dates,
    id,
    label,
    shortcuts = dateListShortcuts(),
    placeholder = 'Choose dates',
    hideLabel = false,
    error = '',
    info = '',
    note = '',
    disabled = false,
    class: className,
    ...rest
  } = $props()

  const uid = $props.id()
  const anchor = `--date-list-${uid}`
  // The app's message goes once the value is changed (see lib/edited-error.svelte.js).
  const appError = editedError(() => error, () => value)
  /** @type {HTMLButtonElement | undefined} */
  let button = $state()
  /** @type {HTMLDivElement | undefined} */
  let sheet = $state()
  /** @type {HTMLUListElement | undefined} */
  let list = $state()
  let open = $state(false)
  /** The index in `newest` that holds the keyboard. */
  let active = $state(0)
  /** The first date of a span being chosen, until the second press. */
  let first = $state(/** @type {string | null} */ (null))
  /** The date under the pointer or the keyboard while choosing the second. */
  let pointed = $state(/** @type {string | null} */ (null))

  const oldest = $derived([...new Set(dates)].toSorted(compare))
  const newest = $derived(oldest.toReversed())
  /** The list's months, newest first; headed only when there is more than one. */
  const months = $derived(monthRuns(newest))
  const presets = $derived(shortcuts.map(({ label: name, range }) => ({ label: name, range: range(oldest) })))
  /** The span drawn in the list: the one being chosen, else the value. */
  const span = $derived(
    /** @type {[string, string] | null} */ (first ? [first, pointed ?? first].toSorted(compare) : value[0] && value[1] ? [value[0], value[1]] : null),
  )
  /** How many dates fall on each (local) day. */
  const perDay = $derived(oldest.reduce((counts, when) => counts.set(dayOf(when), (counts.get(dayOf(when)) ?? 0) + 1), new Map()))
  /** The value for reading ('3–18 Nov', '14:30–16:00 18 Nov'; formatSpan in lib/dates.js): an end's time only where
   *  the day alone doesn't tell it apart (both ends on one day, or another date on its day). */
  const shown = $derived(
    value[0] && value[1]
      ? formatSpan(value[0], value[1], { time: (end) => (dayOf(value[0]) === dayOf(value[1]) && value[0] !== value[1]) || perDay.get(dayOf(end)) > 1 })
      : '',
  )
  const empty = $derived(!newest.length)

  // Whether the keyboard is moving through the list (its row then shows the keyed ring, css/atoms.css); the pointer
  // moving over the list turns it off.
  let keyboard = $state(false)
  // The pointer is over the list but not on an option (a heading, a separator, the padding): no row is lit there, as
  // the last one it was on would look as if it were still under it. The keyboard's row is kept, and lit again by the
  // next key or the pointer coming back onto a row.
  let offRow = $state(false)
  const lit = $derived(keyboard || !offRow)
  const overList = (/** @type {PointerEvent} */ e) => {
    keyboard = false
    offRow = !(/** @type {Element} */ (e.target).closest('[role="option"]'))
  }

  async function show(byKeyboard = false) {
    if (disabled || empty) return
    keyboard = byKeyboard
    offRow = false
    first = null
    pointed = null
    active = Math.max(0, newest.indexOf(value[1]))
    open = true
    await tick()
    const el = /** @type {HTMLElement | null | undefined} */ (list?.querySelector(`[data-i="${active}"]`))
    if (list && el) list.scrollTop = el.offsetTop - (list.clientHeight - el.offsetHeight) / 2
    list?.focus()
  }
  /** Closes the panel; with refocus, the focus goes back on the button (at once, so a Tab moves on from there). */
  function close(refocus = true) {
    open = false
    if (refocus) button?.focus()
  }

  /** @param {[string, string]} range */
  function choose(range) {
    value = range
    first = null
    close()
  }
  /** @param {string} day */
  function pick(day) {
    if (!first) {
      first = day
      pointed = day
      return
    }
    choose(/** @type {[string, string]} */ ([first, day].toSorted(compare)))
  }

  /**
   * Attachment on the span's band: lays it behind the rows from the span's later end (on top, newest first) to its
   * earlier one, measured, since a month's heading can sit between them. Runs again whenever the span changes.
   * @param {[string, string] | null} _span @param {string | null} _first
   */
  const band = (_span, _first) => (/** @type {HTMLElement} */ node) => {
    // After the rows have taken their new classes (they come after the band, so they update after it).
    tick().then(() => {
      const top = /** @type {HTMLElement | null} */ (list?.querySelector('.span-top'))
      const bottom = /** @type {HTMLElement | null} */ (list?.querySelector('.span-bottom'))
      node.hidden = !top || !bottom
      if (!top || !bottom) return
      node.style.top = `${top.offsetTop}px`
      node.style.height = `${bottom.offsetTop + bottom.offsetHeight - top.offsetTop}px`
    })
  }

  /** @param {number} i */
  function moveTo(i) {
    active = Math.min(Math.max(i, 0), newest.length - 1)
    if (first) pointed = newest[active]
    reveal(list, list?.querySelector(`[data-i="${active}"]`))
  }

  /** @param {KeyboardEvent} e */
  function onButtonKey(e) {
    if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) {
      e.preventDefault()
      void show(true)
    }
  }
  /** @param {KeyboardEvent} e */
  function onListKey(e) {
    const to = { ArrowDown: active + 1, ArrowUp: active - 1, PageDown: active + 10, PageUp: active - 10, Home: 0, End: newest.length - 1 }[e.key]
    if (to !== undefined) moveTo(to)
    else if (e.key === 'Enter' || e.key === ' ') pick(newest[active])
    else return
    e.preventDefault()
    keyboard = true
  }
  /** Esc closes; tabbing past either end of the panel closes it from the button, so the focus moves on from there.
   *  @param {KeyboardEvent} e */
  function onPanelKey(e) {
    if (e.key === 'Escape') {
      e.preventDefault()
      e.stopPropagation()
      close()
    } else if (e.key === 'Tab' && sheet) {
      const stops = [...sheet.querySelectorAll('button:not(:disabled), [role="listbox"]')]
      if (e.target === (e.shiftKey ? stops[0] : stops.at(-1))) close()
    }
  }
  /** A press outside the button and the panel closes it. The label counts as the button. @param {PointerEvent} e */
  const outside = (e) => open && pressedOutside(e, [button, sheet], id) && close(false)
</script>

<svelte:document onpointerdowncapture={outside} />

{#snippet option(/** @type {string} */ day, /** @type {number} */ i)}
  {@const inSpan = !!span && day >= span[0] && day <= span[1]}
  <!-- While the second press is pending only the first date is solid; the other end is where the pointer is. -->
  {@const edge = !!span && (first ? day === first : day === span[0] || day === span[1])}
  <!-- Keyboard is handled on the listbox (aria-activedescendant pattern); options only take pointer input. -->
  <!-- svelte-ignore a11y_click_events_have_key_events -->
  <li
    id="{id}-opt-{i}"
    data-i={i}
    role="option"
    aria-selected={inSpan}
    class:active={lit && i === active}
    class:held={lit && edge && i === active}
    class:keyed={keyboard && !edge && i === active}
    class:edge
    class:between={inSpan && !edge}
    class:span-top={!!span && day === span[1]}
    class:span-bottom={!!span && day === span[0]}
    onpointermove={() => i !== active && ((active = i), first && (pointed = day))}
    onclick={() => pick(day)}
  >
    {formatShort(day)}
  </li>
{/snippet}

<div class="field">
  <FieldLabel for={id} id="{id}-label" {label} {note} {info} {hideLabel} error={appError.current} onerrordismiss={() => button?.focus()} />
  <button
    {id}
    bind:this={button}
    type="button"
    class={['trigger', className]}
    style:anchor-name={anchor}
    {...rest}
    disabled={disabled || empty}
    aria-haspopup="dialog"
    aria-expanded={open}
    aria-labelledby="{id}-label {id}"
    {@attach invalid(appError.current && `${id}-error`)}
    onclick={() => (open ? close() : show())}
    onkeydown={onButtonKey}
  >
    <span class="icon"><Icon name="calendar" size="sm" /></span>
    <span class="value" class:placeholder={!shown}>{shown || (empty ? 'No dates' : placeholder)}</span>
    <span class="caret" class:flip={open}><Icon name="caretDown" size="sm" /></span>
  </button>
  {#if open}
    <div
      bind:this={sheet}
      class="panel"
      role="dialog"
      aria-label={label}
      tabindex="-1"
      data-floating
      style:position-anchor={anchor}
      {@attach topLayer(button)}
      transition:pop={{ from: button }}
      onkeydown={onPanelKey}
    >
      <div class="top">
        <p class="hint small muted" id="{id}-hint" aria-live="polite">{first ? `From ${formatShort(first)}: pick the last date` : 'Pick the first date'}</p>
        {#if shortcuts.length}<RangeShortcuts items={presets} {value} onpick={choose} />{/if}
      </div>
      <ul
        bind:this={list}
        class="list"
        role="listbox"
        tabindex="0"
        aria-multiselectable="true"
        aria-labelledby="{id}-label"
        aria-describedby="{id}-hint"
        aria-activedescendant="{id}-opt-{active}"
        onkeydown={onListKey}
        onpointermove={overList}
        onfocus={() => list?.matches(':focus-visible') && (keyboard = true)}
      >
        <!-- The span's band, behind its rows from end to end (see .band). -->
        <li class="band" class:pending={!!first} class:down={!!first && !!span && first === span[1]} role="none" {@attach band(span, first)}>{#if first}<DashOutline />{/if}</li>
        {#if months.length > 1}
          {#each months as month (month.key)}
            <li class="group" role="group" aria-labelledby="{id}-month-{month.key}">
              <div class="group-head" id="{id}-month-{month.key}" data-sticky-head>{month.label}</div>
              <ul role="none">
                {#each month.items as { item: day, index } (day)}{@render option(day, index)}{/each}
              </ul>
            </li>
          {/each}
        {:else}
          {#each newest as day, i (day)}{@render option(day, i)}{/each}
        {/if}
      </ul>
    </div>
  {/if}
</div>

<style>
  .field {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: 3px;
    min-width: 0;
  }
  /* Raised like Select's button: pressed to open a list. */
  .trigger {
    display: flex;
    align-items: center;
    gap: 6px;
    min-width: 120px;
    max-width: 100%;
    min-height: var(--control-h);
    padding: 0 8px;
    border: 1px solid var(--line-strong);
    border-radius: var(--r);
    background: var(--control-2);
    color: var(--fg);
    font: var(--w-medium) 13px var(--font-data);
    font-variant-numeric: tabular-nums;
    text-align: left;
    cursor: pointer;
    --raise: var(--shadow-btn);
    box-shadow: var(--raise);
  }
  .trigger:hover:not(:disabled) {
    background: var(--control-3);
  }
  .trigger[aria-expanded='true'] {
    background: var(--control-4);
    box-shadow: none;
  }
  .trigger:disabled {
    --raise: 0 0 transparent;
    background: none;
    border-color: var(--line);
    cursor: not-allowed;
  }
  /* The caret stays, faded: it is still a dropdown, just not one that opens now. */
  .trigger:disabled .caret {
    opacity: 0.4;
  }
  /* Open, a soft accent ring; focused, the accent itself; flat inside either, as Select's is. */
  .trigger[aria-expanded='true'] {
    border-color: var(--accent-line);
    box-shadow: var(--ring);
  }
  .trigger:focus-visible {
    border-color: var(--accent);
    box-shadow: 0 0 0 1px var(--accent);
    outline: none;
  }
  .icon {
    flex: none;
    display: inline-flex;
    color: var(--muted);
  }
  .value {
    flex: 1 1 auto;
    min-width: 0;
    overflow: clip;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .placeholder {
    font-family: var(--font-body);
    color: var(--muted);
  }
  .caret {
    flex: none;
    display: inline-flex;
    color: var(--muted);
    transition: rotate var(--dur) var(--ease-out);
  }
  .caret.flip {
    rotate: 180deg;
  }
  /* Anchored under the button, flipping above or to its other side when there's no room. */
  /* A picker: its hint and dates are chrome, not text to copy (base.css). */
  .panel {
    user-select: none;
    -webkit-user-select: none;
    position: fixed;
    z-index: calc(var(--z-overlay) + 1);
    position-area: block-end span-inline-end;
    position-try-fallbacks:
      flip-block,
      flip-inline,
      flip-block flip-inline;
    position-visibility: anchors-visible;
    /* A touch to the left of the field, so the list's text lines up under the field's own (mirrored when it flips to
       end at the field's right edge: a flip swaps the inline margins too), and as much wider, so it overhangs the
       field's right edge by the same amount. */
    margin-inline-start: calc(var(--space-1) * -1);
    display: flex;
    flex-direction: column;
    width: max-content;
    min-width: max(calc(anchor-size(width) + var(--space-1) * 2), 224px);
    max-width: calc(100dvw - 32px);
    margin-block: 4px;
    overflow: hidden;
    border: 1px solid transparent;
    background:
      linear-gradient(var(--elevated), var(--elevated)) padding-box,
      var(--edge-grad-float);
    border-radius: var(--r-lg);
    box-shadow: var(--shadow);
    color: var(--fg);
  }
  /* The hint and the shortcuts above the list, with a hairline under them from edge to edge (as Select's search). */
  .top {
    flex: none;
    display: grid;
    gap: var(--space-1);
    padding: var(--space-2) 4px;
    border-bottom: 1px solid var(--line);
  }
  .hint {
    margin: 0;
    padding: 2px var(--space-2) 0;
  }
  .list {
    flex: 1 1 auto;
    min-height: 0;
    max-height: min(280px, calc(100dvh - 160px));
    margin: 0;
    padding: 4px;
    overflow-y: auto;
    overscroll-behavior: contain;
    list-style: none;
    /* Positioned: the options' offsetTop (opening on the value) counts from the list. */
    position: relative;
    --head: 26px;
  }
  .list ul {
    margin: 0;
    padding: 0;
    list-style: none;
  }
  /* A month's heading, kept at the top while its dates scroll under it, across the list's whole width (as Select's
     group headings). It sticks at the list's content edge, 4px below its top: that strip is filled too. */
  .group-head {
    position: sticky;
    top: 0;
    z-index: 1;
    display: flex;
    align-items: center;
    min-height: var(--head);
    margin-inline: -4px;
    padding: 0 10px 0 12px;
    background: var(--elevated);
    box-shadow: 0 -4px 0 var(--elevated);
    color: var(--muted);
    font: var(--w-medium) 12px var(--font-body);
  }
  /* A hairline between months, edge to edge. */
  .group + .group {
    margin-top: 4px;
    margin-inline: -4px;
    padding: 4px 4px 0;
    border-top: 1px solid var(--line);
  }
  .list:focus {
    outline: none;
  }
  /* Rows as Select's: 32px, the pointer's or keyboard's row filled (.active, which the pointer moves too); a solid end
     under it is .held, and any other row the keyboard is on .keyed (css/atoms.css). */
  [role='option'] {
    display: flex;
    align-items: center;
    min-height: 32px;
    padding: 0 10px;
    border-radius: var(--r-sm);
    color: var(--fg);
    font: 13px var(--font-data);
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
    cursor: pointer;
  }
  .active {
    background: var(--control-3);
  }
  /* Rows paint above the span's band (which is positioned). */
  [role='option'] {
    position: relative;
  }
  /* The span, one rounded block (Linear's timeline bars): its ends solid, and between them a band of the brand colour
     that blends out of each end, strongest beside it and easing off in the middle. The rows between stay clear, so the
     row under the pointer lights up on top of it. */
  .band {
    position: absolute;
    inset-inline: 4px;
    border-radius: var(--r-sm);
    background: linear-gradient(
      color-mix(in srgb, var(--brand) 24%, transparent),
      color-mix(in srgb, var(--brand) 8%, transparent) 50%,
      color-mix(in srgb, var(--brand) 24%, transparent)
    );
    pointer-events: none;
  }
  /* While the second press is pending, the span is only proposed: the band is Linear's tail, a dashed outline (what a
     suggestion looks like here; DashOutline's spaced dashes) and a tint that fades in from the first date towards the
     pointer. */
  .band.pending {
    background: linear-gradient(
      to top,
      color-mix(in srgb, var(--brand) 0%, transparent),
      color-mix(in srgb, var(--brand) 20%, transparent)
    );
  }
  .band.pending.down {
    background: linear-gradient(
      to bottom,
      color-mix(in srgb, var(--brand) 0%, transparent),
      color-mix(in srgb, var(--brand) 20%, transparent)
    );
  }
  .between {
    color: var(--fg);
  }
  .edge {
    background: var(--brand);
    color: var(--accent-ink);
  }
  /* The span reads as one block: newest first, its later end rounds off only on top and its earlier end only at the
     bottom, joining the square rows between (one date alone stays round all over). */
  .span-top:not(.span-bottom) {
    border-end-start-radius: 0;
    border-end-end-radius: 0;
  }
  .span-bottom:not(.span-top) {
    border-start-start-radius: 0;
    border-start-end-radius: 0;
  }
  @media (pointer: coarse) {
    [role='option'] {
      min-height: 44px;
    }
  }
  @media (forced-colors: active) {
    .panel {
      border-color: CanvasText;
    }
    .edge {
      background: Highlight;
      color: HighlightText;
    }
    .between {
      outline: 1px solid Highlight;
      outline-offset: -1px;
    }
  }
</style>
