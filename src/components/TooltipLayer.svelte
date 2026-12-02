<script module>
  import { addAnchorName, cssTime } from '../lib/dom.js'

  /** Whether the control's own popup is open (a select's list, which may cover the control): its tip would only sit
      under it, so none shows. False where the browser doesn't know :open. @param {HTMLElement} node */
  function popupOpen(node) {
    try {
      return node.matches(':open')
    } catch {
      return false
    }
  }
</script>

<script>
  /**
   * The page's one tooltip. The `tooltip` attachment (lib/tooltip.js) mounts it when the first tooltip is attached and fills
   * it for each control in turn; `InfoTip` goes through that attachment too. Not for use on its own, so it takes no props.
   *
   * A popover in the top layer (above modal dialogs; it joins the dialog a control sits in, as everything outside that is
   * inert) spanning the window and letting the pointer through, holding the tip. The tip is placed by CSS anchor
   * positioning on its control (css/atoms.css): over it, leaning right (under it with `placement: 'below'`), on the other side where there is no room, 8px in from the
   * window's edges, with an arrow pointing at it. It shows once the pointer or the keyboard has rested on the control for
   * --delay-tip (500ms), so passing over a row of buttons doesn't flash a tip on each; while a tip is open and for that
   * long after it closes, the next control's tip shows at once. It fades in, and goes at once.
   * Pinned (a control with `press: 'pin'`), the layer dims the page and catches the pointer: a press on it closes the tip
   * and goes no further, and the tip takes the pointer so its text can be selected.
   *
   * Exports, for the attachment: show(entry) (at once; false when it didn't: the control's own list is open),
   * soon(entry) (after --delay-tip, or at once while warm), hide(entry) (unless pinned), close(entry), pin(entry)
   * (toggles), track(entry) (returns its undo).
   * entry: { node, content (text, or a snippet), shortcut?, detail?, press?, placement?, name (its anchor name), describes }.
   * track hands a control (a <button> or <a>) to the browser: it gets `interestfor` pointing at the layer, and the
   * layer's `interest` and `loseinterest` events, fired with the control as their source, show and hide its tip (the
   * browser waits out --delay-tip, by the controls' `interest-delay` in css/atoms.css). A pinned
   * tip holds on to the interest (the loseinterest is cancelled).
   *
   * Keyboard: Escape anywhere closes it; it is consumed (a dialog around stays open) when the tip is pinned or its control
   * has focus, and goes on when the tip only shows under the pointer. A press or a scroll anywhere closes it too.
   */
  import { flushSync } from 'svelte'

  /**
   * @typedef {object} Entry
   * @property {HTMLElement} node
   * @property {string | import('svelte').Snippet} content
   * @property {string | null} [shortcut]
   * @property {string | null} [detail]
   * @property {'pin' | 'open' | null} [press]
   * @property {'below' | 'above'} [placement]
   * @property {string} name
   * @property {boolean} describes
   */

  const uid = $props.id()
  const id = `tooltip-${uid}`
  const layerId = `tooltip-layer-${uid}`
  /** The controls the browser watches for us (track), by element. @type {WeakMap<Element, Entry>} */
  const tracked = new WeakMap()
  /** @type {HTMLDivElement} */
  let layer
  /** @type {HTMLDivElement} */
  let tip
  /** The control the tip is showing for, and what takes the tip's anchor name off it (lib/dom.js addAnchorName). @type {{ entry: Entry, unname: () => void } | null} */
  let current = $state.raw(null)
  let pinned = $state(false)
  /** Which side of the control CSS put the tip on, for the arrow. */
  let side = $state('down')
  /** While a tip is open, and for --delay-tip after it closes: the next control's tip shows at once, without the wait
      (css/atoms.css reads it for the controls the browser watches). */
  let warm = $state(false)
  let cooling = 0
  /** A tip waiting out --delay-tip before it shows (soon), for a control watched without interest invokers. */
  let pending = /** @type {{ entry: Entry, timer: number } | null} */ (null)

  /** --delay-tip, in ms, read from the layer so an app's own value counts. */
  const delay = () => cssTime(layer, '--delay-tip')

  function cancel() {
    if (pending) clearTimeout(pending.timer)
    pending = null
  }

  const isOpen = () => layer.matches(':popover-open')

  // Hands the tip back from its control, leaving it open (another control may be taking it).
  function release() {
    if (!current) return
    const { entry, unname } = current
    if (entry.describes) entry.node.removeAttribute('aria-describedby')
    if (entry.press === 'pin') entry.node.setAttribute('aria-expanded', 'false')
    unname()
    current = null
    pinned = false
  }

  /** @param {Entry} entry */
  export function show(entry) {
    cancel()
    if (current?.entry === entry) return true
    if (popupOpen(entry.node)) return false
    // Taken from a control the browser watches: hidden first, so the browser lets go of its interest there now, rather
    // than in a loseinterest that comes later and would hide the layer under this control's tip.
    if (current && tracked.get(current.entry.node) === current.entry && isOpen()) {
      release()
      layer.hidePopover()
    }
    release()
    current = { entry, unname: addAnchorName(entry.node, entry.name) }
    const host = entry.node.closest('dialog') ?? document.body
    if (layer.parentNode !== host) {
      if (isOpen()) layer.hidePopover()
      host.append(layer)
    }
    // The content and the anchor in place before it opens and is measured.
    flushSync()
    if (!isOpen()) layer.showPopover()
    // Read from the edges, so the gap between the tip and the control needn't be known here.
    side = tip.getBoundingClientRect().bottom <= entry.node.getBoundingClientRect().top ? 'down' : 'up'
    if (entry.describes) entry.node.setAttribute('aria-describedby', id)
    clearTimeout(cooling)
    warm = true
    return true
  }

  /** Shows `entry`'s tip once the pointer or focus has rested on it for --delay-tip; at once while warm (a tip was open
      a moment ago). hide and close call it off. @param {Entry} entry */
  export function soon(entry) {
    if (warm || current?.entry === entry) return void show(entry)
    if (pending?.entry === entry) return
    cancel()
    pending = { entry, timer: window.setTimeout(() => show(entry), delay()) }
  }

  /** Closes the tip if it is `entry`'s (any control's, without one). @param {Entry} [entry] */
  export function close(entry) {
    if (pending && (!entry || pending.entry === entry)) cancel()
    if (!current || (entry && current.entry !== entry)) return
    release()
    if (isOpen()) layer.hidePopover()
    clearTimeout(cooling)
    cooling = window.setTimeout(() => (warm = false), delay())
  }

  /** The pointer or focus leaving the control: closes its tip unless it is pinned. @param {Entry} entry */
  export function hide(entry) {
    if (pending?.entry === entry) cancel()
    if (!pinned) close(entry)
  }

  /** Pins `entry`'s tip open, or closes it if it is pinned already. @param {Entry} entry */
  export function pin(entry) {
    if (pinned && current?.entry === entry) return close(entry)
    show(entry)
    pinned = true
    entry.node.setAttribute('aria-expanded', 'true')
  }

  /** @param {Entry} entry */
  export function track(entry) {
    tracked.set(entry.node, entry)
    entry.node.setAttribute('interestfor', layerId)
    return () => {
      if (tracked.get(entry.node) !== entry) return
      tracked.delete(entry.node)
      entry.node.removeAttribute('interestfor')
    }
  }

  // The browser's interest in a tracked control (hovered, focused from the keyboard, long-pressed): cancelled where the
  // tip doesn't show, so the browser doesn't open the layer itself. Chromium also shows interest when the focus comes
  // back to a control without the keyboard (a dialog closed with the pointer hands it back to its opener): a focus that
  // isn't :focus-visible, with the pointer elsewhere, is not interest.
  /** @param {Event & { source?: Element }} event */
  function interest(event) {
    const entry = event.source && tracked.get(event.source)
    const unseenFocus = entry?.node.matches(':focus:not(:focus-visible):not(:hover)')
    if (!entry || unseenFocus || !show(entry)) event.preventDefault()
  }

  /** @param {Event & { source?: Element }} event */
  function loseInterest(event) {
    const entry = event.source && tracked.get(event.source)
    if (!entry) return
    if (pinned && current?.entry === entry) event.preventDefault()
    else close(entry)
  }

  /** @param {PointerEvent} event */
  function press(event) {
    if (!current) return
    const target = /** @type {Node} */ (event.target)
    // Pinned, a press in the tip is selecting its text; anything else lands on the layer and only closes it.
    if (pinned ? tip.contains(target) : current.entry.press && current.entry.node.contains(target)) return
    close()
  }

  /** @param {KeyboardEvent} event */
  function key(event) {
    if (!current) return
    if (event.key !== 'Escape') {
      // A key that opens the control's own list (a select's) puts the tip away, once the list is open.
      const { entry } = current
      requestAnimationFrame(() => popupOpen(entry.node) && close(entry))
      return
    }
    if (pinned || current.entry.node.contains(document.activeElement)) {
      event.preventDefault()
      event.stopPropagation()
    }
    close()
  }

  // Scrolling closes it, as the browser can redraw an anchored tip a frame or more late: it would be seen hanging where
  // its control was. Not a scroll inside a pinned tip.
  /** @param {Event} event */
  function scrolled(event) {
    if (current && !(pinned && tip.contains(/** @type {Node} */ (event.target)))) close()
  }
</script>

<svelte:document onpointerdowncapture={press} onkeydowncapture={key} onscrollcapture={scrolled} />

<div bind:this={layer} id={layerId} class="tooltip-layer" class:pinned class:warm popover="manual" oninterest={interest} onloseinterest={loseInterest}>
  <div bind:this={tip} {id} class="tooltip" class:below={current?.entry.placement === 'below'} role="tooltip" data-arrow={side} style:--tooltip-anchor={current?.entry.name}>
    {#if current}
      {@const { content, detail, shortcut } = current.entry}
      {#if typeof content === 'function'}
        <span class="tooltip-lines">{@render content()}</span>
      {:else if detail}
        <!-- The space between the lines isn't drawn (they are grid items) but keeps the words apart when the tip is read
             out as the control's description. -->
        <span class="tooltip-lines"><strong>{content}</strong> <span>{detail}</span></span>
      {:else}
        {content}
      {/if}
      {#if shortcut}<kbd>{shortcut}</kbd>{/if}
    {/if}
  </div>
</div>
