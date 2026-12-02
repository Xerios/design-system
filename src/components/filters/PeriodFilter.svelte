<script>
  /**
   * Internal to filters/: the value editor of a date-range filter in FilterBar (kind 'period'). Ready-made periods
   * ("Today", "Last 7 days", "This month") in a list, stored by id so they keep their meaning as the days pass
   * (periodRange in lib/dates.js), and "Custom range" last, under a rule: it opens a calendar beside the list, where
   * two presses pick the first and the last day. Opened on a custom range, the calendar shows at once.
   *
   *   <PeriodFilter value="last-7d" presets={periodPresets()} label="Created" onpick={(v) => …} />
   *
   * value: a period id, [from, to] (ISO days, a custom range), or nothing. presets: [{ value, label }].
   * onpick(value): a period picked, or a custom range's second day (the host closes on it).
   * Keyboard: the list first (arrows, Enter or Space picks; on "Custom range" it opens the calendar and moves the focus
   * into it), Tab to the calendar (its own keys, see Calendar), where Enter or Space picks one end, then the other.
   */
  import { untrack } from 'svelte'
  import Calendar from '../inputs/Calendar.svelte'
  import OptionList from './OptionList.svelte'
  import { formatShort, monthOf, periodRange, today } from '../../lib/dates.js'

  /**
   * @typedef {object} Props
   * @property {string | [string, string] | null | undefined} value
   * @property {{ value: string, label: string }[]} presets
   * @property {string} label
   * @property {(value: string | [string, string]) => void} onpick
   */
  /** @type {Props} */
  let { value, presets, label, onpick } = $props()

  const CUSTOM = '\u0000custom'
  /** The days the value stands for (a period's, today), or null. */
  const span = $derived(periodRange(value))
  /** Whether the calendar shows: opened on a custom range, or "Custom range" picked. */
  let custom = $state(untrack(() => Array.isArray(value)))
  /** Whether the calendar takes the focus as it appears ("Custom range" picked, not opened on one). */
  let jump = $state(false)
  const chosen = $derived(custom ? CUSTOM : presets.some((p) => p.value === value) ? value : undefined)
  const options = $derived([...presets.map((p) => ({ ...p, top: true })), { value: CUSTOM, label: 'Custom range' }])

  const start = untrack(() => span?.[0] ?? today())
  let month = $state(monthOf(start))
  let focus = $state(start)
  /** The first day of a custom range being chosen, until the second press. */
  let first = $state(/** @type {string | null} */ (null))
  /** The day under the pointer or focus while choosing the second. */
  let pointed = $state(/** @type {string | null} */ (null))
  const tint = $derived(/** @type {[string, string] | null} */ (first ? [first, pointed ?? first] : span))

  /** @param {any} v */
  function pickListed(v) {
    if (v !== CUSTOM) return onpick(v)
    jump = true
    custom = true
  }

  /** @param {string} day */
  function pickDay(day) {
    if (!first) {
      first = day
      pointed = day
      return
    }
    const range = /** @type {[string, string]} */ ([first, day].toSorted())
    first = null
    onpick(range)
  }
</script>

<div class="period-filter" class:split={custom}>
  <OptionList value={chosen} {options} multiple={false} search={false} label="{label}: periods" onpick={pickListed} />
  {#if custom}
    <div class="calendar">
      <p class="sr-only" aria-live="polite">{first ? `From ${formatShort(first)}: pick the last day` : ''}</p>
      <Calendar
        bind:month
        bind:focus
        label="{label}: custom range"
        autofocus={jump}
        selected={first ? [first] : span ? [...new Set(span)] : []}
        range={tint}
        pending={!!first}
        onpoint={(day) => first && (pointed = day)}
        onpick={pickDay}
      />
    </div>
  {/if}
</div>

<style>
  /* The list, and the calendar beside it once a custom range is wanted, split by a rule running the panel's full
     height; stacked when narrow. */
  .period-filter {
    user-select: none;
    display: grid;
    grid-template-columns: auto;
  }
  .period-filter.split {
    grid-template-columns: auto auto;
  }
  .calendar {
    padding: var(--space-2) var(--space-3) var(--space-3);
    border-inline-start: 1px solid var(--line);
  }
  @media (max-width: 480px) {
    .period-filter.split {
      grid-template-columns: auto;
    }
    .calendar {
      border-inline-start: 0;
      border-top: 1px solid var(--line);
    }
  }
</style>
