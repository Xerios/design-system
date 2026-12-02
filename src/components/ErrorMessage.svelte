<script>
  import Icon from './Icon.svelte'
  import { fly, durations } from '../lib/motion.js'
  import { addAnchorName, cssTime } from '../lib/dom.js'
  /**
   * One line of error text. Draws nothing while `message` is empty, so it can stay in the markup. Inline, it is an alert
   * (role="alert"): read out as it appears, for a failure no field owns. Floating or as a tip, it is not: the field
   * points at it (aria-describedby), so it is read when the field gets focus (a failed submit moves the focus there), and
   * fieldErrors announces it once when the field is left (lib/announce.js). An alert per field would read every message
   * at once.
   *
   *   <ErrorMessage message={failure} />            inline: next to a form's buttons, or where no single control is at fault
   *   <ErrorMessage tip message={error} />          a red ⊗ where it stands (after a field's label), the message in a bubble on it
   *   <ErrorMessage floating message={error} />     a bubble under its control, with a button to dismiss it
   *
   * The icon is a ⊗ (an x in a circle) in all three, so beside a field's label it can't be taken for InfoTip's ⓘ.
   * tip: a red ⊗, a button, with the message in a red bubble pointing at it: over it, and where there is no room above,
   * under the field it belongs to (the parent of the `.field-head` row it stands in; under the icon itself outside one),
   * so the bubble never covers the field's control. The bubble shows as the message arrives; its ✕ (or Esc, or the
   * icon) hides it, and the icon shows it again. A new message shows it again too, and a press or a key in the field
   * (Tab aside) hides it, the ⊗ staying. Once dismissed, resting the pointer
   * on the icon for --delay-tip shows the bubble until the pointer leaves the icon and the bubble (a press on the icon
   * then keeps it open). The bubble isn't drawn while the icon is scrolled out of view, or where it has no room on
   * either side. The fields (TextField, TextArea, Select, TagInput, DateField, DateRangeSelect) put one after their
   * label through FieldLabel's `error`, so a dismissed message is always one press away.
   * floating: a red bubble with an arrow, hanging under the nearest positioned ancestor (the control), over what follows,
   * so nothing shifts when it appears; with `above`, standing over it instead, over what comes before (the upload
   * controls, whose drop target and file list grow downwards). Dismissing hides it until the message changes; the control keeps its invalid
   * style. FieldLabel falls back to it for a field whose label is hidden.
   * The tip's bubble appears and goes at once. The floating one drops in from its control and lifts away as it goes; the
   * inline one fades in and goes at once, so the layout after it doesn't wait on a fade.
   *
   * message: the text. id: so a control can point at it with aria-describedby (the text stays there while the bubble is
   * dismissed). ondismiss: runs after the bubble is dismissed with its ✕ (the fields use it to take the focus back).
   * Other attributes (class…) and attachments go to the <p>, or to the tip's wrapping <span>.
   * Keyboard (tip): the icon is a tab stop; Enter or Space shows or hides the bubble, Esc hides it (without closing a
   * dialog around it).
   *
   * @typedef {object} Props
   * @property {string} [message]
   * @property {string} [id]
   * @property {boolean} [floating]
   * @property {boolean} [above] floating: over the control instead of under it
   * @property {boolean} [tip]
   * @property {(() => void) | null} [ondismiss]
   */
  /** @type {Props & Omit<import('svelte/elements').HTMLAttributes<HTMLElement>, keyof Props>} */
  let { message = '', id = undefined, floating = false, above = false, tip = false, ondismiss = null, class: className, ...rest } = $props()
  const uid = $props.id()
  const anchor = `--error-${uid}`
  // Set by the dismiss button (and the tip's icon); a new message resets it, so that one shows again.
  let dismissed = $derived.by(() => {
    void message
    return false
  })
  const bubble = $derived(floating || tip)
  const shown = $derived(message && !(bubble && dismissed))
  /** Which side of the icon the tip's bubble took ('down' when it sits over it), for its arrow. */
  let side = $state('down')
  /** @type {HTMLButtonElement | undefined} */
  let icon = $state()
  /** The ⊗ glyph inside it, which the bubble and its arrow are anchored to (not the 24px button around it). */
  /** @type {HTMLSpanElement | undefined} */
  let glyph = $state()
  /** Shown by the pointer resting on the ⊗ while the message is dismissed; gone when the pointer leaves the tip.
      A new message resets it. */
  let peek = $derived.by(() => {
    void message
    return false
  })
  let peekTimer = 0
  /** Whether the tip's bubble is open: not dismissed, or peeked at. */
  const open = $derived(!dismissed || peek)
  /** False while the ⊗ is (mostly) scrolled out of view: the bubble then isn't drawn, rather than hanging on with
      nothing to point at. */
  let inView = $state(true)

  /** The pointer reaching the tip (the ⊗, or the bubble it holds): while the message is dismissed, its bubble shows
   *  once the pointer has rested there for --delay-tip, as a tooltip does. @param {PointerEvent} e */
  function enter(e) {
    clearTimeout(peekTimer)
    if (e.pointerType === 'touch' || !dismissed || peek || !icon) return
    peekTimer = window.setTimeout(() => (peek = true), cssTime(icon, '--delay-tip'))
  }

  /** Leaving the tip: a peeked bubble goes after a moment, so the pointer can cross the gap from the ⊗ to it. */
  function leave() {
    clearTimeout(peekTimer)
    if (peek) peekTimer = window.setTimeout(() => (peek = false), durations.short4)
  }

  /** Keeps `inView` up to date for the ⊗ glyph. @type {import('svelte/attachments').Attachment<HTMLElement>} */
  const watchView = (node) => {
    const seen = new IntersectionObserver(([entry]) => (inView = entry.isIntersecting && entry.intersectionRatio >= 0.5), {
      threshold: 0.5,
    })
    seen.observe(node)
    return () => {
      seen.disconnect()
      clearTimeout(peekTimer)
    }
  }

  /** What the tip's bubble drops under where there is no room over the ⊗: the field (see `field`), else the ⊗ itself. */
  let under = $state(anchor)

  /** Names the field the tip belongs to (the parent of its `.field-head` row) as an anchor, so the bubble can go under
   *  the whole field, never over its control. @type {import('svelte/attachments').Attachment<HTMLElement>} */
  const field = (node) => {
    const box = node.closest('.field-head')?.parentElement
    if (!box) return
    const name = `--error-field-${uid}`
    const unname = addAnchorName(box, name)
    under = name
    // Working with the field (a press or a key in it, outside this tip) puts the bubble away, as its ✕ does but leaving
    // the focus where it is: the ⊗ stays to show it again. Moving through with Tab, or a modifier alone, doesn't count.
    /** @param {Event} e */
    const used = (e) => {
      if (node.contains(/** @type {Node} */ (e.target))) return
      if (e instanceof KeyboardEvent && ['Tab', 'Shift', 'Control', 'Alt', 'Meta'].includes(e.key)) return
      clearTimeout(peekTimer)
      dismissed = true
      peek = false
    }
    box.addEventListener('pointerdown', used)
    box.addEventListener('keydown', used)
    return () => {
      box.removeEventListener('pointerdown', used)
      box.removeEventListener('keydown', used)
      unname()
      under = anchor
    }
  }

  function dismiss() {
    dismissed = true
    peek = false
    ondismiss?.()
  }

  /** Keeps `side` in step with where CSS put the bubble, which can flip as the page scrolls or the window resizes.
   *  @type {import('svelte/attachments').Attachment<HTMLElement>} */
  const placed = (node) => {
    let frame = 0
    const measure = () => {
      if (glyph) side = node.getBoundingClientRect().top < glyph.getBoundingClientRect().top ? 'down' : 'up'
    }
    const queue = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(measure)
    }
    measure()
    const sized = new ResizeObserver(queue)
    sized.observe(node)
    addEventListener('scroll', queue, { capture: true, passive: true })
    addEventListener('resize', queue)
    return () => {
      cancelAnimationFrame(frame)
      sized.disconnect()
      removeEventListener('scroll', queue, { capture: true })
      removeEventListener('resize', queue)
    }
  }
</script>

{#snippet close()}
  <button type="button" class="icon-btn icon-btn-small dismiss" aria-label="Dismiss" onclick={dismiss}>
    <Icon name="x" size="sm" />
  </button>
{/snippet}

{#if tip}
  {#if message}
    <span
      class={['error-tip', className]}
      data-tone="danger"
      {...rest}
      {@attach field}
      onpointerenter={enter}
      onpointerleave={leave}
      onkeydown={(e) => {
        if (e.key !== 'Escape' || !open) return
        e.preventDefault()
        e.stopPropagation()
        dismissed = true
        peek = false
        icon?.focus()
      }}
    >
      <button
        bind:this={icon}
        type="button"
        class="error-icon"
        aria-label="Error"
        aria-expanded={open}
        aria-describedby={id}
        onclick={(e) => {
          // A press on it is its own: it doesn't also reach a <label> or row it sits in.
          e.stopPropagation()
          clearTimeout(peekTimer)
          // Peeked at, a press keeps it open; open, it hides it.
          dismissed = open && !peek
          peek = false
        }}
      >
        <span bind:this={glyph} class="glyph" style:anchor-name={anchor} {@attach watchView}><Icon name="xCircle" size="sm" /></span>
      </button>
      {#if id}<span {id} hidden>{message}</span>{/if}
      {#if open && inView}
        <p
          class="error bubble anchored"
          data-side={side}
          style:position-anchor={anchor}
          style:--error-under={under}
          {@attach placed}
        >
          <span class="text">{message}</span>
          {@render close()}
        </p>
      {/if}
    </span>
  {/if}
{:else if floating}
  {#if message && id}<span {id} hidden>{message}</span>{/if}
  {#if shown}
    <p
      class={['error', 'bubble', 'hanging', above && 'above', className]}
      data-tone="danger"
      {...rest}
      in:fly={{ y: above ? 4 : -4, duration: durations.short3 }}
      out:fly={{ y: above ? 4 : -4, duration: durations.short2 }}
    >
      <Icon name="xCircle" size="sm" />
      <span class="text">{message}</span>
      {@render close()}
    </p>
  {/if}
{:else if shown}
  <p
    {id}
    class={['error', className]}
    data-tone="danger"
    role="alert"
    {...rest}
    in:fly={{ y: 0, duration: durations.short3 }}
    out:fly={{ y: 0, duration: 0 }}
  >
    <Icon name="xCircle" />
    <span class="text">{message}</span>
  </p>
{/if}

<style>
  .error {
    display: flex;
    align-items: flex-start;
    gap: var(--space-2);
    min-width: 0;
    font-size: 16px;
    line-height: 1.4;
    color: var(--tone);
  }
  /* One line tall, so the icon sits centred on the first line of text and stays at the top when the text wraps. */
  .error > :global(.icon) {
    flex: none;
    height: 1lh;
  }

  /* The tip: a red ⊗ the size of InfoTip's ⓘ, so it sits in a label's row the same way. */
  .error-tip {
    display: inline-flex;
    flex: none;
  }
  .error-icon {
    display: inline-grid;
    place-items: center;
    width: 24px;
    height: 24px;
    padding: 0;
    border: 0;
    border-radius: var(--r-pill);
    background: none;
    color: var(--tone);
  }
  .glyph {
    display: flex;
  }
  .error-icon:hover,
  .error-icon:focus-visible,
  .error-icon[aria-expanded='true'] {
    background: var(--tone-soft);
  }

  /* Both bubbles: tinted red over the floating surface, so they read as an error and not as an ordinary tooltip. As wide
     as their text, up to a cap of their own rather than the control's width, so a narrow field doesn't squeeze the
     message into a column of short lines. */
  .bubble {
    z-index: var(--z-sticky);
    width: max-content;
    max-width: min(360px, calc(100dvw - 32px));
    padding: var(--space-1) var(--space-1) var(--space-1) var(--space-2);
    gap: var(--space-1);
    border: 1px solid var(--tone);
    border-radius: var(--r);
    background: linear-gradient(var(--tone-soft), var(--tone-soft)), var(--elevated);
    box-shadow: var(--shadow);
    color: var(--fg);
    user-select: text;
  }
  .bubble > :global(.icon) {
    color: var(--tone);
  }
  .bubble .text {
    padding-right: var(--space-1);
  }
  /* The icon and the first line of text centre on the 24px dismiss button; all three stay at the top as the text wraps. */
  .bubble > :global(.icon),
  .bubble .text {
    margin-block: calc((24px - 1lh) / 2);
  }
  /* The small ✕ in the bubble's tone. */
  .bubble .dismiss {
    flex: none;
    color: var(--tone);
  }
  .bubble .dismiss:hover {
    background: var(--tone-soft);
    color: var(--tone);
  }

  /* Floating: hanging under the nearest positioned ancestor (the control), its arrow pointing up at it. */
  .hanging {
    position: absolute;
    top: calc(100% + var(--space-2));
    left: 0;
  }
  /* The arrow: a small square turned 45°, half above the bubble, pointing at the control. */
  .hanging::before {
    content: '';
    position: absolute;
    top: calc(var(--space-1) * -1 - 1px);
    left: var(--space-3);
    width: var(--space-2);
    height: var(--space-2);
    border: 1px solid var(--tone);
    border-right: 0;
    border-bottom: 0;
    background: inherit;
    rotate: 45deg;
  }
  /* Above: standing over the control, its arrow under it pointing down. */
  .hanging.above {
    top: auto;
    bottom: calc(100% + var(--space-2));
  }
  .hanging.above::before {
    top: auto;
    bottom: calc(var(--space-1) * -1 - 1px);
    border: 1px solid var(--tone);
    border-top: 0;
    border-left: 0;
  }

  /* The tip's bubble, placed by CSS anchor positioning on its ⊗ glyph, so no scroll box clips it: over the icon, leaning
     right (the icon's centre 20px in from the bubble's left edge, about where the text starts), and centred on it, 8px in
     from the window's edges, where leaning right would cross one. Where there is no room above, it goes under the whole
     field (--error-under, named by `field`), not under the icon, where it would cover the field's control. It hides
     while its icon is scrolled out of view (`inView`, and anchors-visible for scroll boxes), and where no placement fits
     (no-overflow) rather than spilling out of the window. */
  .anchored {
    position: fixed;
    inset: auto auto anchor(top) calc(anchor(center) - var(--space-5) - var(--space-2));
    margin: 0 var(--space-2) var(--space-2);
    position-try-fallbacks:
      --error-tip-fit,
      --error-tip-under,
      --error-tip-under-fit;
    position-visibility: anchors-visible no-overflow;
  }
  @position-try --error-tip-fit {
    position-area: block-start span-all;
    justify-self: anchor-center;
    inset: auto var(--space-2);
    margin: 0 0 var(--space-2);
  }
  @position-try --error-tip-under {
    inset: anchor(var(--error-under) bottom) auto auto calc(anchor(center) - var(--space-5) - var(--space-2));
    margin: var(--space-2) var(--space-2) 0;
  }
  @position-try --error-tip-under-fit {
    justify-self: anchor-center;
    inset: anchor(var(--error-under) bottom) var(--space-2) auto;
    margin: var(--space-2) 0 0;
  }
  /* Its arrow is anchored to the glyph too, so it points at the glyph's centre even where the bubble is held in from the
     window's edge. A square turned 45° in the 8px gap, its two outer edges outlined. Its widest line (the diagonal its
     outline stops at) lies on the inner edge of the bubble's hairline (8px + 1px from the glyph), so the outline runs
     into the border with no notch and its fill covers that stretch of the border; its point stops about 3px short of
     the glyph. data-side says which side of the glyph the bubble took; under it, the arrow sits under the field, in line
     with the glyph. (Not data-arrow: that atom positions its arrow
     by offsets of its own.) */
  .anchored::before {
    content: '';
    position: fixed;
    position-anchor: inherit;
    position-area: block-start span-all;
    justify-self: anchor-center;
    width: var(--space-2);
    height: var(--space-2);
    margin: 0 0 5px;
    border: 1px solid var(--tone);
    border-top: 0;
    border-left: 0;
    background: inherit;
    rotate: 45deg;
    pointer-events: none;
  }
  .anchored[data-side='up']::before {
    position-area: none;
    justify-self: auto;
    inset: anchor(var(--error-under) bottom) auto auto anchor(center);
    translate: -50% 0;
    margin: 5px 0 0;
    border: 1px solid var(--tone);
    border-right: 0;
    border-bottom: 0;
  }
</style>
