<script>
  /**
   * A list of short values (tags) edited in one field: what is typed turns into a tag as soon as a separator is typed,
   * on Enter, on paste, and when the field is left. Each tag has an × to remove it. Duplicates are dropped.
   *
   *   <TagInput bind:value={names} id="names" label="Names" placeholder="Add a name" separator={/[\s,]+/} />
   *
   * Props:
   *   value (bindable): the tags, an array of strings. Changes only by whole tags, so it can be saved on every change.
   *   id, label, hideLabel, placeholder, info (an ⓘ next to the label, see InfoTip), note (dimmed text after the label, such as '(optional)'), error (a message from the app).
   *   separator: a RegExp for what splits typed text into tags (default commas and line breaks).
   *   normalize(text): turns typed text into a tag (default: trimmed). Return '' to drop it.
   *   validate(tag): a message when the tag isn't allowed, else ''. A rejected tag stays in the input, with the
   *     message on the ⊗ after the label, so it can be fixed.
   * Keyboard: Backspace or ← at the start of the input selects the last tag; ← and → move between tags and back to the
   * input; Backspace or Delete removes the selected tag; Escape clears what is typed; typing goes back to the input.
   * Clicking a tag selects it. Ctrl+Z (⌘Z) undoes the last change to the field, tags and typed text alike, and
   * Ctrl+Shift+Z or Ctrl+Y (⇧⌘Z) redoes it; the history is the field's own and these keys go no further while it has
   * the focus. The app setting `value` itself clears that history. Additions and removals are announced to screen readers.
   * Other attributes and attachments go to the <input>.
   */
  import { tick } from 'svelte'
  import Button from '../Button.svelte'
  import FieldLabel from './FieldLabel.svelte'
  import { flip, scale, durations } from '../../lib/motion.js'
  import { composing } from '../../lib/dom.js'
  import { announce } from '../../lib/announce.js'
  import { invalid } from '../../lib/invalid.js'
  import { editedError } from '../../lib/edited-error.svelte.js'
  import { UndoHistory, undoCommand, sameItems } from '../../lib/undo.js'

  /**
   * @typedef {object} Props
   * @property {string[]} [value] bindable
   * @property {string} id
   * @property {string} label
   * @property {boolean} [hideLabel]
   * @property {string} [placeholder]
   * @property {string} [info]
   * @property {string} [note] dimmed text after the label, e.g. '(optional)'
   * @property {string} [error]
   * @property {RegExp} [separator]
   * @property {(text: string) => string} [normalize]
   * @property {((tag: string) => string | null | undefined) | null} [validate]
   */
  /** @type {Props & Omit<import('svelte/elements').HTMLInputAttributes, keyof Props>} */
  let {
    value = $bindable([]),
    id,
    label,
    hideLabel = false,
    placeholder = '',
    info = '',
    note = '',
    error = '',
    separator = /[,\n]+/,
    normalize = (text) => text.trim(),
    validate = null,
    ...rest
  } = $props()

  let input = $state()
  let box = $state()
  let draft = $state('')
  let rejected = $state('') // validate's message for the text left in the input
  // The app's message goes once the tags or the typed text change (see lib/edited-error.svelte.js).
  const appError = editedError(() => error, () => [value, draft])
  const problem = $derived(rejected || appError.current)

  // Undo history, the field's own (lib/undo.js): tags added or removed, a paste, Escape, typing a run at a time.
  /** @typedef {{ value: string[], draft: string, start: number, end: number, selected: string | null }} Snapshot */
  /** @type {UndoHistory<Snapshot>} */
  const history = new UndoHistory({
    snapshot,
    same: (a, b) => a.draft === b.draft && sameItems(a.value, b.value),
    value: () => value,
  })
  /** @typedef {{ state: Snapshot, recorded: boolean }} Before */
  /** @type {Before | null} the state before the input event about to arrive (from beforeinput) */
  let before = null

  /** @returns {Snapshot} */
  function snapshot() {
    const active = /** @type {HTMLElement | null} */ (document.activeElement)
    const selected = box?.contains(active) ? (active?.closest('[data-tag]')?.getAttribute('data-tag') ?? null) : null
    return { value: [...value], draft, start: input?.selectionStart ?? draft.length, end: input?.selectionEnd ?? draft.length, selected }
  }

  function setValue(next) {
    value = next
    history.own()
  }

  /** Makes the change about to happen a step, unless the input event that led to it (`pre`) already is one. */
  function checkpoint(/** @type {Before | null} */ pre) {
    if (!pre) history.record()
    else if (!pre.recorded) history.record(pre.state)
    else history.endRun()
  }

  /** Undoes or redoes a step, putting back its tags, text and focus. @param {'undo' | 'redo'} command */
  function travel(command) {
    const entry = command === 'undo' ? history.undo() : history.redo()
    if (!entry) return
    const added = entry.value.filter((tag) => !value.includes(tag))
    const removed = value.filter((tag) => !entry.value.includes(tag))
    setValue([...entry.value])
    draft = entry.draft
    rejected = ''
    const said = [added.length && `Added ${added.join(', ')}`, removed.length && `Removed ${removed.join(', ')}`].filter(Boolean)
    if (said.length) announce(said.join('. '), { delay: 0 })
    void tick().then(() => {
      if (entry.selected != null && value.includes(entry.selected)) return focusAt(value.indexOf(entry.selected))
      input?.focus()
      input?.setSelectionRange(entry.start, entry.end)
    })
  }

  /** Turns the typed text into tags. `all`: the last piece too (Enter, paste, leaving); otherwise it may still be typed.
   *  Pieces validate turns down stay in the input. `pre`: the input event's state before it, when one led here. */
  function commit(all, /** @type {Before | null} */ pre = null) {
    const pieces = draft.split(separator)
    const unfinished = all ? '' : pieces.pop()
    const next = [...value]
    const refused = []
    rejected = ''
    for (const piece of pieces) {
      const tag = normalize(piece)
      if (!tag) continue
      const message = validate?.(tag)
      if (message) {
        refused.push(piece.trim())
        rejected = message
        announce(message, { delay: 0 })
      } else if (!next.includes(tag)) next.push(tag)
    }
    const left = [...refused, unfinished].filter(Boolean).join(', ')
    if (next.length === value.length && left === draft) return
    checkpoint(pre)
    if (next.length !== value.length) {
      announce(`Added ${next.slice(value.length).join(', ')}`, { delay: 0 })
      setValue(next)
    }
    draft = left
  }

  function remove(i, focusAfter) {
    const tag = value[i]
    history.record()
    setValue(value.filter((_, j) => j !== i))
    announce(`Removed ${tag}`, { delay: 0 })
    // Once the list has updated, focus where the selection goes next.
    void tick().then(() => focusAt(focusAfter))
  }

  /** Focuses tag i, or the input when there is no such tag. Found by its text: a removed tag may still be fading out. */
  function focusAt(i) {
    const tag = value[i]
    if (tag != null) box?.querySelector(`[data-tag="${CSS.escape(tag)}"]`)?.focus()
    else input?.focus()
  }

  // Before the input changes: Undo and Redo from the browser's menus become the field's own, and the state before an
  // edit becomes an undo step when the edit starts one.
  function onbeforeinput(e) {
    const command = undoCommand(e)
    if (command) {
      e.preventDefault()
      travel(command)
    } else before = history.edit(e, input)
  }

  function oninput(e) {
    const pre = before
    before = null
    // Text still being composed (IME) isn't split into tags until it is confirmed.
    if (!e.isComposing) {
      rejected = ''
      if (e.inputType === 'insertFromPaste') commit(true, pre)
      else if (separator.test(draft)) commit(false, pre)
    }
    history.edited(input)
  }

  function onInputKeydown(e) {
    // Enter, Esc and Backspace inside an IME composition belong to the input method.
    if (composing(e)) return
    const atStart = input.selectionStart === 0 && input.selectionEnd === 0
    if (e.key === 'Enter' && draft.trim()) {
      e.preventDefault()
      commit(true)
    } else if (e.key === 'Escape' && draft) {
      e.preventDefault()
      e.stopPropagation()
      history.record()
      draft = ''
      rejected = ''
    } else if ((e.key === 'Backspace' || e.key === 'ArrowLeft') && atStart && value.length) {
      e.preventDefault()
      focusAt(value.length - 1)
    }
  }

  // Undo and redo anywhere in the field, its own history only: the keys go no further, so a page-wide undo doesn't
  // run while the field has the focus.
  function onBoxKeydown(e) {
    const command = undoCommand(e)
    if (!command) return onTagKeydown(e)
    e.preventDefault()
    e.stopPropagation()
    travel(command)
  }

  // Keys on a selected tag (handled on the box: a tag is a list item, not a control of its own).
  function onTagKeydown(e) {
    const tag = e.target.dataset?.tag
    if (tag == null) return
    const i = value.indexOf(tag)
    if (e.key === 'Backspace') {
      e.preventDefault()
      remove(i, i > 0 ? i - 1 : value.length > 1 ? 0 : -1)
    } else if (e.key === 'Delete') {
      e.preventDefault()
      remove(i, i < value.length - 1 ? i : -1)
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault()
      if (i > 0) focusAt(i - 1)
    } else if (e.key === 'ArrowRight') {
      e.preventDefault()
      focusAt(i + 1)
    } else if (e.key === 'Escape') {
      e.preventDefault()
      e.stopPropagation()
      focusAt(-1)
    } else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      // Typing goes back to the input; the key lands there.
      focusAt(-1)
    }
  }

  // Leaving the whole field (not just moving between its tags and input) commits what was typed.
  function onfocusout(e) {
    if (!e.currentTarget.contains(e.relatedTarget) && draft.trim()) commit(true)
  }
</script>

<div class="field">
  <FieldLabel for={id} id="{id}-label" {label} {note} {info} {hideLabel} error={problem} onerrordismiss={() => input?.focus()} />
  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
  <div bind:this={box} class="box field-box" {onfocusout} onkeydown={onBoxKeydown} onclick={(e) => e.target === e.currentTarget && input.focus()}>
    <ul aria-labelledby="{id}-label">
      {#each value as tag, i (tag)}
        <li
          data-tag={tag}
          class="tag"
          tabindex="-1"
          animate:flip={{ duration: durations.short4 }}
          transition:scale={{ start: 0.85, duration: durations.short3 }}
        >
          <span class="text">{tag}</span>
          <Button iconOnly small icon="x" label="Remove" class="remove" tabindex={-1} aria-label="Remove {tag}" onclick={() => remove(i, -1)} />
        </li>
      {/each}
    </ul>
    <input
      {id}
      bind:this={input}
      bind:value={draft}
      {...rest}
      type="text"
      placeholder={value.length ? '' : placeholder}
      autocomplete="off"
      spellcheck="false"
      autocapitalize="none"
      autocorrect="off"
      aria-describedby="{id}-keys"
      {@attach invalid(problem && `${id}-error`)}
      {onbeforeinput}
      {oninput}
      onkeydown={onInputKeydown}
    />
  </div>
  <span id="{id}-keys" class="sr-only">Enter or a comma adds what is typed. Backspace selects the last one; Backspace again removes it.</span>
</div>

<style>
  .field {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: 3px;
    min-width: min(100%, 240px);
  }
  /* The same box as TextField, wrapping its tags and the input onto as many rows as they need. Its width doesn't
     follow the tags (contain): where the field sizes to its content (a flex row), it keeps its 240px and the tags
     wrap, rather than widening with every tag added. */
  .box {
    contain: inline-size;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px;
    min-height: var(--control-h);
    padding: 3px 6px 3px 4px;
    cursor: text;
  }
  /* The list's items flow in the box's own rows, beside the input. */
  ul {
    display: contents;
  }
  .tag {
    display: inline-flex;
    align-items: center;
    max-width: 100%;
    min-height: 24px;
    padding-left: 8px;
    cursor: default;
    border-radius: var(--r-pill);
    background: var(--fill-3);
    box-shadow: inset 0 0 0 1px var(--line);
    font-size: 12px;
    font-weight: var(--w-medium);
    color: var(--fg);
    outline: none;
  }
  /* The selected tag: the one Backspace or Delete would remove. */
  .tag:focus {
    background: var(--accent-soft);
    box-shadow: inset 0 0 0 1px var(--accent-line);
  }
  .text {
    min-width: 0;
    overflow: clip;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  /* A 24px target with an 18px circle drawn inside it (the padding keeps the fill off the edge). */
  .tag :global(.remove) {
    padding: 3px;
    background-clip: content-box;
  }
  input {
    all: unset;
    flex: 1 1 80px;
    min-width: 80px;
    padding: 3px 0 3px 6px;
    font-size: 13px;
    color: var(--fg);
  }
  input::placeholder {
    color: var(--faint);
    opacity: 1;
  }
</style>
