import { untrack } from 'svelte'

/**
 * A value that waits for the pointer or keyboard to settle before it first shows, as a tooltip does: get() turning
 * from nothing to something shows only once it has stayed for `delay` ms, so sweeping across a list shows nothing on
 * the way. While shown it follows get() at once, and once gone it comes back at once for `grace` ms (moving through a
 * row with nothing to show doesn't start the wait over). Call it while a component initialises.
 *
 *   const detail = settle(() => (open ? options[active]?.detail : null))
 *   {#if detail.current}<SideTip …>{detail.current}</SideTip>{/if}
 *
 * @template T
 * @param {() => T | null | undefined} get the value to show, or null / undefined for none
 * @param {{ delay?: number, grace?: number }} [options]
 * @returns {{ readonly current: T | null }}
 */
export function settle(get, { delay = 200, grace = 300 } = {}) {
  /** @type {T | null} */
  let current = $state(null)
  let goneAt = -Infinity
  $effect(() => {
    const next = get() ?? null
    const shown = untrack(() => current)
    if (next == null) {
      if (shown != null) goneAt = performance.now()
      current = null
      return
    }
    if (shown != null || performance.now() - goneAt < grace) {
      current = next
      return
    }
    const timer = setTimeout(() => (current = next), delay)
    return () => clearTimeout(timer)
  })
  return {
    get current() {
      return current
    },
  }
}
