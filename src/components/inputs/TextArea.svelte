<script>
  /**
   * Multi-line text field matching TextField (Linear's composer): the shared .field-box (faint fill, inset hairline
   * with a lit top edge, 8px corners, accent hairline and ring while focused). Grows with its content up to 40% of the window, then scrolls; resizable.
   * Other props (placeholder, events, autofocus, data-*) go to the <textarea>. Call focus() to jump into it.
   * error: a message from the app; the field is marked invalid (aria-invalid) and shows it in a bubble on a red ⊗ after the label (see FieldLabel), which can be dismissed and opened again from the ⊗. Native constraints (`required`,
   * `minlength`…) report the browser's own message the same way. See lib/validity.js.
   * info: what the field is for or how to fill it, behind an ⓘ next to the label (see InfoTip).
   * note: dimmed text after the label, such as '(optional)' (see .label-note); screen readers read it as part of the label.
   */
  import FieldLabel from './FieldLabel.svelte'
  import { validity } from '../../lib/validity.js'
  import { invalid } from '../../lib/invalid.js'
  import { editedError } from '../../lib/edited-error.svelte.js'
  /**
   * @typedef {object} Props
   * @property {string} [value] bindable
   * @property {string} id
   * @property {string} label
   * @property {boolean} [hideLabel]
   * @property {number} [rows]
   * @property {string} [error]
   * @property {string} [info]
   * @property {string} [note] dimmed text after the label, e.g. '(optional)'
   */
  /** @type {Props & Omit<import('svelte/elements').HTMLTextareaAttributes, keyof Props>} */
  let { value = $bindable(''), id, label, hideLabel = false, rows = 3, error = '', info = '', note = '', ...rest } = $props()
  let area = $state()
  let native = $state('') // the browser's message for a failed native constraint
  // The app's message goes once the text is edited (and comes back if the form is validated with it still set).
  const appError = editedError(() => error, () => value)
  const problem = $derived(appError.current || native)
  export const focus = () => area?.focus()
</script>

<div class="field">
  <FieldLabel for={id} {label} {note} {info} {hideLabel} error={problem} onerrordismiss={() => area?.focus()} />
  <!-- The box draws the field; the textarea inside is bare. -->
  <div class="box field-box">
    <!-- svelte-ignore a11y_autofocus -->
    <textarea
      {id}
      {rows}
      bind:this={area}
      bind:value
      {...rest}
      {@attach invalid(problem && `${id}-error`)}
      {@attach validity(
        () => error,
        (message) => (native = message),
        appError.show,
      )}></textarea>
  </div>
</div>

<style>
  .field {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: 3px;
    min-width: min(100%, 240px);
  }
  /* Its width doesn't follow the text (contain): field-sizing would otherwise widen it with every long line where
     the field sizes to its content (a flex row). It keeps its 240px and grows only downward. */
  .box {
    contain: inline-size;
  }
  textarea {
    display: block;
    width: 100%;
    min-height: 72px;
    max-height: 40dvh;
    resize: vertical;
    field-sizing: content;
    padding: 10px 12px 12px;
    border: 0;
    border-radius: inherit;
    background: none;
    outline: none;
    font: 400 13px/20px var(--font-body);
    color: var(--fg);
  }
  textarea::placeholder {
    color: var(--faint);
    opacity: 1;
  }
</style>
