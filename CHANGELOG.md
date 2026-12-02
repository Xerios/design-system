# Changelog

What changed in each release of `@xerios/design-system`, newest first. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and versions follow [semver](https://semver.org/): while on
0.x, a breaking change (a renamed or removed token, class, prop or export) bumps the minor version, anything else the
patch. Breaking entries are marked **Breaking** and say what to change in an app.

## [Unreleased]

## [0.4.0] - 2026-12-02

### Added

- `ErrorMessage`: `tip`, a red ⊗ button with the message in a bubble on it (over it; where there is no room above,
  under the field it belongs to, so it never covers the field's control); its ✕ or Esc hides the bubble and the ⊗
  shows it again: pressed, or with the pointer resting on it for `--delay-tip`, until the pointer leaves. The bubble
  isn't drawn while the ⊗ is scrolled out of view.
- `Icon`: `xCircle`, an x in a circle (Phosphor's x-circle).
- `ErrorMessage`: `above`, for a `floating` bubble standing over its control instead of hanging under it.
- `validity(error, report, failed)` (lib/validity.js): `failed()`, called each time a check finds the field invalid.
- `cssTime(node, name)` (lib/dom.js): a time token such as `--delay-tip`, as an element sees it, in ms.
- `--delay-tip` token (500ms): how long the pointer or the keyboard rests on a control before its tooltip shows.
- `FieldLabel`: `error`, `errorId` and `onerrordismiss`: the field's error as a ⊗ after the label (ErrorMessage's
  `tip`), or a bubble under the field when the label is hidden.
- `--scheme-inverse` token: the other theme's `color-scheme` (`dark` on the light theme, `light` on the dark one), for
  a part drawn inverted.
- `FilterBar`: `kind: 'period'` fields filter by a span of days: ready-made periods (Today, Yesterday, Last 7 days,
  Last 30 days, Last 3 months, or your own `presets`) stored by id (`'last-7d'`),
  so a saved filter still means "the last 7 days" when it is loaded days later, and "Custom range" last, which opens a
  calendar beside the list for two presses (the value is then `[from, to]`). Conditions default to within / not within.
- `periodRange(value)` and `periodPresets()` (lib/dates.js): the `[from, to]` days a period id (`'today'`,
  `'last-7d'`, `'this-month'`, `'previous-year'`…) or a custom range stands for today, and the default periods.
- `FilterChip`: `implicit`, a condition the chip leaves unsaid: while it is the operator the chip is just the field,
  value and ✕ ("Easy apply | ✕"), and a press on the field's name opens the conditions, just after the name (where
  the condition would show), leaving it in sight. `FilterBar` fields take it
  too (off by default), and the recent list leaves it out.
- `FilterChip`: the chip itself takes the focus (Tab, or a press on the field's name) and is ringed while it has it;
  there Enter opens the condition's list (or the value's panel when there is no condition to choose). Delete or
  Backspace removes the filter from anywhere on the chip: the chip itself, its condition (on the field's name while the
  condition is unsaid, where a press opens the list), its value or its ✕, though not from an open list or panel. In
  `FilterBar`, removing one that way moves the focus to the next chip, so Delete goes on removing. `focus('chip')` focuses the chip itself.
- `FilterChip`: while the focus is on one of its parts (its condition, value or ✕), pressed or tabbed to, the chip
  keeps the faint ring it shows while its list or panel is open, so it reads as the chip Delete would remove, after a
  change too.
- `FilterBar`: undo and redo. With the focus on the row and nothing on it open, Ctrl+Z (⌘Z) undoes the last change
  to the filters (a chip removed, a condition picked, or all one opening of a panel did) and Ctrl+Shift+Z or Ctrl+Y
  (⇧⌘Z) redoes it. The focus goes to the chip that came back or changed, `onchange` follows, and the recent list
  doesn't count an undone or redone filter as used. Setting `filters` from the app clears the history.
- `OptionList`: undo and redo of its own. Ctrl+Z (⌘Z) undoes the last tick or pick, and the search text a word at a
  time; Ctrl+Shift+Z or Ctrl+Y (⇧⌘Z) redoes it. `onchange` follows each, and the keyboard moves to the row that changed.
  The keys don't reach the panel or page around it, and setting `value` from the app clears the history.
- `UndoHistory`, `undoCommand`, `sameItems` (lib/undo.js): the undo history `TagInput` and `OptionList` keep, for a
  component of your own: steps recorded before each change, typing grouped a run at a time, the undo and redo keys
  (and the browser's Undo / Redo items) read as one command.
- `TagInput`: undo and redo of its own. Ctrl+Z (⌘Z) undoes the last change to the field, a tag added or removed as
  well as typed text (a word or a run of deletions at a time), and Ctrl+Shift+Z or Ctrl+Y (⇧⌘Z) redoes it, also from
  the browser's Undo and Redo menu items. An undone removal brings the tag back selected. The keys don't reach the page
  while the field has the focus, and setting `value` from the app clears the history.
- `FilterChip` (and `FilterBar`'s chips): while its condition's list or its value's panel is open, the chip has a faint
  accent ring (`--accent-line`, dimmer than the focus ring), so it is clear which filter is being changed.
- `FilterChip`: `field.tone`, and `FilterBar`: a field's `tone`, colour the field's icon (on the chip, the add list and
  the value step's header) through `[data-tone]`.

- `Table`: `resizable` columns. A hairline handle between each two columns, from the header to the bottom of the
  table's box: drag it, or focus it and use ←/→ (Shift for bigger steps). It moves only that edge, one column growing
  as much as its neighbour shrinks, so no other column moves; a double-click or Enter puts every column back. Resized
  columns keep their proportions as the table's box grows or shrinks, down to each one's `minWidth` (then the table
  scrolls sideways). `widths` (bindable) holds those proportions, `oncolumnresize(widths)` is called once a resize
  ends, to save them, and columns take `width`, `minWidth` and `fixed` (it keeps its width, and a resize beside it
  moves it along instead). The edge hairlines are drawn on whole device pixels, so they stay sharp.
- `Splitter`: `onreset`, called on Enter or double-click instead of setting `defaultValue` (now optional).

### Changed

- `Tile` as a checkbox (on its own or in a `multiple` group): a press in its content, a control there included,
  now checks it while it is unchecked, and the whole tile lights up under the pointer then. Only its top row unchecks
  it, as before. A press that selects text, or whose default an inner control prevented, leaves it as it is.
- `.field-label` (and so every field's label): `--fg-2` instead of `--fg`.
- Field focus (`.field-box`: `TextField`, `TextArea`, `TagInput`; the triggers of `Select`, `DateField`,
  `DateRangeSelect`): a solid `--accent` edge, instead of the soft ring.
- `Select`, `DateField`, `DateRangeSelect`: while the list or panel is open, the trigger has the soft accent ring
  (`--ring`), so it shows which dropdown is open.
- `Select`, `DateField`, `DateRangeSelect` and `.field-box` with an error (`aria-invalid`) are no longer edged in red:
  the ⊗ after the label marks it.
- `Tile` checked: a soft accent edge (`--accent-line`) instead of the solid `--accent`, which is kept for its focus ring.
- `[data-menu-target]` (the item a context menu acts on, while it is open): the soft accent ring (`--accent-line`)
  instead of the solid accent.
- `FilterBar`: a boolean field that is on is dimmed in the add list (its icon and label) like any field already
  filtered by; its switch stays clear.
- `TextField`, `TextArea`, `TagInput`, `Select`, `DatePicker`, `DateRangePicker`, `DateRangeSelect`: an `error` from
  the app goes (⊗, bubble and `aria-invalid`) as soon as the value is changed, without waiting for the app to clear it.
  It comes back if the value goes back to the one it was about, or the app sends another message; a text field whose
  form is validated again with the message still set shows it again.
- `ErrorMessage` `tip` (every field's error): a press or a key in its field (Tab aside) hides the bubble, as its ✕
  does but leaving the focus where it is; the ⊗ stays to show it again.
- `Upload.File`, `Upload.Files`, `Upload.Folder`, `Upload.Image`, `Upload.Images`: the error bubble stands over the
  control instead of hanging under it.
- `ErrorMessage` (and so every field's error): the icon is a ⊗ (an x in a circle) instead of a ! in a circle, so beside
  a label it can't be taken for an `InfoTip`'s ⓘ.
- Tooltips (the `tooltip` attachment, `InfoTip`) no longer show the moment the pointer or focus reaches a control: they
  wait `--delay-tip` (500ms), so passing over a row of buttons doesn't flash a tip on each. While a tip is open, and
  for as long again after it closes, the next control's tip shows at once. A press on an `InfoTip` still opens it at
  once.
- Hover, pressed, focus and chosen states change at once, with no fade: `.btn`, `.icon-btn`, `.chip-btn`,
  `.label-chip`, `.field-box`, `.data-table` rows, menu items, list options, `Select`, `DateField`, `DateRangeSelect`,
  `TagInput`, `Segmented`, `ButtonGroup`, `RadioGroup`, `Switch`, `Calendar` days, `Table` rows, `Tile`, `FilterChip`,
  side menu items, breadcrumbs and the rest. Motion stays (a pressed button's shrink, chevrons turning, knobs sliding,
  checks popping in), and `Splitter` still lights only after the pointer rests on it.
- `SideTip`: 16px text (headings and `small` too), up to 400px wide, with an arrow on the edge facing the list that
  points at the middle of the item it describes. It sits 8px from the list (was 6px).
- `Empty`, `Empty.Error`: 16px text and an 18px title.
- `ErrorMessage` (inline): 16px text with a 16px ⊗ (was 12px and 14px), so it reads at the size of a tooltip; upload
  components and `DatePicker` / `DateRangePicker` typed-date errors show it.
- `Notice`: 16px text with a 16px icon (was 12px and 14px), and more padding at the sides.
- `ActionCard`: its content is 16px (was 13px); the title and the action buttons keep their size.
- `ActionCard`: the title and the labelled actions are muted at rest, so the content leads; an action comes up to
  full colour while hovered, pressed, open or busy.

  red ⊗ after the label, with the message in a bubble over it (no longer under the control), so a dismissed message can
  be opened again from the ⊗. A field with a hidden label (and no ⓘ) keeps the bubble under it.
- `ErrorMessage` (`floating`): the dismiss ✕ has no tooltip, and the bubble's text is 16px, as a tooltip's is, up to
  360px wide.
- Tooltips (the `tooltip` attachment, `InfoTip`) are drawn in the other theme: dark on the light theme, white on the
  dark one, with a shorter shadow, in 16px text, up to 360px wide.
- `tooltip`: tips open above their control by default (under it where there is no room); `placement: 'below'` puts
  one under it.
- `tooltip`: a tip leans right of its control instead of centring on it (the control's centre is 24px in from the tip's
  left edge), and centres where that would cross the window's edge.
- `FilterChip`, `FilterBar`: the field's name is `--fg`, as the value is, and the condition between them `--fg-2`, so
  they lead; the condition comes up to `--fg` while hovered, open or focused from the keyboard.
- `FilterBar`: a text filter's words on its chip are `--fg`, as bright as any other value.
- `FilterBar`: chips scale in as a filter is added and out as it is removed, and the chips after it and the add
  button slide to their new places (none under reduced motion); a change to a filter's value or condition isn't
  animated. Each chip and the add button now sit in a box of
  their own (`.slot`) inside the row, so a selector such as `.filter-bar > .filter-chip` needs a `.slot` between.
- `OptionList`: a `muted` row (a field already filtered by, in FilterBar's add list) is faded as a whole, its icon
  included, rather than its text drawn in `--muted`.
- `Calendar` (and `DatePicker`, `DateRangePicker`): the month or year dropdown in the head is disabled, drawn as plain
  title text, when it has only the one shown to offer (min and max in the same year or month).
- `Splitter`: no tooltip on hover.
- `Table`: the sort direction is an up or down arrow (was a caret), and a sortable column keeps room for it, so
  sorting by a column no longer widens it.
- `Table`: laid out as a CSS grid (the `<table>` elements stay, each row a subgrid), so the hairline and hover fill are
  on the row (`tr`) rather than its cells, and the header row (`thead`) is what sticks. Apps that styled `td` borders
  or a sticky `thead th` should move those rules to `tr` / `thead`.
- `ContextMenu`: an item with `checked` shows a check box, as `OptionList`'s rows do (brand-filled and ticked when
  checked, shown on unchecked items only under the pointer or keyboard), in place of a bare tick. It takes the place of
  the item's icon whether checked or not.

### Fixed

- `SideTip` (and `Select`'s and `OptionList`'s detail cards): moving the pointer off the list no longer logs a
  `derived_inert` warning as the card fades out.
- `Select` and `OptionList`: a row stays lit only while the pointer or the keyboard is on it. Moving the pointer out of
  the list, or opening a `Select` with a press and not moving onto it, no longer leaves a row lit with its detail card
  showing.
- `tooltip`: the arrow joins the tip's border cleanly, without a notch on either side of it, and is a little larger
  and sharper.
- `tooltip`: a button's tip no longer opens when the focus comes back to it without the keyboard, as when a `Drawer`
  or `Modal` it opened is closed with the pointer. Keyboard focus and hover still open it.
- `AnchoredPanel` (and so `FilterChip`'s and `FilterBar`'s panels): as it opens, the focus goes to its first tab stop,
  passing over controls kept out of the tab order. A text filter's panel (a `TagInput` with words in it) put the focus
  on the first word's ✕, so typing went nowhere; it now goes to the text input, ready to type and press Enter.
- `AnchoredPanel` (and so `FilterBar`'s add button, `FilterChip`): closing the panel (Esc, or pressing its button
  again) no longer throws the button's tooltip to the top of the page; the tooltip that shows as the focus or the
  pointer comes back to the button stays under it.
- `Select`, `DateField`, `DateRangeSelect`, `ErrorMessage` and `AnchoredPanel`: no more deprecation warning in
  Chromium's console about `position-visibility: anchors-visible` (now `anchor-visible`).
- `RangeSlider` and `MenuList`: no more `binding_property_non_reactive` warning from Svelte in the console.
- `ContextMenu`: the item under the pointer lights up in the same frame the pointer reaches it, also after the
  keyboard has moved away from it, and nothing stays lit once the pointer leaves the menu.
- `Select`, `OptionList` (and so `FilterBar`'s and `FilterChip`'s lists) and `DateRangeSelect`: after the keyboard has
  moved through the list, moving the pointer on the row it rests on takes the highlight back to that row.
- `ContextMenu`: a submenu opens once the pointer rests on its item for a moment, so sweeping down the menu no longer
  opens and shuts every submenu on the way, and stays open while the pointer cuts across other items on its way into
  it. While one is open, moving onto another item with a submenu swaps it at once. With the keyboard, moving onto an
  item with a submenu shows it at once (→ or Enter goes into it) and moving off closes it at once. The item whose submenu is open no longer stays lit while another item in its menu is under the
  pointer.
- `ContextMenu`: a submenu sits on whole pixels, so its text no longer sits a fraction of a pixel off its check boxes
  and icons.
- `ContextMenu`: an item the mouse moves onto after the keyboard has been used is no longer ringed as if the keyboard
  were on it.
- `Select`, `OptionList` and `DateRangeSelect`: while the pointer is on a group heading, a separator or the list's
  padding, no row is lit (the last row it was on used to stay lit, as if still under it), and no detail card shows.
  The keyboard's row is kept, and its next key lights it again.
- `Select` and `OptionList`: an option's `detail` card opens once the pointer or keyboard rests on the row for a
  moment, not on every row a sweep crosses; once open, it moves from row to row at once.

## [0.3.1] - 2026-11-28

### Nothingburger

- A GitHub Pages site with every component in its states: [xerios.github.io/design-system](https://xerios.github.io/design-system/).
- Package metadata: `homepage` now points to the GitHub Pages site, and the repository and issue links use the
  lowercase `xerios` owner.

## [0.3.0] - 2026-11-28

### Added

- `InfoTip`: `text` for its description, and children to draw the tip's content yourself instead.
- `tooltip`: `placement: 'above'` opens the tip over the control (under it where there is no room).
- `InfoTip`: `decorative` draws the ⓘ as a plain icon for use inside another control (a radio option, a tab): hidden
  from screen readers and out of the Tab order, its tip opening on hover; the control describes itself with the text.
- `tooltip`: the content may be a snippet (its children stacked, a `<strong>` first reading as the heading); `press: 'open'` makes a press
  on the control open its tip, `press: 'pin'` pin it open over a dimmed page with its text selectable (what
  `InfoTip` and its `pinnable` use).
- `FilterBar`: `history` (a storage key, or a `filterHistory(key, { storage })`) puts the filters used most, and most
  lately, at the top of the add list as "Recent", above a rule: the first `recent` (default 3) and a "Show more" row,
  their condition muted, a ✕ on each (or Shift+Delete) to forget one. Those already applied are left out. The "Recent"
  heading folds the list away, and it stays folded. Picking one applies it.
- `filterHistory`, `FilterHistory`, `memoryStore` (lib/filter-history.svelte.js): the filters used, scored by how often
  and how lately they were used, kept in memory for the page's life (a `storage` with `get` and `set` can replace it); `clear()`
  forgets them all, `setCollapsed()` folds the recent list.
- `pinToAnchor(anchor)` (lib/pin.js): an attachment that holds a layer placed by CSS anchor positioning where it opened
  while its button grows or moves, as AnchoredPanel's panels (Popover, FilterBar, FilterChip) do.
- `FilterBar`: `kind: 'boolean'` fields, flipped by a switch on their row of the add list, which stays open; on, the
  chip is the field, its condition and a ✕, "Easy apply | only" (conditions only and excluded by default). Custom fields take `format(value)` for their recent-list text.
- `FilterBar`: a field's value step in the add panel has a header, a ‹ with the field's icon and name, that goes back
  to the field list when pressed (anywhere on it).
- `OptionList`: options take `top` (above the rule), `muted`, `switch` (a switch on the right; picking the row calls
  `onpick` without choosing it), `action` (the same without the switch) and `removable` (a ✕ calling `onremove`, its
  room kept so the list doesn't widen); a `head` snippet scrolls above the rows, a `text` snippet draws a row's label.
- `FilterChip`: `operator` and `value` are optional; without them the chip leaves those parts out.

### Changed

- `tooltip`: on a `<button>` or `<a>` the browser now opens and closes the tip (interest invokers): the control carries
  an `interestfor` attribute pointing at the tooltip layer instead of its own pointer and focus listeners, and a long
  press on a touch screen shows its tip. Other elements, and browsers without interest invokers, work as before.
- `FilterChip`: a visible condition with others to switch to is a `<select>` instead of a button opening the context
  menu. In browsers with customizable selects (`appearance: base-select`), its list opens over the chip, the chosen
  condition on top of the segment's text, on the menu's surface in the chip's type; elsewhere the native list opens.
  The list fades in and out; its chosen condition is solid brand, held (a gap inside its edge) under the pointer or
  keyboard, as in `Select`. A chip no longer needs `<ContextMenu />` mounted.
- `tooltip`, `InfoTip`: one tooltip for both. The page holds a single tip, moved and refilled for each control (so two
  never show at once), placed by CSS anchor positioning instead of from script: centred under the control, above it
  where there is no room, with an arrow pointing at it. `InfoTip` now looks and moves like the attachment's tip (280px
  wide at most, a fade in with no slide), and opens above the ⓘ. A tip no longer fades out: it goes as soon as it closes. Escape closes a tip wherever focus is, and keeps
  going past it (to close a dialog) unless the tip is pinned or its control has focus. A control carries an extra
  `anchor-name` while its tip shows. The tip is now `.tooltip` inside a `.tooltip-layer` popover.
- `FilterBar`: a chip with a few short values (up to three, 24 characters together) shows them in full with their
  icons, "Remote, Hybrid", instead of their icons and "2 modes"; longer lists keep the count.
- `FilterBar`: fields already filtered by are dimmed in the add list (boolean ones show their switch instead).
- `FilterBar`: a filter being added whose last value is unticked leaves the row at once, instead of showing a chip with
  no values until the panel closes.

### Removed

- **Breaking** `InfoTip`: `lines` removed. Pass `text` for a description (`lines={[{ text }]}` becomes `text={…}`), or
  children for anything richer, such as label/value rows.
- **Breaking** `Table`: a group's `info` is a string (the InfoTip's text) instead of `[{ label?, text }]`.
- **Breaking** `Tooltip`: removed. Attach `tooltip` to the element instead, with the old `tip` snippet as its content:
  `<span tabindex="0" {@attach tooltip(tip)}>…</span>` (leave out `tabindex` where `focusable={false}` was set).

### Fixed

- `tooltip`: a control's tip no longer shows while its own list is open (a select's), where it sat half hidden under
  the list; a list opened from the keyboard puts away the tip its focus showed.
- `OptionList`: the mouse wheel over a list placed on a page scrolls the page again, both when the list's rows fit and once
  the list has scrolled to its end (it swallowed the wheel). In a floating panel the page still stays put.
- `FilterBar`, `FilterChip`, `Popover` panels stay where they opened, to the pixel, when their button moves or grows (a
  value written into a chip, a chip added before the add button, the row wrapping), instead of jumping or flipping with
  it. Once open, a panel keeps its side of the button unless a change of its own size would take it out of the window.
- `FilterBar`, `FilterChip`, `Popover`: icons and text in a panel no longer move a pixel as its opening animation ends
  or its closing one starts (seen at fractional zoom, such as 125% or 150%, below a hairline in the panel).
- `FilterChip` (and `FilterBar`'s chips) short of room: only the value gives way, cut off with an ellipsis, instead of
  every part squeezing and the value's text running up to the ✕ unfinished.
- `FilterBar`: Backspace in the keywords step removes the last word again instead of going back to the field list.
- `DatePicker`, `DateRangePicker` (and `DateField`): pressing the button while the panel is open closes it, instead of
  closing and opening it again.

## [0.2.0] - 2026-11-24

### Changed

- **Breaking** `Button` (and `ActionCard.Action`) no longer shows an error bubble when its `onclick` promise rejects:
  the error goes to `onerror`, or without one is thrown on, for the app's error handling. Pass `onerror` and say what
  went wrong where it belongs (a toast, an `ErrorMessage`, a field's `error`). `ActionCard`'s Copy no longer shows a
  failure either.
- **Breaking** `Popover` no longer draws its button: pass a `button` snippet and spread its props on a `Button` of your
  own, `{#snippet button(props)}<Button icon="funnel" {...props}>Filters</Button>{/snippet}`. The `trigger`, `badge`,
  `dot` and `hideLabel` props are gone (put the icon, a `.badge` or a `.new-dot` in your button), and other attributes
  (class…) now go to the panel, not the button.
- `Popover`: Tab past the panel's last control (or Shift+Tab before its first) closes it and goes on from its button.
- `Popover`: the panel is drawn and placed as the filter bar's panels and Select's list are: in the top layer (above
  modal dialogs), with the same gradient edge, growing out of its button. Under 860px it spans the window, as before.
- `FilterBar`, `FilterChip`: under 860px their panels span the window between the gutters; Shift+Tab before a panel's
  first control stops on its button.
- `Upload` (file and image buttons, the file card, the thumbnail's ✕): at rest on the control tint (`--control-2`), as
  `.btn` is, instead of the fainter `--control-1`.
- `TextField` (search), `DateField`, `ListSearch`, `TagInput`, `FileCard`, `Toast`, `Modal`, `ErrorMessage`, Select's group actions:
  their ✕ and small icon buttons are `Button`s, so they look and behave alike (24px `.icon-btn-small` for the small ones,
  the 28px round `.icon-btn` for the toast's and dialog's ✕).

### Fixed

- `Upload` file cards and image thumbnails: a long file name is cut off with an ellipsis (shown whole in the Replace
  tooltip) instead of running under the ✕ or under the next thumbnail.
- `Popover` with `scrim`: the panel shows above the dimmed page instead of under it, wherever the popover sits.
- `portalNear`: inside a modal dialog the node goes into the dialog, so it isn't inert.
- `Select`, `DateField`, `DateRangeSelect`: a press inside the floating panel they sit in (a Popover's, a filter's)
  closes their open list; a press in a tooltip or a layer opened from them doesn't.

### Added

- `.btn-label`: wrap a `.btn`'s label in it to set the label half a pixel lower, as `Button` does.
- `Select`: a `display` snippet draws the chosen option on the button (an avatar or icon before the name) in place of
  its `label`.
- `Select`: `separator: true` on an option draws a hairline across the list above it, dividing the list without a
  group heading.
- `.badge`: a small brand pill counting what's on inside what a button opens (it was Popover's own).
- `.icon-btn-small`: the 24px `.icon-btn`, for clear, remove and dismiss buttons inside fields, chips and bubbles.
- `Button`: `small` with `iconOnly` draws the 24px `.icon-btn-small` with a small icon; `detail` adds a second line to
  an icon-only button's tooltip; `iconSize` sets the icon's size where the default doesn't suit the glyph.
- `pressedOutside(event, inside, labelFor?)` (lib/dom.js): whether a press landed outside an open floating thing, for
  a picker or panel of your own.
- `.btn`: open (`aria-expanded="true"`, a Popover's button) it keeps the pressed fill.

### Fixed

- `Button` (and the confirm and alert dialogs): the label sits half a pixel lower, so its capitals line up with the icon
  beside it instead of sitting above it.
- `.field-row`: a `Select`, `TextField`, `DateField` or `DateRangeSelect` in it keeps its 160px floor and the row wraps,
  instead of the field being squashed under the buttons beside it in a narrow row.

## [0.1.6] - 2026-11-24

### Added

- `.held`, `.keyed`, `.holds`, `.keys`: the held look for the item the pointer or keyboard is on in a list or grid of
  your own (an edge, a gap of the surface, the fill), with `--held-gap` for the surface it sits on.

### Changed

- `Select`, `OptionList`, `DatePicker`, `DateRangePicker` (`Calendar`), `DateRangeSelect`: the item under the pointer
  or keyboard shows an `--accent` edge (the focus ring's colour) with a gap of the list's surface just inside it: a
  chosen option, day or end on its brand fill (it used to show a lighter brand line, or nothing on hover), and any
  other row or day the keyboard is on over its hover fill. `Select` and `DateRangeSelect` now mark the keyboard's row
  this way too (they showed only the fill); it shows while the keyboard is in use and clears when the pointer moves.
- `Collapsible`, `Table` (groups): an open section's header title is dimmed to `--muted`; a closed one stays `--fg`.

## [0.1.5] - 2026-11-24

### Added

- `ActionCard` (`components/action-card/`): a card of content with the actions that apply to it (edit, copy,
  polish…) attached: in its top-right corner (on the title's row or, with no title, floated with the text wrapping
  round them), or in a row under it (`placement="bottom"`, `align`). `ActionCard.Action` is one action, an icon and a
  label: with `labels="fit"` (the default at the bottom) the labels show while they fit and the actions drop to icons
  with tooltips once the card is too narrow. `inline` puts a line of content (a command, a key) and its actions on one
  row. `copy` adds a Copy action that turns to a tick once copied;
  `reveal="hover"` hides the actions until the card is hovered or focused.
- `Icon`: the built-in `copy` glyph.

### Changed

- `Select`, `DatePicker`, `DateRangePicker`, `DateRangeSelect`: disabled, the button keeps its caret, faded, and shows
  the not-allowed cursor, so it still reads as a dropdown that can't be opened right now (the caret used to disappear).

## [0.1.4] - 2026-11-24

### Added

- `.field-row`: a field with buttons beside it. The buttons sit on the field's control rather than its label: a `.btn`
  grows to the field's height, and a ghost `.icon-btn` (or `.btn-small`, `.chip-btn`, `.label-chip`) is centred on it.
- `--control-h` (32px): the height of a form control's line. `TextField`, `Select`, `TagInput`, `DatePicker`,
  `DateRangePicker` and `DateRangeSelect` read it, so setting it on a container resizes them together.
- `SideTip`: a card of rich detail (a heading, text, lists, code) beside a list, level with its active item.
- `Select`, `OptionList`: an option's `detail` shows a `SideTip` card beside the list while that option is under the
  pointer or the keyboard, read with the option. A string is its text, `{ title, text }` a heading and text; the
  `detail` snippet draws anything richer.
- `Select`: an `item` snippet draws each option's row in the list (an avatar, a second line, a badge) in place of its
  text and hint; it gets the option and `{ selected, active }`. On the chosen row the text tokens turn to the brand's
  ink, so a row's muted text stays readable there.

### Fixed

- `Select`, `DateRangeSelect`, `DatePicker`, `DateRangePicker` and `FilterBar`'s panels: the list, pulled a little to
  the left of its field, is as much wider, so it overhangs both edges of the field evenly instead of falling short on
  the right.

## [0.1.3] - 2026-11-22

### Added

- `ScrollToTop`: a floating "back to top" pill (an up arrow and its label) that rises in at the bottom corner of the
  window or a scroll area once you are a screenful down.
- `ScrollMore`: a floating cue that there is more below, a gently bobbing down arrow (or a pill with its label) that
  scrolls on by a screenful, or to the end (`toEnd`); shown until the area is scrolled, or whenever more is below
  (`until="end"`).
- `Icon`: the built-in `arrowUp`, `arrowUpBold` and `arrowDownBold` glyphs.
- `lib/edge-glow.js`: `edgeGlow(area, { side, duration, announce })` lights a scroll area's bottom (or top) edge with a
  soft metallic glow and sends ripples out of it, to say new content arrived past it. The glow fades first; the
  ripples, and the line on the edge, last until it ends, after a while or once that edge is scrolled to.
- Tokens: `--sheen-lo`, `--sheen-hi` and `--sheen-tint` (the working shimmer's metal tones and indigo glint),
  `--sheen-cool`, `--sheen-rose` and `--sheen-gold` (the muted colours of metal's sheen) and
  `--edge-glow-strength`.
- `lib/dates.js`: `formatShort` ('18 Nov', '18 Nov 2025 15:30') and `formatSpan` ('3–18 Nov', '28 Oct – 3 Nov',
  '14:30–16:00 18 Nov') write a day or a span for reading, with the month's short name and what both ends share once;
  `year: true` shows the year even when it is this one.
- `DateInput`: `oncommit(day, enter)` runs after what was typed becomes the value.

### Changed

- `.shimmer` (the working sweep along a pill's edge: a busy `Button`, `Select` loading, status pills) and
  `WorkingBorder`: in the metal of the new-content glow (`--sheen-*`), silver with an indigo glint and touches of cyan,
  rose and gold on dark, grey and violet on light, instead of indigo and greys (and violet, pink and amber comets).
- `Empty.Error`: laid out side by side: a larger warning icon on the left, a vertical rule, and the title, message
  and actions to its right, aligned left (they were stacked and centred).
- `--brand`, `--accent`, `--link` (and everything built on them: `--accent-soft`, `--accent-line`, `--ring`,
  `--control-*`, `--glow`): the default accent is teal instead of indigo. Primary buttons, focus rings, ticks, links and
  the tint on controls all turn teal; an app that sets its own `--brand` / `--accent` sees no change.
- `DatePicker`, `DateRangePicker`: the field is a button showing the value briefly ('18 Nov', '3–18 Nov'; the year only
  when it isn't this year), with a calendar icon and a caret. The typed input (two for the range) moves into the panel,
  above the calendar, with the clear button at its end, and takes the focus as it opens; a typing error shows under it.
  Enter in it sets the value and closes. Attributes and attachments now go to the button; `placeholder` is the
  button's text with no value.
- `DateRangePicker`: after the first press on the calendar, the inputs show that day in "from" and "to" is empty.
- `Calendar`, `DatePicker`, `DateRangePicker`: weeks start on Monday by default instead of the locale's first day;
  `weekStart` (1 Monday … 7 Sunday, or 'locale') changes it. `monthGrid` takes the same as a second argument.
- `DatePicker`, `DateRangePicker`: the button shows the year whenever it has room for it ('18 Nov 2026',
  '3–18 Nov 2026'), dropping this year's number only when it is too narrow.
- `Select`, `OptionList` with `multiple={false}`: the chosen option is filled solid with the brand colour (as a chosen
  day in `Calendar`) instead of carrying a tick, and the rows lose the tick column.
- Light theme is flat: buttons, select triggers, chosen segments, tiles and upload pills lose their lit top edge,
  contact ring and drop (`--shadow-btn`, `--solid-edge`, `--raised-edge`, `--raised-base`); fields and switch tracks
  lose their sunken relief (`--sunken-shadow`, `--shadow-sm`); cards, tables and dialogs lose the lit corner, the
  `.shine` beam and their resting drop (`--edge-hi`, `--edge-shadow`, `--shine`, `--view-shadow`). Every edge is its
  plain hairline. Soft shadows stay in three places: a short drop under raised controls (`--shadow-btn`, which also
  shades them softly from top to bottom so they read as gently rounded) and the view card (`--view-shadow`), and a
  wide, soft one under floating layers (`--shadow`). `--shadow-md` is quieter. Dark is unchanged.
- `Calendar` (and the pickers' calendars): the mouse wheel or a trackpad turns the page (down: next month, up:
  previous), stopping where the arrows do.
- `Calendar`: turning the page scrolls the weeks: the weeks two months share glide to their new place, the others slide
  out and in under the day names. A jump to another month or year slides the whole grid.
- `Calendar`: the month and the year in its head are dropdowns (ghost `Select`s) instead of buttons that swapped the
  grid for a page of months or years. The month list holds the months with a day to pick; the year list runs from
  `min` to `max` (without them, 3 years back to 1 ahead, plus the year shown if it is further) and has a search field
  when it holds more than 8.
- `Calendar`: one fixed width (the days' grid), so the pickers' panels keep their size from month to month; a long
  month name is cut off with an ellipsis in the head rather than widening it.
- `Calendar`: a hairline under the day names, which are dimmer (`--faint`), and one down the grid where the workdays
  meet the weekend (the user's locale's; Saturday and Sunday by default). `weekendDays()` in `lib/dates.js` gives it.
- `DateRangePicker`: no "Pick the first day" hint above the calendar; after the first press, only screen readers are
  told to pick the last day.
- `DateInput`: leaving it without an edit no longer re-reads the value.
- `DatePicker`, `DateRangePicker`, `parseInput`: typed dates are read with any-date-parser (a new dependency), so
  month names ('18 Nov', '18 novembre'), a missing year ('18/11', this year) and words ('today', 'tomorrow', '3 days
  ago') read too. Numbers are still day first.
- `DateRangeSelect`: a calendar icon on the button. The button and the list show months by their short name instead
  of numbers, and a span as briefly as it can be said ('3–18 Nov', '14:30–16:00 18 Nov').
- **Breaking** `DateField`: the field is a button and the `inputs` snippet is drawn in a box at the top of the panel
  (with the clear button), given `close`. `calendarLabel` is gone; pass the value's text as `text` (and
  `placeholder`). `show()` takes no argument and focuses the panel's `[data-autofocus]` element.

### Deprecated

- `--shimmer-image-dark` and `--shimmer-image-light`: the working stripe is one image for both themes now; use
  `--shimmer-image`.

### Fixed

- `DatePicker`, `DateRangePicker` (`DateField`), `FilterBar`'s panels: a press or the focus in a layer opened from
  inside the panel (a `Select`'s list) no longer closes the panel.

## [0.1.2] - 2026-11-20

### Changed

- `Dialogs` (`alertDialog`, `confirmDialog`, `promptDialog`): under 860px the dialog sits at the bottom of the screen with its buttons sharing the row; cancel and confirm are spaced further apart.
- `.dialog`: its backdrop can't be selected.
- `--ease-spring` (a modal dialog's scale-in): a softer bounce, overshooting by about 8% instead of 20%.
- `ButtonGroup`, `Segmented`, `RadioGroup`: unchosen options have muted text until hovered; the chosen one stays clear.
- `FilterChip` (and `FilterBar`'s filters): resting fill a step stronger (`--control-2`), so a filter stands out more.

### Removed

- **Breaking** `Button`: the `pressed` prop and the flat look of a toggled `.btn[aria-pressed="true"]` are gone. Drop
  `bind:pressed` from your buttons; for an on/off choice use a `Switch`, `Segmented` or `ButtonGroup`.

## [0.1.1] - 2026-11-20

### Added

- `Button`: `pressed` (bindable) makes it a toggle button (`aria-pressed`), flipped on each press. Toggled on, a
  secondary `.btn` drops its fill and shadow and keeps its hairline; any `.btn[aria-pressed="true"]` gets the same look.

### Changed

- `ButtonGroup`, `Segmented`, `RadioGroup`: flat at rest; only the chosen option is filled and raised.
- `FilterBar`: a filter left with no value leaves `filters` at once; its chip stays on the row until its panel closes,
  and picking a value again puts it back in its place.
- `FilterBar`: Backspace in the add panel's value step goes back to the field list from any editor, unless it deletes
  something there (typed text, a word).

## [0.1.0] - 2026-11-20

First release: theme tokens, global CSS (`base`, `effects`, `atoms`), the components listed in the README and the
`lib/` helpers.

[Unreleased]: https://github.com/Xerios/design-system/compare/v0.4.0...HEAD
[0.4.0]: https://github.com/Xerios/design-system/compare/v0.3.1...v0.4.0
[0.3.1]: https://github.com/Xerios/design-system/compare/v0.3.0...v0.3.1
[0.3.0]: https://github.com/Xerios/design-system/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/Xerios/design-system/compare/v0.1.6...v0.2.0
[0.1.6]: https://github.com/Xerios/design-system/compare/v0.1.5...v0.1.6
[0.1.5]: https://github.com/Xerios/design-system/compare/v0.1.4...v0.1.5
[0.1.4]: https://github.com/Xerios/design-system/compare/v0.1.3...v0.1.4
[0.1.3]: https://github.com/Xerios/design-system/compare/v0.1.2...v0.1.3
[0.1.2]: https://github.com/Xerios/design-system/compare/v0.1.1...v0.1.2
[0.1.1]: https://github.com/Xerios/design-system/compare/v0.1.0...v0.1.1
[0.1.0]: https://github.com/Xerios/design-system/releases/tag/v0.1.0
