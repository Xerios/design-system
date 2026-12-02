<script>
  import Icon from './Icon.svelte'
  import { fly, durations } from '../lib/motion.js'
  /**
   * One line of error text. Draws nothing while `message` is empty, so it can stay in the markup. Inline, it is an alert
   * (role="alert"): read out as it appears, for a failure no field owns. Floating or as a tip, it is not: the field
   * points at it (aria-describedby), so it is read when the field gets focus (a failed submit moves the focus there), and
   * fieldErrors announces it once when the field is left (lib/announce.js). An alert per field would read every message
   * at once.
   *
   *   <ErrorMessage message={failure} />            inline: next to a form's buttons, or where no single control is at fault
   *   <ErrorMessage tip message={error} />          a red ⚠ where it stands (after a field's label), the message in a bubble on it
   *   <ErrorMessage floating message={error} />     a bubble under its control, with a button to dismiss it
   *
   * tip: a red warning icon, a button, with the message in a red bubble pointing at it: over it, under it where there is
   * no room. The bubble shows as the message arrives; its ✕ (or Esc, or the icon) hides it, and the icon shows it again.
   * A new message shows it again too. The fields (TextField, TextArea, Select, TagInput, DateField, DateRangeSelect) put
   * one after their label through FieldLabel's `error`, so a dismissed message is always one press away.
   * floating: a red bubble with an arrow, hanging under the nearest positioned ancestor (the control), over what follows,
   * so nothing shifts when it appears. Dismissing hides it until the message changes; the control keeps its invalid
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
   * @property {boolean} [tip]
   * @property {(() => void) | null} [ondismiss]
   */
  /** @type {Props & Omit<import('svelte/elements').HTMLAttributes<HTMLElement>, keyof Props>} */
  let { message = '', id = undefined, floating = false, tip = false, ondismiss = null, class: className, ...rest } = $props()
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
  /** The ⚠ glyph inside it, which the bubble and its arrow are anchored to (not the 24px button around it). */
  /** @type {HTMLSpanElement | undefined} */
  let glyph = $state()

  function dismiss() {
    dismissed = true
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
      onkeydown={(e) => {
        if (e.key !== 'Escape' || dismissed) return
        e.preventDefault()
        e.stopPropagation()
        dismissed = true
        icon?.focus()
      }}
    >
      <button
        bind:this={icon}
        type="button"
        class="error-icon"
        aria-label="Error"
        aria-expanded={!dismissed}
        aria-describedby={id}
        onclick={(e) => {
          // A press on it is its own: it doesn't also reach a <label> or row it sits in.
          e.stopPropagation()
          dismissed = !dismissed
        }}
      >
        <span bind:this={glyph} class="glyph" style:anchor-name={anchor}><Icon name="warning" size="sm" /></span>
      </button>
      {#if id}<span {id} hidden>{message}</span>{/if}
      {#if !dismissed}
        <p
          class="error bubble anchored"
          data-side={side}
          style:position-anchor={anchor}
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
      class={['error', 'bubble', 'hanging', className]}
      data-tone="danger"
      {...rest}
      in:fly={{ y: -4, duration: durations.short3 }}
      out:fly={{ y: -4, duration: durations.short2 }}
    >
      <Icon name="warning" size="sm" />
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
    <Icon name="warning" size="sm" />
    <span class="text">{message}</span>
  </p>
{/if}

<style>
  .error {
    display: flex;
    align-items: flex-start;
    gap: var(--space-1);
    min-width: 0;
    font-size: 12px;
    color: var(--tone);
  }
  /* One line tall, so the icon sits centred on the first line of text and stays at the top when the text wraps. */
  .error > :global(.icon) {
    flex: none;
    height: 1lh;
  }

  /* The tip: a red ⚠ the size of InfoTip's ⓘ, so it sits in a label's row the same way. */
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
    transition: background-color var(--dur) var(--ease-out);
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
    /* The tooltip's type (css/atoms.css), not the 12px of an inline error. */
    font-size: 16px;
    line-height: 1.4;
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

  /* The tip's bubble, placed by CSS anchor positioning on its ⚠ glyph, so no scroll box clips it: over the icon, leaning
     right (the icon's centre 20px in from the bubble's left edge, about where the text starts), under it where there is
     no room above, and centred on it, 8px in from the window's edges, where leaning right would cross one. It hides while
     its icon is scrolled out of view. */
  .anchored {
    position: fixed;
    inset: auto auto anchor(top) calc(anchor(center) - var(--space-5) - var(--space-2));
    margin: 0 var(--space-2) var(--space-2);
    position-try-fallbacks:
      flip-block,
      --error-tip-fit,
      --error-tip-fit flip-block;
    position-visibility: anchors-visible;
  }
  @position-try --error-tip-fit {
    position-area: block-start span-all;
    justify-self: anchor-center;
    inset: auto var(--space-2);
    margin: 0 0 var(--space-2);
  }
  /* Its arrow is anchored to the glyph too, so it points at the glyph's centre even where the bubble is held in from the
     window's edge. A square turned 45° in the 8px gap, its two outer edges outlined. Its widest line (the diagonal its
     outline stops at) lies on the inner edge of the bubble's hairline (8px + 1px from the glyph), so the outline runs
     into the border with no notch and its fill covers that stretch of the border; its point stops about 3px short of
     the glyph. data-side says which side of the glyph the bubble took. (Not data-arrow: that atom positions its arrow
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
    position-area: block-end span-all;
    margin: 5px 0 0;
    border: 1px solid var(--tone);
    border-right: 0;
    border-bottom: 0;
  }
</style>
