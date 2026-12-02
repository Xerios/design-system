// Undo and redo a component keeps for itself (TagInput's tags and text, OptionList's ticks and search): the browser's
// own history only knows the text in one input, and loses even that when a script sets it.
//
//   const history = new UndoHistory({ snapshot: () => ({ value: [...value], text }), value: () => value })
//   history.record()                         // before a change that is a step of its own
//   value = next; history.own()              // after setting the value the app can also set
//   const back = history.undo()              // the state to restore, or undefined; history.redo() likewise
//   onkeydown: const command = undoCommand(e)  // 'undo' | 'redo' | null
//   <input onbeforeinput={(e) => undoCommand(e) ? … : history.edit(e, e.currentTarget)}
//          oninput={(e) => history.edited(e.currentTarget)}>
//
// An entry is the state before one step. Typing makes a step a run at a time (history.edit): letters in a row up to
// a space, deletions in a row, one IME composition, so long as the caret stays where the run left it.
// snapshot(): the component's state now (whatever it needs to restore). same(a, b): whether two states show the same
// thing, so an undo that would change nothing is skipped. limit: the steps kept (default 100).
// value(): the value an app can also set (a bindable prop). Setting it from the app drops the history, which would
// otherwise undo the app's change; call own() after the component sets it itself. Arrays compare by their items.

/**
 * What a key press or an input event asks of a history: Ctrl+Z or ⌘Z undoes; Ctrl+Shift+Z, ⇧⌘Z or Ctrl+Y redoes;
 * the browser's Undo and Redo menu items reach an editable field as beforeinput (historyUndo, historyRedo).
 * Handle it (preventDefault, and stopPropagation to keep it in the component) and do nothing else with the event.
 * @param {KeyboardEvent | InputEvent} e
 * @returns {'undo' | 'redo' | null}
 */
export function undoCommand(e) {
  if (e.type === 'beforeinput') {
    const type = /** @type {InputEvent} */ (e).inputType
    return type === 'historyUndo' ? 'undo' : type === 'historyRedo' ? 'redo' : null
  }
  const k = /** @type {KeyboardEvent} */ (e)
  if (!(k.ctrlKey || k.metaKey) || k.altKey || k.isComposing || k.keyCode === 229) return null
  const key = k.key.toLowerCase()
  if (key === 'z') return k.shiftKey ? 'redo' : 'undo'
  if (key === 'y' && !k.shiftKey && !k.metaKey) return 'redo'
  return null
}

/** Arrays by their items, anything else by identity. */
export const sameItems = (/** @type {any} */ a, /** @type {any} */ b) =>
  Array.isArray(a) && Array.isArray(b) ? a.length === b.length && a.every((x, i) => Object.is(x, b[i])) : Object.is(a, b)

const copy = (/** @type {any} */ v) => (Array.isArray(v) ? [...v] : v)

/**
 * @template S
 * @typedef {object} UndoOptions
 * @property {() => S} snapshot the state now
 * @property {(a: S, b: S) => boolean} [same] whether two states show the same thing (default: never)
 * @property {() => any} [value] the value an app can also set
 * @property {number} [limit]
 */

/** @template S */
export class UndoHistory {
  /** @type {S[]} */
  #past = []
  /** @type {S[]} */
  #future = []
  /** @type {{ kind: string, caret?: number | null } | null} the typing run the latest step covers */
  #run = null
  /** @type {{ value: any } | null} the value as the component last set it */
  #mine = null
  #snapshot
  #same
  #value
  #limit

  /** @param {UndoOptions<S>} options */
  constructor({ snapshot, same = () => false, value, limit = 100 }) {
    this.#snapshot = snapshot
    this.#same = same
    this.#value = value
    this.#limit = limit
  }

  get canUndo() {
    return this.#past.length > 0
  }
  get canRedo() {
    return this.#future.length > 0
  }

  /** Records `state` (by default the state now) as a step, before a change. Ends the typing run; clears redo. */
  record(state = this.#snapshot()) {
    this.#check()
    this.#past.push(state)
    if (this.#past.length > this.#limit) this.#past.shift()
    this.#future.length = 0
    this.#run = null
  }

  /** Ends the typing run: the next edit starts a step of its own. */
  endRun() {
    this.#run = null
  }

  /** @returns {S | undefined} the state to restore, after which the component calls own() if it set the value */
  undo() {
    return this.#step(this.#past, this.#future)
  }
  /** @returns {S | undefined} */
  redo() {
    return this.#step(this.#future, this.#past)
  }

  clear() {
    // In place: an undo under way holds these arrays.
    this.#past.length = 0
    this.#future.length = 0
    this.#run = null
  }

  /** After the component sets the value itself: the history stays. */
  own() {
    if (this.#value) this.#mine = { value: copy(this.#value()) }
  }

  /**
   * From a field's beforeinput (not an undo command): records the state before this edit as a step, unless the edit
   * continues the typing run. Call edited(field) from the input event that follows.
   * @param {InputEvent} e
   * @param {HTMLInputElement | HTMLTextAreaElement} field
   * @returns {{ state: S, recorded: boolean }} the state before the edit, and whether it is a step: an edit that turns
   *   into more (text becoming a tag) records `state` itself when it wasn't
   */
  edit(e, field) {
    const kind =
      e.inputType === 'insertCompositionText' ? 'compose'
      : e.inputType === 'insertText' ? 'type'
      : e.inputType.startsWith('delete') ? 'delete'
      : 'other'
    const run = this.#run
    const continues =
      run != null &&
      run.kind === kind &&
      kind !== 'other' &&
      // A composition rewrites its own text, so the caret can move within it.
      (kind === 'compose' || (field.selectionStart === field.selectionEnd && run.caret === field.selectionStart))
    const state = this.#snapshot()
    if (!continues) this.record(state)
    // A space ends a word: the next letter starts a step of its own.
    this.#run = kind === 'other' || (kind === 'type' && /\s/.test(e.data ?? '')) ? null : { kind }
    return { state, recorded: !continues }
  }

  /** From the input event after edit(): where the run's caret is now. @param {HTMLInputElement | HTMLTextAreaElement} field */
  edited(field) {
    if (this.#run) this.#run.caret = field.selectionStart
  }

  /** @param {S[]} from @param {S[]} to */
  #step(from, to) {
    this.#check()
    const now = this.#snapshot()
    let entry
    // Steps that would change nothing (a separator typed after text that was refused) are skipped.
    do {
      entry = from.pop()
    } while (entry !== undefined && this.#same(entry, now))
    if (entry === undefined) return undefined
    to.push(now)
    this.#run = null
    return entry
  }

  /** Drops the history when the app has set the value since the component last did. */
  #check() {
    if (!this.#value) return
    const value = this.#value()
    if (this.#mine && !sameItems(value, this.#mine.value)) this.clear()
    this.#mine = { value: copy(value) }
  }
}
