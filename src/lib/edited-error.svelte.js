import { untrack } from 'svelte'

/**
 * A field's error message from the app, put away once the field is edited: the message was about the value it had
 * when it arrived, so from the moment the value differs it is no longer shown (or marked with aria-invalid), until the
 * app sends a different message, or the value goes back to the one it was about. The fields use it on their `error`.
 *
 *   const appError = editedError(() => error, () => value)
 *   <FieldLabel error={appError.current} … />   <input {@attach invalid(appError.current && errorId)} … />
 *
 * error(): the app's message, '' while there is none. value(): what the field holds (anything JSON can compare: text,
 * an array of tags, a pair of dates).
 * current: the message, or '' once the value has changed since it arrived.
 * show(): shows it again for the value as it is now (a text field whose form is validated again with the same message
 * still set).
 *
 * @param {() => string | null | undefined} error
 * @param {() => unknown} value
 */
export function editedError(error, value) {
  /** The value the current message is about: the one the field held when the message arrived. */
  let about = $derived.by(() => {
    void error()
    return untrack(() => key(value()))
  })
  const current = $derived(error() && key(value()) === about ? error() || '' : '')
  return {
    get current() {
      return current
    },
    show() {
      about = untrack(() => key(value()))
    },
  }
}

/** A comparable form of a value: its JSON (so a new array with the same items is the same value). @param {unknown} v */
function key(v) {
  try {
    return JSON.stringify($state.snapshot(v)) ?? String(v)
  } catch {
    return String(v)
  }
}
