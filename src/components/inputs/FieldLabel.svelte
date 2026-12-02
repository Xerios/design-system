<script>
  /**
   * A field's label: its text, an optional dimmed note after it ("(optional)"), and an optional ⓘ with help text. The
   * fields (TextField, Select, TagInput…) all draw theirs with it; use it for a custom control so its label matches.
   *
   *   <FieldLabel for="name" label="Name" note="(optional)" info="What people call you." />
   *   <input id="name" />
   *   <FieldLabel id="plan-label" label="Plan" />   (no `for`: a <span>, for a group named with aria-labelledby)
   *
   * label: the text. for: the control's id; without it the label is a <span>. id: the label's own id.
   * note: dimmed text after the label (.label-note), read by screen readers as part of the name.
   * info: help text behind an ⓘ after the label (InfoTip, named "About {label}"); the two then sit in a .field-head row.
   * hideLabel: the label is kept for screen readers only; an ⓘ stays visible.
   * error: the field's error message: a red ⊗ after the label (and the ⓘ), with the message in a bubble over it (under
   * the whole field where there is no room above, never over the control) that can be dismissed and brought back with
   * the ⊗ (ErrorMessage's `tip`). With the label hidden and no ⓘ there is no row for
   * it, so the message hangs under the field instead (ErrorMessage's `floating`; the field must be positioned).
   * errorId: the message's id, for the control's aria-describedby (lib/invalid.js); `{for}-error` by default.
   * onerrordismiss: runs after the message is dismissed with its ✕ (the fields put the focus back in the control).
   * Other attributes, the class and attachments go to the label element.
   * Keyboard: the ⓘ is a tab stop and opens its tip on focus (see InfoTip); so is the ⊗, Enter or Space showing or hiding
   * its message.
   *
   * @typedef {object} Props
   * @property {string} label
   * @property {string} [for]
   * @property {string} [note]
   * @property {string} [info]
   * @property {boolean} [hideLabel]
   * @property {string} [error]
   * @property {string} [errorId]
   * @property {(() => void) | null} [onerrordismiss]
   */
  import InfoTip from '../InfoTip.svelte'
  import ErrorMessage from '../ErrorMessage.svelte'

  /** @type {Props & Omit<import('svelte/elements').HTMLLabelAttributes, keyof Props>} */
  let {
    label,
    for: htmlFor,
    note = '',
    info = '',
    hideLabel = false,
    error = '',
    errorId = htmlFor ? `${htmlFor}-error` : undefined,
    onerrordismiss = null,
    class: className,
    ...rest
  } = $props()
  // A row after the label for the ⓘ and the ⊗, unless the label is hidden and there is nothing else to show in it.
  const head = $derived(!!info || (!!error && !hideLabel))
</script>

{#snippet text()}
  <svelte:element
    this={htmlFor ? 'label' : 'span'}
    for={htmlFor}
    class={['field-label', hideLabel && 'sr-only', className]}
    {...rest}>{label}{#if note}{' '}<span class="label-note">{note}</span>{/if}</svelte:element
  >
{/snippet}

{#if head}
  <div class="field-head">
    {@render text()}{#if info}<InfoTip text={info} label="About {label}" />{/if}<ErrorMessage
      tip
      id={errorId}
      message={error}
      ondismiss={onerrordismiss}
    />
  </div>
{:else}
  {@render text()}<ErrorMessage floating id={errorId} message={error} ondismiss={onerrordismiss} />
{/if}
