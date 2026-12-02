<script>
  /**
   * One level of the context menu. Renders its own submenu (recursively) to the side.
   * x/y: preferred top-left corner. flipX: right edge to align to when there is no room on the right.
   * onenter: called as the pointer comes onto it (a submenu tells its parent, which then keeps it open).
   * A submenu opens from the pointer after a moment, so sweeping past an item doesn't open its submenu, and closes after
   * a longer one, so a pointer cutting across other items on its way into the open one doesn't close it. While one is
   * open, another item's submenu takes its place at once. The keyboard does the same without the waits: moving onto an
   * item shows its submenu at once, moving off closes it at once, and → or Enter goes into it (as a press does).
   * opener: the element it opens from. It is drawn in the top layer, inside that element's modal dialog if it has one, so
   * a menu opened from a drawer or dialog sits above it and can still be used.
   * It grows out of the button or point it opened from and fades as it closes (global transitions: ContextMenu wraps it
   * in a {#key}, so local ones would not run when the menu opens or closes).
   */
  import { tick, untrack } from 'svelte'
  // oxlint-disable-next-line import/no-self-import -- a recursive component: importing itself is how Svelte 5 renders its own submenu
  import MenuList from './MenuList.svelte'
  import Icon from '../Icon.svelte'
  import { topLayer } from '../../lib/dom.js'
  import { pop } from '../../lib/motion.js'

  let { items, x, y, flipX = x, label, opener = null, level = 0, autofocus = true, onclose, onback = null, onenter = null } = $props()

  let sub = $state(null) // { index, x, y, flipX }
  const SUB_OPEN = 100 // ms the pointer rests on an item before its submenu opens
  const SUB_CLOSE = 300 // ms before an open submenu closes once the pointer is on an item without one
  /** @type {ReturnType<typeof setTimeout> | undefined} */
  let subTimer
  /** @type {number | null | undefined} the submenu a timer is about to show (null: none) */
  let pending
  $effect(() => () => clearTimeout(subTimer))
  let menuEl = $state()
  // The keyboard moved the highlight last: its item is ringed, and the item under a still pointer stops showing its
  // hover, so only one item is lit. The next pointer move hands the highlight back to the pointer, without the ring.
  // Not :focus-visible: once a key has been pressed, the browser counts the focus() that follows the pointer as the
  // keyboard's too. True as it opens, so a menu opened from the keyboard rings its first item (from the pointer, that
  // item isn't :focus-visible).
  let keying = $state(true)
  // Toggle items flipped while the menu is open (by index), so the switch moves without the caller rebuilding the items.
  let toggled = $state([])
  const isOn = (i) => toggled[i] ?? !!items[i].checked
  // What it grows out of: the button it opened from, else the point. Taken as it opens, since closing clears the menu state.
  const origin = untrack(() => (level === 0 && opener ? opener : { x, y }))
  const buttons = $state([])
  const usable = $derived(items.map((it, i) => (it.separator || it.disabled ? -1 : i)).filter((i) => i >= 0))

  /** Attachment: measures the menu once rendered (off-screen, so its size isn't squeezed by the viewport edge), then
   *  keeps it inside the viewport. Runs again if the position or items change. */
  function place(node) {
    node.style.left = node.style.top = '-9999px'
    const r = node.getBoundingClientRect()
    let left = x,
      top = y
    if (left + r.width > innerWidth - 8) left = flipX - r.width
    if (top + r.height > innerHeight - 8) top = innerHeight - 8 - r.height
    // On whole device pixels: a submenu placed from its item's box lands on fractions of one, where text snaps to the
    // pixel grid but borders (a check box's) don't, so the two drift apart by up to half a pixel.
    const snap = (v) => Math.round(Math.max(8, v) * devicePixelRatio) / devicePixelRatio
    node.style.left = `${snap(left)}px`
    node.style.top = `${snap(top)}px`
    if (autofocus) tick().then(() => focusAt(usable[0]))
  }

  function focusAt(i, options) {
    if (i == null) return
    buttons[i]?.focus(options)
  }

  function step(from, delta) {
    if (!usable.length) return
    const at = usable.indexOf(from)
    const next = at < 0 ? (delta > 0 ? 0 : usable.length - 1) : (at + delta + usable.length) % usable.length
    keyTo(usable[next])
  }

  /** The keyboard moved onto item i. As the pointer does, it shows the item's submenu without going into it (→ or
   *  Enter does), but at once, and closes the one it left at once too. */
  function keyTo(i) {
    if (i == null) return
    focusAt(i)
    if (items[i].children) {
      if (sub?.index !== i) openSub(i)
    } else if (sub) {
      holdSub()
      sub = null
    }
  }

  function openSub(i, focus = false) {
    holdSub()
    const r = buttons[i].getBoundingClientRect()
    sub = { index: i, x: r.right - 4, y: r.top - 5, flipX: r.left + 4, focus }
  }

  function activate(i, e) {
    const item = items[i]
    if (item.children) {
      e?.preventDefault()
      return openSub(i, true)
    }
    // A toggle flips in place and the menu stays open, so its switch can be seen to move and pressed again.
    if (item.toggle) {
      const on = !isOn(i)
      toggled[i] = on
      item.action?.(on)
      return
    }
    item.action?.()
    onclose()
  }

  function onkeydown(e) {
    const i = buttons.indexOf(document.activeElement)
    switch (e.key) {
      case 'ArrowDown':
        step(i, 1)
        break
      case 'ArrowUp':
        step(i, -1)
        break
      case 'Home':
        keyTo(usable[0])
        break
      case 'End':
        keyTo(usable.at(-1))
        break
      case 'ArrowRight':
        if (items[i]?.children) openSub(i, true)
        break
      case 'ArrowLeft':
        if (onback) onback()
        break
      case 'Escape':
        if (onback) onback()
        else onclose()
        break
      case 'Tab':
        onclose()
        break
      default:
        // Type-ahead: jump to the next item starting with that letter.
        if (e.key.length === 1 && /\S/.test(e.key)) {
          const k = e.key.toLowerCase()
          const order = usable.slice(usable.indexOf(i) + 1).concat(usable.slice(0, usable.indexOf(i) + 1))
          keyTo(order.find((j) => items[j].label.toLowerCase().startsWith(k)))
        } else return
    }
    keying = true
    e.preventDefault()
    e.stopPropagation()
  }

  /** The pointer moved over item i. Focus follows the pointer (so the keyboard carries on from where it is), on every
   *  move rather than on entering, so an item the keyboard has just left takes the highlight back as soon as the mouse
   *  moves. The highlight itself is painted by :hover in the same frame; focus only has to catch up. */
  function hover(i) {
    keying = false
    subLater(items[i].children && !items[i].disabled ? i : null)
    if (items[i].disabled) release()
    else if (document.activeElement !== buttons[i]) focusAt(i, { preventScroll: true })
  }

  /** The pointer wants item i's submenu (null: none) shown: after a moment, once per change of mind. */
  function subLater(i) {
    if (i === pending) return
    holdSub()
    if (i === (sub?.index ?? null)) return
    // Already browsing submenus: the next one replaces the open one straight away.
    if (sub && i != null) return openSub(i)
    pending = i
    subTimer = setTimeout(
      () => {
        pending = undefined
        if (i == null) sub = null
        else openSub(i)
      },
      i == null ? SUB_CLOSE : SUB_OPEN,
    )
  }

  /** Keeps the submenu as it is. */
  function holdSub() {
    clearTimeout(subTimer)
    pending = undefined
  }

  /** Nothing of this menu is under the pointer: drop the highlight, keeping focus in the menu for the keyboard. The
   *  submenu stays as it is (the pointer may be on its way into it). */
  function leave() {
    holdSub()
    release()
  }

  function release() {
    if (buttons.includes(document.activeElement)) menuEl?.focus({ preventScroll: true })
  }
</script>

<div
  bind:this={menuEl}
  class="ctx-menu"
  class:keying
  role="menu"
  aria-label={label}
  tabindex="-1"
  {@attach topLayer(opener)}
  {@attach place}
  transition:pop|global={{ from: origin, start: 0.96, distance: 0 }}
  {onkeydown}
  onpointerenter={() => onenter?.()}
  onpointerleave={leave}
  oncontextmenu={(e) => e.preventDefault()}
>
  {#each items as item, i (i)}
    {#if item.separator}
      <div class="sep" role="separator"></div>
    {:else if item.href}
      <a
        bind:this={buttons[i]}
        class="item"
        role="menuitem"
        tabindex="-1"
        href={item.href}
        target="_blank"
        rel="noopener"
        onclick={() => activate(i)}
        onpointermove={() => hover(i)}
      >
        <span class="check" aria-hidden="true"
          >{#if item.icon}<Icon name={item.icon} size="sm" />{/if}</span
        >
        <span class="label">{item.label}</span>
        <span class="hint"><Icon name="external" size="sm" /></span>
      </a>
    {:else}
      <button
        bind:this={buttons[i]}
        type="button"
        class="item"
        class:danger={item.danger}
        class:open={sub?.index === i}
        role={item.toggle ? 'menuitemcheckbox' : item.checked !== undefined ? 'menuitemradio' : 'menuitem'}
        aria-checked={item.toggle ? isOn(i) : item.checked}
        aria-haspopup={item.children ? 'menu' : undefined}
        aria-expanded={item.children ? sub?.index === i : undefined}
        disabled={item.disabled}
        tabindex="-1"
        onclick={(e) => activate(i, e)}
        onpointermove={() => hover(i)}
      >
        <span class="check"
          >{#if item.checked !== undefined && !item.toggle}<span class="box" aria-hidden="true"><Icon name="checkBold" size="sm" /></span
            >{:else if item.icon}<Icon name={item.icon} size="sm" />{/if}</span
        >
        <span class="label">{item.label}</span>
        {#if item.toggle}<span class="knob" aria-hidden="true"></span>{:else if item.children}<span class="hint"><Icon name="caretRight" size="sm" /></span>{:else if item.hint}<span class="hint">{item.hint}</span>{/if}
      </button>
    {/if}
  {/each}
</div>

{#if sub}
  {#key sub.index}
    <MenuList
      items={items[sub.index].children}
      x={sub.x}
      y={sub.y}
      flipX={sub.flipX}
      label={items[sub.index].label}
      {opener}
      level={level + 1}
      autofocus={sub.focus}
      {onclose}
      onenter={holdSub}
      onback={() => {
        const i = sub.index
        holdSub()
        sub = null
        focusAt(i)
      }}
    />
  {/key}
{/if}

<style>
  .ctx-menu {
    position: fixed;
    z-index: var(--z-menu);
    min-width: 220px;
    max-width: min(340px, calc(100dvw - 16px));
    max-height: calc(100dvh - 16px);
    overflow-y: auto;
    overscroll-behavior: contain;
    border: 1px solid transparent;
    background:
      linear-gradient(var(--elevated), var(--elevated)) padding-box,
      var(--edge-grad-float);
    color: var(--fg);
    border-radius: var(--r-lg);
    padding: 4px;
    box-shadow: var(--shadow);
    font-size: 13px;
  }
  .ctx-menu:focus {
    outline: none;
  }
  .item {
    all: unset;
    box-sizing: border-box;
    width: 100%;
    display: grid;
    grid-template-columns: 16px 1fr auto;
    align-items: center;
    gap: 8px;
    min-height: 32px;
    padding: 0 var(--space-3) 0 var(--space-2);
    border-radius: var(--r-sm);
    cursor: pointer;
    color: var(--fg);
    font-weight: var(--w-medium);
    text-decoration: none;
  }
  /* The item under the pointer lights up on :hover, painted in the frame the pointer lands on, and the one the
     keyboard is on by :focus (focus follows the pointer, so it is usually the same item). The item whose submenu is
     open stays lit while the pointer or keyboard is in that submenu, or off the menu, but not while another item here
     is under them. */
  .item:focus,
  .ctx-menu:not(.keying) .item:not(:disabled):hover,
  .ctx-menu:not(:has(.item:is(:hover, :focus))) .item.open {
    background: var(--control-3);
    outline: none;
  }
  .item :global(.icon) {
    color: var(--muted);
  }
  .keying .item:focus-visible {
    box-shadow: inset 0 0 0 2px var(--accent);
  }
  .item:disabled {
    color: var(--muted);
    opacity: 0.6;
  }
  .danger {
    color: var(--danger);
  }
  /* A danger item's icon is in its red too, not the muted grey of the others. Named, not currentColor: the icon sits
     in .check, which is in the accent colour. */
  .danger :global(.icon) {
    color: var(--danger);
  }
  .check {
    display: inline-flex;
    color: var(--accent);
  }
  /* A checkable item's box, as OptionList's: hidden on items that are neither checked nor under the pointer or
     keyboard, so a column of empty boxes doesn't crowd the menu; brand-filled with a tick once checked. */
  .box {
    display: grid;
    place-items: center;
    width: 16px;
    height: 16px;
    box-sizing: border-box;
    border: 1px solid var(--faint);
    border-radius: calc(var(--r-sm) - 2px);
    background: var(--control-1);
    opacity: 0;
    transition: opacity var(--dur-fast) var(--ease-out);
  }
  .box :global(.icon) {
    color: var(--accent-ink);
    opacity: 0;
    scale: 0.5;
    transition:
      opacity var(--dur) var(--ease-out),
      scale var(--dur) var(--ease-out);
  }
  .item:focus .box,
  .ctx-menu:not(.keying) .item:hover .box,
  [aria-checked='true'] .box {
    opacity: 1;
  }
  [aria-checked='true'] .box {
    border-color: var(--brand);
    background: var(--brand);
  }
  [aria-checked='true'] .box :global(.icon) {
    opacity: 1;
    scale: 1;
  }
  @media (forced-colors: active) {
    .box {
      opacity: 1;
      border-color: CanvasText;
    }
    [aria-checked='true'] .box {
      background: Highlight;
    }
  }
  .label {
    overflow: clip;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .hint {
    display: inline-flex;
    color: var(--faint);
    font-size: 12px;
    font-weight: 400;
    font-family: var(--font-data);
    font-variant-numeric: tabular-nums;
  }
  /* A toggle item's switch: the track and knob of inputs/Switch, which can't be used itself (a button inside a button). */
  .knob {
    position: relative;
    width: 28px;
    height: 16px;
    border-radius: var(--r-pill);
    background: var(--control-4);
    box-shadow:
      inset 0 0 0 1px var(--line),
      var(--sunken-shadow);
  }
  .knob::after {
    content: '';
    position: absolute;
    top: 2px;
    left: 2px;
    width: 12px;
    height: 12px;
    border-radius: 50%;
    background: var(--knob);
    box-shadow: var(--knob-shadow);
    transition: translate var(--dur) var(--ease-out);
  }
  [aria-checked='true'] > .knob {
    background: var(--brand);
    box-shadow: none;
  }
  [aria-checked='true'] > .knob::after {
    translate: 12px 0;
  }
  .sep {
    height: 1px;
    background: var(--line);
    margin: 4px -4px;
  }
</style>
