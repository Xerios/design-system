<script>
  import Button from '../Button.svelte'
  import Icon from '../Icon.svelte'
  import FieldLabel from './FieldLabel.svelte'
  import { validity } from '../../lib/validity.js'
  import { composing } from '../../lib/dom.js'
  import { invalid } from '../../lib/invalid.js'
  import { editedError } from '../../lib/edited-error.svelte.js'
  /**
   * Text input with optional search icon and shortcut hint; search fields (type 'search') also get a clear button, and Esc clears them. `compact`: 28px, for toolbars (see SearchField).
   * error: a message from the app; the field is marked invalid (aria-invalid) and shows it in a bubble on a red ⊗ after the label (see FieldLabel), which can be dismissed and opened again from the ⊗. Native constraints work the same way:
   * pass `required`, `pattern`, `minlength`… (any other attribute goes to the <input>) and the browser's own message
   * shows there once its form is validated (never just for leaving the field). See lib/validity.js, and lib/field-errors.svelte.js
   * for a form's worth of them.
   * info: what the field is for or how to fill it, behind an ⓘ next to the label (see InfoTip).
   * note: dimmed text after the label, such as '(optional)' (see .label-note); screen readers read it as part of the label.
   */
  /**
   * @typedef {object} Props
   * @property {string} [value] bindable
   * @property {string} id
   * @property {string} label
   * @property {string} [placeholder]
   * @property {string} [type] 'search' (the default) adds the search icon, the clear button and Esc to clear
   * @property {boolean} [icon]
   * @property {string | null} [shortcut]
   * @property {boolean} [hideLabel]
   * @property {boolean} [compact]
   * @property {((value: string) => void) | null} [onenter]
   * @property {string} [error]
   * @property {string} [info]
   * @property {string} [note] dimmed text after the label, e.g. '(optional)'
   */
  /** @type {Props & Omit<import('svelte/elements').HTMLInputAttributes, keyof Props>} */
  let {
    value = $bindable(''),
    id,
    label,
    placeholder = '',
    type = 'search',
    icon = type === 'search',
    shortcut = null,
    hideLabel = false,
    compact = false,
    onenter = null,
    error = '',
    info = '',
    note = '',
    ...rest
  } = $props()
  let input = $state()
  let native = $state('') // the browser's message for a failed native constraint
  // The app's message goes once the text is edited (and comes back if the form is validated with it still set).
  const appError = editedError(() => error, () => value)
  const problem = $derived(appError.current || native)
  export const focus = () => input?.focus()

  function onkeydown(e) {
    // Enter and Esc inside an IME composition belong to the input method.
    if (composing(e)) return
    if (e.key === 'Escape' && value && type === 'search') {
      e.preventDefault()
      e.stopPropagation()
      value = ''
    } else if (e.key === 'Enter' && onenter) {
      e.preventDefault()
      onenter(value)
    }
  }
</script>

<div class="field">
  <FieldLabel for={id} {label} {note} {info} {hideLabel} error={problem} onerrordismiss={() => input?.focus()} />
  <div class="box field-box" class:compact>
    {#if icon}
      <span class="lead"><Icon name="search" /></span>
    {/if}
    <input
      {id}
      bind:this={input}
      bind:value
      type="text"
      inputmode={type === 'search' ? 'search' : undefined}
      {placeholder}
      autocomplete="off"
      spellcheck="false"
      autocapitalize="none"
      autocorrect="off"
      enterkeyhint={type === 'search' ? 'search' : undefined}
      {...rest}
      {@attach invalid(problem && `${id}-error`)}
      {onkeydown}
      {@attach validity(
        () => error,
        (message) => (native = message),
        appError.show,
      )}
    />
    {#if value && type === 'search'}
      <Button
        iconOnly
        small
        icon="x"
        label="Clear"
        aria-label="Clear {label}"
        onclick={() => {
          value = ''
          input.focus()
        }}
      />
    {:else if shortcut}
      <kbd aria-hidden="true">{shortcut}</kbd>
    {/if}
  </div>
</div>

<style>
  .field {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: 3px;
    min-width: 0;
  }
  .box {
    display: flex;
    align-items: center;
    gap: 6px;
    min-height: var(--control-h);
    padding: 0 6px 0 10px;
  }
  /* Compact (toolbars): shorter. */
  .compact {
    min-height: 28px;
  }
  .lead {
    display: inline-flex;
    color: var(--faint);
  }
  input {
    all: unset;
    flex: 1;
    min-width: 0;
    font-size: 13px;
    color: var(--fg);
    /* As tall as the box, so the box is exactly --control-h (28px compact) whatever the text size (16px when narrow),
       and a press anywhere on its height lands in the field. */
    align-self: stretch;
    padding-block: 0;
  }
  input::placeholder {
    color: var(--faint);
    opacity: 1;
  }
  @media (hover: none) {
    kbd {
      display: none;
    }
  }
</style>
