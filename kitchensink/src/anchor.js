/**
 * Attachment for the element holding the page's content (the window scrolls, not it): keeps what is in view where it
 * is while the content reflows, as on a window resize or when the narrow layout swaps in. The browser's own scroll
 * anchoring gives up on this page when it crosses the narrow breakpoint (the side inset changes there, and a padding or
 * margin change above the content suppresses it), so it is turned off and done here instead: after each scroll it notes
 * the first heading or Case at the top of the window and how far from the top it sits; when the content's size changes
 * it scrolls that one back to the same spot.
 *
 *   <main {@attach keepInView}>…</main>
 *
 * @param {HTMLElement} node
 */
export function keepInView(node) {
  const root = document.documentElement
  const before = root.style.overflowAnchor
  root.style.overflowAnchor = 'none'

  // What can anchor: area headings and intros, each Case, and a Demo's single frame (one without Cases). Not a Demo's
  // own heading, which is sticky.
  const ANCHORS = 'h2, .intro, .case, .examples:not(:has(> .case))'
  /** @type {{ el: Element, top: number } | null} */
  let anchor = null
  let size = ''
  let frame = 0

  const sizeOf = () => {
    const { width, height } = node.getBoundingClientRect()
    return `${width}x${height}`
  }

  function note() {
    frame = 0
    // The content has changed size since the last note: this scroll came from the reflow, not from the reader. Leave
    // the anchor as it was, for the resize observer to put back.
    if (sizeOf() !== size) return
    anchor = null
    for (const el of node.querySelectorAll(ANCHORS)) {
      const { top, bottom } = el.getBoundingClientRect()
      if (bottom > 0) {
        anchor = { el, top }
        break
      }
    }
  }

  function restore() {
    if (anchor?.el.isConnected) {
      const shift = anchor.el.getBoundingClientRect().top - anchor.top
      if (Math.abs(shift) >= 1) window.scrollBy({ top: shift, behavior: 'instant' })
    }
    size = sizeOf()
    note()
  }

  const onscroll = () => {
    frame ||= requestAnimationFrame(note)
  }
  const observer = new ResizeObserver(restore)
  observer.observe(node)
  window.addEventListener('scroll', onscroll, { passive: true })

  return () => {
    observer.disconnect()
    window.removeEventListener('scroll', onscroll)
    cancelAnimationFrame(frame)
    root.style.overflowAnchor = before
  }
}
