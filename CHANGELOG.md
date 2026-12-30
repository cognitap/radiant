# Changelog

[Release policy](RELEASE_POLICY.md)

## Unreleased

- Content wider than a Popover, such as a `Calendar` on a 320px screen, now shrinks to fit instead of scrolling sideways. HoverCard, Menu and Tour share the fix.

## 0.21.0

- Breaking: `chartPalette`, deprecated since `seriesPalette` replaced it, is removed from `@cognitap/radiant/charts`. Before: `components.chart` set to `chartPalette(palette).light` and `.dark`. After: `tokens.series` set to `seriesPalette(palette).light` and `.dark` from `@cognitap/radiant/color`, in each mode.
- Breaking: a theme's `components.timeInput` no longer takes `periodIndicatorColor`, which set a variable nothing reads. Before: `timeInput: { periodColor, periodIndicatorColor }`. After: `timeInput: { periodColor }`.
- A Sidebar no longer shows as an empty panel, with its links pushed out of view, after React hides the shell and shows it again, as Suspense and StrictMode do. Its content keeps its state.

## 0.20.1

- A Carousel no longer follows a mouse with no button held after a press on a slide is released outside the viewport. The next press starts a new drag, and its click goes through. After a cancelled drag, the next key press on a control in a slide is no longer lost.
- RangeSlider thumbs that meet come apart again by mouse and touch: a drag towards the minimum moves the lower thumb, and one towards the maximum moves the upper thumb. Before, a drag towards the minimum did nothing, so thumbs that met at the maximum were stuck.
- NumberField reads its own currency and percent text in locales that write it with other separators than plain numbers, such as `12.50 CHF` in `fr-CH` and `€ 12.345,60` in `de-AT`. These amounts no longer show as invalid or block their form. Plain separators, such as `12,5` in `fr-CH`, still work. Where the two disagree, as in `en-DE`, the currency's own come first: `1,500` in a currency field is now 1500 instead of 1.5.

## 0.20.0

- New `Timer` counts seconds up to `duration` with a start/pause toggle, a scrubber and the elapsed and total time. `value` and `running` can each be controlled. It follows the clock rather than counting frames, so a hidden page catches up. It shares the look and the `--rad-audio-player-*` variables of `AudioPlayer`.
- The A2UI extension catalog adds `Timer`, whose bound `value` other components can follow. Pass `labels.timerStart`, `timerPause` and `timerSeek` to `A2uiSurface`; without them a Timer shows its label and length without counting.
- The A2UI extension catalog adds two functions. `calculate` works out a formula from the data model, such as `grams * ratio`, and again whenever a value it names changes; formulas named in the data model's `formulas` can build on each other. `setValue` writes a value when a Button with it as `action.functionCall` is pressed, without an event to the host.
- `checkA2uiFormula(formula, dataModel)` checks a formula and works out its first value without a DOM, so a server can refuse a surface before storing it. Its `steps` say how much work the formula took.
- A catalog schema can mark a prop, or a field at any depth inside one, `bindable: true`: in A2UI it then also takes a data binding or a function call. `readA2uiValue` reads bindings inside lists and objects.
- Breaking: an `A2uiRegistry` lists its `functions`, including those of the registry it extends. Before: `{ ...registry, entries }` for a registry built by hand needed no functions. After: `createA2uiRegistry` and `createA2uiExtensionRegistry` fill them in, and a registry built by hand passes `functions`, `{}` for none.

## 0.19.1

- In a `TabsList` with `dragToSelect` that scrolls, a finger or pen on the selected tab scrolls the list like any other tab. The mouse still drags the selection, and a list that fits still drags by touch.
- A tap or click on a tab no longer scrolls the list in one jump before the selection's reveal: only keyboard focus reveals a tab at once. Under `MotionProvider` a tapped tab now scrolls into place on the indicator's spring.

## 0.19.0

- `RegionStageViewport` takes an optional `overlay`: SVG drawn above the hover, selection and focus outlines, in the drawing's coordinates. Put names there so an outline never runs through them, and pins so an outline never crosses their markers. Pointer events pass through the overlay to the regions underneath, except on its pins. Pins in the overlay keep their screen size and come after the viewport's children in the arrow-key order. The A2UI RegionStage draws its pins there.

## 0.18.1

- A hovered RegionStage shape region draws its outline above every shape, so it keeps its full width along borders shared with regions drawn after it, and a tap leaves no outline behind.

## 0.18.0

- New `SelectionIndicator` draws a decorative tile behind the selected descendant of its parent. By default that is the element with `aria-pressed="true"`, `aria-selected="true"` or `aria-current`; `selector` picks another. It measures layout px, so it lines up inside scaled ancestors and scrolled containers and around inline-block items on wrapped lines of text, follows when the selection changes or an `itemSelector` match resizes, and hides when nothing is selected. It re-measures on attribute changes, so a custom `selector` must stop and start matching through an attribute. Give the parent `position: relative` and `isolation: isolate`. `--rad-selection-indicator-color` and `--rad-selection-indicator-radius` style it, and `--rad-selection-indicator-outset-inline` and `--rad-selection-indicator-outset-block` reach past the selection, or tuck in when negative. Under `MotionProvider` it springs with the `follow` profile; with `stretch` the edges ahead pull harder than the edges behind, so it stretches on its way and gathers itself when it arrives.
- `MotionProvider` takes an optional `mode` that replaces the theme's motion mode for its subtree and keeps the theme's springs. `mode="system"` lets one part of a page spring under a theme that turns motion off. Put it inside any `ThemeScope`, which sets its own theme's profile. A theme's explicit `skeleton` still wins.
- `TabsList` takes `reveal="center"` to centre the selected or focused tab when the list scrolls, short of its ends. The default, `nearest`, still brings the tab just inside the nearer edge.
- Under `MotionProvider` a scrolling `TabsList` with `dragToSelect` scrolls to the selected tab on the indicator's spring, starting in the same frame. A centred indicator holds still while the tabs slide under it, and it travels only where the list cannot scroll. Wheel and touch input hand the scroll back at once.

## 0.17.0

- Slider gains opt-in `stops`, the values it settles on. Stops sit on the track by value, so uneven gaps keep their length, and `min` and `max` default to the first and last stop. A drag snaps to the nearest stop, arrow keys move one stop, Page keys about a tenth of the track and Home and End to the first and last stop. A small step from an assistive technology moves one stop that way. `onChange` and `onValueChange` fire only when the value moves to another stop. With `snapOnRelease` the drag is free and lands on the nearest stop.

## 0.16.3

- Tabs, ToggleGroup, Toolbar and Menubar measure their lists after the browser lays out a frame and before it paints, so mounting them no longer forces style or layout. AnnotatedText's tab stops settle the same way. Overflow fades, indicators, the selected tab's scroll position and tab stops still show from the first painted frame. A TabsList that mounts hidden scrolls its selected tab into view when it is shown.

## 0.16.2

- A scrolling TabsList scrolls by touch on iPhone and iPad again. There a list that scrolls takes the pointer in its 0.75rem of paint room around the track, as iOS WebKit never touch-scrolls a container that ignores the pointer.

## 0.16.1

- A dragged ToggleGroup segment lands under the pointer when an ancestor is scaled, and never on a segment that a surrounding `fieldset` disables.

## 0.16.0

- ScrollArea, TableContainer, Matrix and the horizontal Stepper fade each end that hides content. A fade grows as you scroll away from its end, follows the nearest `dir`, and leaves frames, scrollbars, a one-axis ScrollArea's bar and a DataTable's sticky header opaque. A two-axis ScrollArea keeps the plain cut, since its content runs under both bars. Keyboard focus scrolls content clear of the fade. A focused scroller drops its fade, so Safari, which clips a masked box at its border, keeps its focus ring; Safari still clips a fading scroller's outer shadow. `--rad-scroll-area-edge-fade`, `--rad-table-edge-fade`, `--rad-matrix-edge-fade` and `--rad-stepper-edge-fade` (default `2rem`) size it; `0` cuts content sharply. Forced colors keep the plain cut.

## 0.15.0

- A scrolling TabsList fades each end that hides more tabs. In left-to-right lists it also blurs the tabs that end cuts, except the selected tab. Keyboard focus stops clear of the fade. `--rad-tabs-edge-fade` (default `2.75rem`) and `--rad-tabs-edge-blur` (default `4px`) size the effect; set both to `0` to cut tabs sharply.
- A scrolling TabsList takes its direction from its nearest `dir`, so a left-to-right list on a right-to-left page clips its overflowing corners on the right side.

## 0.14.5

- Tabs clipped at a scrolling edge follow the track’s corner shape. Before hydration, horizontal tab lists clip both ends to the track.

## 0.14.4

- Stabilized Chromium interaction tests for native media playback, toast expiry, pending dialog saves and real touch gestures.

## 0.14.3

- Chart inspection points keep their focus, keyboard tab stop and tooltip when rows and series with hyphenated keys change order.

## 0.14.2

- A segmented ToggleGroup gains opt-in `dragToSelect`: drag the selected segment and the indicator follows, then release to select the nearest enabled segment.

## 0.14.1

- A2UI DateTimeInput displays four-digit early years and preserves the intended year and historical local seconds when writing zoned edits back to UTC.

## 0.14.0

- **Breaking:** A mounted, accessible `Button` with `iconOnly` and no name now throws. Change `<Button iconOnly><Glyph /></Button>` to `<Button iconOnly aria-label="Archive"><Glyph /></Button>`. `DialogContent` honors an explicit `aria-labelledby` over its generated title ID.

## 0.13.13

- Enter now expands or collapses a Tree or TreeSelect branch, retries a failed load and selects a leaf. Space continues to select the active row.

## 0.13.12

- Spring drag handles, animated disclosures and expandable Stages preserve input, sizing and focus inside same-origin iframe portals.

## 0.13.11

- Localized option filtering reuses label search data across keystrokes and speeds up searches over punctuated and accented labels.

## 0.13.10

- Scrolling a virtual DataTable reuses row eligibility, selection totals and focused-row positions for unchanged data.

## 0.13.9

- A2UI surfaces isolate client-side adapter failures to the affected node and report its identity through onDiagnostic.

## 0.13.8

- An uncontrolled Carousel keeps its active slide when items reorder and selects the first remaining slide when the current one disappears.

## 0.13.7

- A horizontal TabsList clips the block axis without scrolling it, so a trackpad never moves the row of tabs up or down.

## 0.13.6

- DragAndDrop keeps unloaded items in their saved order when a visible item moves within or between containers.

## 0.13.5

- Form follows edits from external controls, and composite controls follow their current form owner on reset.

## 0.13.4

- ListBox, TreeSelect, Cascader and Dropzone notify their form when a user changes the submitted selection.

## 0.13.3

- Form attributes native date, time and color validation errors to the named field and clears that field’s error when its editor is edited. Date range endpoints use their own names.

## 0.13.2

- A required Select accepts an explicitly chosen empty-string option and rejects a missing choice, in either item order.

## 0.13.1

- Tree, TreeSelect and Cascader discard children from a replaced loader and refresh expanded branches with the current data source.

## 0.13.0

- Breaking for A2UI RelationGraph. Generated graphs previously drew every node and edge. Graphs over 64 nodes or 128 edges now show a text summary with a sample of node labels. Split large diagrams to keep them interactive.

## 0.12.0

- **Breaking:** TabsList draws its track on a new `tabs-list-track` wrapper and lets triggers paint up to 0.75rem past the track without clipping; tabs scrolled past an end still stop at the track's edge. `className` and `style` now go to the track; `ref`, native props and the scroll and overflow attributes stay on the `role="tablist"` element. Selectors in `className` that reach triggers as direct children need a descendant combinator.
  - Before: `<TabsList className="[&>[role=tab]]:flex-1">`
  - After: `<TabsList className="[&_[role=tab]]:flex-1">`
- A sideways wheel over the gaps between tabs scrolls the tab list.

## 0.11.2

- Catalog action snapshots, A2UI surface metadata and drag layouts preserve caller-defined keys such as `__proto__` in serialized values.

## 0.11.1

- A2UI media loads the absolute URL approved by all enclosing providers. Nested providers inherit the nearest icon map.

## 0.11.0

- AppShell keeps the hidden skip link inside the viewport so RTL and LTR switch layouts at the same width.
- Sidebar headings use the same gap to their first item as field labels use to their input.
- AppShell mirrors the sidebar spring from the outer edge in both text directions.
- AppShell uses the same default inset for its header, main content, and navigation.
- AppShell centers icon links in the collapsed sidebar and places the Storybook toggle above the rail.
- AppShell restores focus to the mobile sidebar trigger after pointer activation in WebKit.
- AppShell Storybook uses one research workspace to show desktop collapse and the mobile drawer.

## 0.10.8

- Small charts fit narrow containers and dense charts retain horizontal scrolling. Hover and focus targets stay centered on the plotted marks.
- Charts Storybook uses one dataset to show line, bar, area, and pie views.
- Charts open their data table in a single themed disclosure. Standalone chart data tables use the shared table frame.

## 0.10.7

- Timeline connects its markers continuously, uses themed corners on inner marks, and aligns timestamps in one column. The current item is indicated by its marker.
- Timeline Storybook uses one shipment history with a reading-direction control.

## 0.10.6

- DataTable sorting and Stepper completion use the icons supplied by IconProvider.
- DataTable aligns sortable and plain column headings and uses Font Awesome sort icons.
- DataTable shows a single bottom edge at the end of a virtual list.
- DataTable Storybook shows one invoice list with sorting, selection, and a choice of row sets.

## 0.10.5

- Matrix region labels follow their region’s themed corner shape.

## 0.10.4

- RelationGraph uses themed node corners and draws selection on the node border so it moves with Physis.
- RelationGraph Storybook shows one selectable release cycle with a layout control.

## 0.10.3

- Stage follows themed panel corners, including the exposed edge of a docked view.
- Stage Storybook uses a workshop-notes demo to show expansion, editing, and scrolling.

## 0.10.2

- Table Storybook shows one team directory with cell actions, density, and horizontal scrolling.
- Wide tables scroll with the left and right arrow keys in WebKit.
- Framed tables have a single bottom border.

## 0.10.1

- Matrix keeps region corners close to the surrounding cells and shows one seat picker in Storybook.

## 0.10.0

- RegionStage uses themed panel corners and shows selection, zoom, and a pin callout in one floor-plan story.
- RegionStage supports themed rectangular regions. Rectangles and interactive pins expose a surface for Physis.

## 0.9.7

- NumberFormatter Storybook shows a single invoice with adjustable value, currency, and locale.

## 0.9.6

- ScrollArea Storybook uses one themed activity log to demonstrate vertical and horizontal scrolling.

## 0.9.5

- Rating uses a themed hover and press surface, with lighter outlines for unselected stars. Storybook shows editable, read-only, and custom heart ratings.
- Hover over any Rating mark to preview its score. Drag across the marks and release to select.

## 0.9.4

- Field labels and Fieldset legends use regular weight by default.
- Fieldset Storybook shows group validation and how to disable a group in one contact-details example.

## 0.9.3

- Form Storybook shows one invitation example with validation, submission errors, recovery, and reset.

## 0.9.2

- Compare Storybook shows one responsive plan comparison with themed panels, working actions, and controls for plan count and spacing.

## 0.9.1

- Evenly inset the ColorInput picker trigger and make its swatch match the submitted color.
- Keep ColorPicker’s internal groups borderless when using Radiant’s standalone stylesheet.
- Keep a constrained Popover scrolled when its placement is recalculated.
- Align ColorInput’s popup and gradient corners using the theme’s surface radius.

## 0.9.0

- Tabs gains opt-in drag selection with a spring outline that resizes as it moves between tabs.
- Storybook shows the Tabs drag selection toggle.

## 0.8.1

- DragAndDrop rows slide aside to show the destination before drop.
- DragAndDrop Storybook uses one task board that also shows how capacity works.
- DragAndDrop containers follow the themed panel radius and corner shape.

## 0.8.0

- Card Storybook lets you show, hide, and edit the header, body, and footer.
- CardLink makes the whole card a single link with surface hover, keyboard focus, and press feedback.

## 0.7.9

- SortableList Storybook uses one priority list for pointer and keyboard reordering.
- SortableList rows slide aside during a drag to preview the item’s destination.

## 0.7.8

- Split Storybook shows one responsive trip layout with themed panel corners, ratio, spacing, and panel order controls.

## 0.7.7

- Give the ColorPicker area stable themed corners and keep its selection marker visible at the edges.
- Show the current color and opacity next to ColorPicker’s output value.

## 0.7.6

- InlineEdit Storybook uses one rename example that also shows how validation works.

## 0.7.5

- Grid Storybook shows a responsive course list with themed tile corners, a column limit, and gap controls.

## 0.7.4

- Resizable Storybook shows a two-panel split with orientation, direction, and disabled controls.
- Resizable keeps its divider visible and centers hover feedback. Pointer clicks leave the focus ring hidden.

## 0.7.3

- Command highlights the first enabled match while a search has text, so Enter runs it without arrowing first.

## 0.7.2

- Match Dropzone's focused border and outline to the error color for invalid fields and rejected files.
- Keep Dropzone's corners the same size as its file feedback grows.

## 0.7.1

- Stack Storybook uses one responsive action layout with orientation, spacing, and wrapping controls.

## 0.7.0

- AudioPlayer uses larger themed corners and balances the spacing around the play icon and timestamp.
- AudioPlayer Storybook shows playback, grouped compact players, and a load error.
- AudioPlayer uses Font Awesome play and pause icons and accepts app icons through IconProvider.

## 0.6.7

- AspectRatio Storybook uses one responsive image crop with three ratio options.

## 0.6.6

- FileInput uses the error color for the focused trigger's border and outline when invalid.
- FileInput Storybook shows single and multiple file selection.

## 0.6.5

- Reveal Storybook shows manual navigation and optional playback in one responsive example.

## 0.6.4

- RangeSlider shares Slider’s track styling and Physis thumb motion, with focus shown on the active thumb.
- RangeSlider Storybook shows one nightly-rate example with both values.

## 0.6.3

- OTPField Storybook shows numeric and alphanumeric entry.
- Clicking between OTPField slots puts the caret at the nearest slot.

## 0.6.2

- Spoiler Storybook shows a clipped preview and short content that fits.

## 0.6.1

- Slider’s focus outline follows the theme’s control corners.
- Slider uses a slimmer, neutral track by default.
- Slider lets Physis animate the thumb during dragging and keyboard adjustment.
- Slider can drag continuously and snap to the nearest step on release.
- Slider Storybook focuses on horizontal and vertical examples with live values.

## 0.6.0

- TimeInput uses rounded focus highlights and lets Left and Right move between clock segments at the edge of each value.
- TimeInput draws colons with an icon and gives AM/PM more space.
- **Breaking** TimeInput removes the AM/PM underline and its `--rad-time-input-period-indicator-color` styling variable. Set `--rad-time-input-period-color` to customize the label.
- TimeInput Storybook focuses on basic entry, seconds, and localized digits.

## 0.5.8

- Accordion Storybook shows single, controlled, and multiple selection with shipping and returns.

## 0.5.7

- DatePicker and DateRangePicker show an outlined calendar button outside their date editors.
- Field borders use the same resting color as neutral outline buttons.
- DateRangePicker Storybook focuses on an empty range, presets, and Hungarian date entry.

## 0.5.6

- Carousel highlights the current slide number with the theme’s selected button style.
- Carousel Storybook shows a single example with navigation and playback controls.

## 0.5.5

- Collapsible keeps its rounded trigger and hover color when opening and closing.
- Closed Collapsible and Accordion panels no longer leave an empty strip beneath their triggers.
- Collapsible Storybook shows a shipping disclosure and order notes controlled from a button.

## 0.5.4

- Tour keeps the same step spacing on pages without a CSS reset.
- Tour Storybook shows one two-step walkthrough.

## 0.5.3

- The DatePicker and DateRangePicker calendar triggers match the date segments, and their popups keep the Calendar panel's corners and fit narrow screens.
- DatePicker Storybook focuses on an empty date, available dates, and Hungarian date entry.

## 0.5.2

- HoverCard Storybook focuses on a contributor preview with a working destination link.

## 0.5.1

- Tooltip uses the theme’s tight vertical spacing and group spacing horizontally.
- Initially open tooltips appear in WebKit even when their trigger still needs layout at mount.
- Tooltip Storybook shows a save action and an icon button.

## 0.5.0

- **Breaking** DateField, DatePicker and DateRangePicker previously exposed their date segments as textboxes. Query them by their localized names with the `spinbutton` role.
- Date editors use three rounded boxes in locale order and support caret movement, segment navigation and adjustment with the arrow keys.
- DateField Storybook shows an empty date, a French day-first date, and a Hungarian year-first date.

## 0.4.0

- **Breaking** Stepper’s `step` and `indicator` parts previously styled separate elements. Both now style the marker button. Target `[data-slot~="stepper-item"]` for layout around the whole step.
- Stepper confines hover and press feedback to the marker, connects the marker edges, and keeps status labels available to screen readers. Completed steps use a Font Awesome check.
- Stepper Storybook focuses on linear navigation and a vertical workflow with an error.

## 0.3.7

- Toast uses the theme’s normal spacing for its padding.
- Toast Storybook shows a save confirmation and a queue with an undo action.

## 0.3.6

- Pagination keeps its spacing at the first and last pages and aligns page digits.
- Pagination Storybook shows local page buttons and URL links with a Font Awesome ellipsis for skipped pages.

## 0.3.5

- Alert uses the theme’s normal spacing for its padding.
- Alert Storybook shows a static notice and draft feedback with live announcements.

## 0.3.4

- Calendar bounds its panel corners, leaves room for day motion, connects selected ranges within each week, and uses Font Awesome month chevrons.
- Calendar Storybook focuses on single dates, date ranges, and right-to-left navigation.

## 0.3.3

- Command Storybook shows grouped actions and a prefilled search.
- Command gives results room to animate inside the scrolling list.
- Command aligns the title and results with the search text, spaces out result rows and groups, and fits the outer corners around its compact inset.

## 0.3.2

- EmptyState Storybook focuses on first use, no results, and failed loading, with Font Awesome icons.

## 0.3.1

- ListBox aligns the panel corners around its rows, uses Font Awesome checkmarks, and gives options room to animate.
- ListBox shows required validation on the list and highlights selected rows.
- ListBox Storybook focuses on choosing one or several templates.

## 0.3.0

- Drawer Storybook compares flush and inset side and bottom panels.
- Drawer supports inset spacing, uses Dialog’s theme radius at its exposed corners, and borders only the exposed edges.

## 0.2.40

- Indicator Storybook shows a capped inbox count and an availability dot.
- Indicator markers scale the theme’s corner radius to the dot or count.

## 0.2.39

- Cascader matches its popup corners to the trigger and uses full-height dividers and Font Awesome chevrons. Open branches stay highlighted.
- Cascader Storybook focuses on choosing a path, loading a column, and right-to-left navigation.

## 0.2.38

- AlertDialog Storybook focuses on confirming a discard and waiting for an async action.

## 0.2.37

- Avatar Storybook focuses on the image and its fallback.

## 0.2.36

- TreeSelect matches the trigger and popup corners, leaves room for row motion, and keeps even padding around selected paths as they wrap.
- TreeSelect Storybook focuses on a single choice, multiple checkboxes, and a virtual archive.

## 0.2.35

- Dialog Storybook focuses on a simple modal, a controlled form, and nonmodal and nested dialogs.
- Nonmodal dialogs use compact spacing by default.
- Dialog and Drawer use the Font Awesome Xmark for icon-only close buttons.

## 0.2.34

- Skeleton Storybook focuses on a single placeholder and a text block.
- Themes can control the Skeleton pulse independently of interaction motion.

## 0.2.33

- Tree uses branch guides, Font Awesome chevrons, and shared checkbox styling for checked and mixed rows.
- Adjacent selected Tree rows share one highlight and motion surface, and virtual trees keep their rows clear of the viewport edges.

## 0.2.32

- Menubar Storybook focuses on document commands and a controlled menu.
- Menubar titles use regular-weight text.

## 0.2.31

- RingProgress Storybook shows measured progress, unknown progress, and a segmented meter.
- RingProgress renders clean indeterminate dashes and joins adjacent segments without gaps.

## 0.2.30

- Select popup corners match the trigger, with room for options to animate.
- Select Storybook focuses on basic selection and grouped options.

## 0.2.29

- ContextMenu Storybook focuses on file actions and a controlled menu.

## 0.2.28

- Meter Storybook shows a storage reading and its three threshold states.
- Meter fills the full track height in Chromium.

## 0.2.27

- Autocomplete Storybook shows free text with suggestions and labels that differ from the inserted value.

## 0.2.26

- Simplify the Menu stories, give menu rows room to move, and close submenus when the pointer leaves the opener and panel.
- Menu uses Font Awesome checkmarks and chevrons, with full-width separators spaced to match the panel inset.

## 0.2.25

- MultiSelect Storybook shows basic selection and a controlled selection limit.
- MultiSelect and multiple Combobox collapse the empty editor row when focus leaves the field.
- Progress Storybook focuses on known progress, indeterminate progress, and custom value text.

## 0.2.24

- Popover Storybook uses a short delivery example with separate stories for a form, controlled state, and nesting.

## 0.2.23

- Separator Storybook examples focus on horizontal, vertical, and decorative rules.

## 0.2.22

- Multiple Combobox focuses the textbox on tag-label clicks and keeps its corners consistent as tags wrap.
- Combobox Storybook focuses on single, multiple, and server-filtered selection.
- The Combobox popup matches the field corners and gives options room to animate.
- The multiple Combobox chevron stays centered as selected tags wrap.

## 0.2.21

- Tabs panels match the tab list’s corner radius and shape by default.
- Tabs use regular-weight labels. Selected tabs and pressed buttons use a softer theme accent, with a separate keyboard focus outline.
- Drag or swipe an overflowing tab strip to see more tabs.

## 0.2.20

- ThemeScope Storybook shows nested themes and mode overrides alongside a compact preset comparison.

## 0.2.19

- TagsInput focuses the textbox when you click a tag label.
- TagsInput keeps its corner radius when tags wrap onto another row.
- TagsInput Storybook shows basic editing and one controlled example.

## 0.2.18

- LocaleProvider Storybook examples show a locale switch, nested writing directions, and document scope.

## 0.2.17

- NavigationMenu Storybook shows one site menu with two panels and a direct link.
- NavigationMenu closes when hovering a top-level link. Its compact viewport and button-styled rows use matching inset corners.
- NavigationMenu opens and closes faster on hover, and submenu highlights fade in more quickly.

## 0.2.16

- Tag Storybook uses one example for removing and restoring labels.
- Tag aligns the remove button with the outer corner and uses a centered close icon.

## 0.2.15

- Spinner Storybook examples show loading text, a standalone indicator, sizes, pending buttons, motion off, and a replacement icon.

## 0.2.14

- NativeSelect selection highlights follow the listbox corner shape and inset radius.

## 0.2.13

- AnnotatedText Storybook shows stacked labels, overlapping spans, and multiple arcs in one sentence.
- AnnotatedText centers span labels vertically inside their bands.

## 0.2.12

- Breadcrumb Storybook examples show a default trail and a narrow wrapping trail.
- Breadcrumb separators can mirror custom icons in right-to-left layouts with `mirrorInRtl`.

## 0.2.11

- NativeSelect Storybook examples focus on the picker, Field states, grouped options, and multiple selection.
- NativeSelect focus outlines match the invalid border color.
- NativeSelect uses an inset chevron and themed listbox rows with readable focus colors. The dropdown and listbox share the same control corners.

## 0.2.10

- NavLink’s optional active outline renders with the standalone stylesheet.

## 0.2.9

- NavLink Storybook examples focus on current-page links and groups.
- NavLink uses a filled active row. A custom `indicatorColor` now outlines the whole row.
- NavLink group triggers keep their rounded shape and leave space around nested links.

## 0.2.8

- CodeBlock Storybook shows copying and line numbers in one example.
- CodeBlock copy actions show the shared copy icon and confirm success inside the button.

## 0.2.7

- Link Storybook examples focus on inline and action variants.

## 0.2.6

- InlineCode has one Storybook example that shows code inside a sentence.
- Switch Storybook examples focus on the default and Field states.
- Switch focus outlines match the invalid border color.
- The Switch thumb follows the track’s Physis contour.
- Switch labels use regular weight. The thumb slides and the colors ease when the setting changes.
- A mouse drag can start after leaving the Switch while the button is held.

## 0.2.5

- Toolbar Storybook examples focus on formatting and menu navigation.

## 0.2.4

- Highlight adds even padding around whole-word matches.

## 0.2.3

- ToggleGroup Storybook examples focus on single and multiple selection.

## 0.2.2

- RadioGroup Storybook examples focus on selection and Field states.
- Radio option descriptions align with their labels.
- Radio focus outlines match the invalid border color.
- Selected radios show a primary-colored dot with a gap around it.

## 0.2.1

- Kbd uses regular-weight text for keys and combinations.

## 0.2.0

- Breaking: CopyButton puts the success label inside the button with a checkmark. It previously showed success beside the button. Style the success label through Button and supply the copy glyph through `IconProvider`.

## 0.1.1

- CheckboxGroup Storybook examples focus on group selection and Field states.
- Checkbox shows a hollow inset square for its mixed state.

## 0.1.0

- Breaking: ButtonGroup keeps each button's shape and uses half the theme's normal spacing. It previously joined buttons at their borders. Set `components.buttonGroup.gap` to customize spacing and style corners through Button.

## 0.0.111

- Checkbox uses a regular-weight label and shows an inset square when checked.

## 0.0.110

- Button Storybook examples focus on the default, pressed, and pending submit states.

## 0.0.109

- NumberField joins the stepper buttons and aligns the group’s inset and corners with the field.

## 0.0.108

- PasswordInput supports press-and-hold reveal and custom show and hide icons in either reveal mode.
- PasswordInput aligns the reveal button’s inset and corners with the field.

## 0.0.107

- InputGroup focuses the field when you click its padding or the gap between the field and an addon.
- InputGroup keeps the default corners at the control radius when a grouped textarea grows.

## 0.0.106

- When a message is refused, such as a component with an invalid ID, `A2uiSurface` drops its loading placeholders and clears `aria-busy` until the next accepted message, and still reports the error to `onDiagnostic`. A refused `createSurface` no longer blocks a corrected one.
- `IconProvider` lets an app supply the check, indeterminate, chevron, close, calendar, grip and spinner icons that Checkbox, Select, Combobox, Collapsible, Calendar, DatePicker, SortableList, DragAndDrop, Sidebar, DialogClose and Spinner draw.
- Breaking: a `DialogClose` or `DrawerClose` without children draws a close icon (the app's `close` icon when supplied) and requires `aria-label` or `aria-labelledby`. Before, it rendered an empty button.

## 0.0.105

- Textarea caps its inherited corner radius at half the height of a single-line control, so the corners keep their shape as the textarea grows.
- Textarea draws an inset resize grip that follows the corner shape in browsers that support grip styling.

## 0.0.104

- Focused controls use a primary-colored border with a solid outline in the same color at 50% opacity. Invalid text inputs and checkboxes use their error border color for the outline. The outline touches the border and uses the system focus color in forced colors.

## 0.0.103

- `DragAndDrop` containers take the theme's `color.neutral` background. Before, they read an undeclared colour variable and fell back to light grey in every theme and mode, which left labels unreadable on dark themes. The full message now mixes danger toward the foreground so it reaches 4.5:1 on the container.

## 0.0.102

- `Reveal` adds optional playback: `playback` with `playLabel` and `pauseLabel` adds a play and pause toggle, timed by `interval` (1000–60000 ms, default 5000; `RevealItem.interval` overrides it) and wrapping with `loop`. The catalog and A2UI `Reveal` add `playback`, `interval` and `loop`; `A2uiSurface` `labels` gains `revealPlay` and `revealPause`.
- Add `DragAndDrop`, named `DragAndDropContainer`s whose `DragAndDropItem`s move by dragging a handle (pointer or touch), by tapping an item and then a container, or with the keyboard (Space or Enter picks up and drops, Left and Right change container and mirror in right-to-left text, Up, Down, Home and End reorder within one, Escape cancels). The value maps container values to item values (`value`, `defaultValue`, `onValueChange`) and submits as one JSON object. A container with `capacity` refuses more items and says why through `fullText`; every announcement names the source and destination containers. Themes style it through `components.dragAndDrop`. The canonical and A2UI extension catalogs add `DragAndDrop` (a new `object` binding type), which takes text from the new `A2uiSurface` `labels.dragDrop*` and shows static containers with a `defaulted` diagnostic without them.

## 0.0.101

- `RelationGraph` keeps edge labels clear of each other and of nodes: a label that would overlap slides along its own edge, and `tree` and `layered` rows move further apart when no spot along the edge is clear. Before, labels of edges from different parents into one node could sit on top of each other in `layered` graphs.

## 0.0.100

- Add `AudioPlayer`, a styled player for short clips on a native `<audio>` element: a play/pause toggle (`playLabel`, `pauseLabel`), a `Slider` scrubber (`seekLabel`) and locale-aware time. `compact` keeps only the toggle and requires an accessible name; inside an `AudioPlayerGroup`, one player plays at a time. Themes style it through `components.audioPlayer`. A2UI `AudioPlayer` renders it when `A2uiSurface` `labels` set `audioPlay`, `audioPause` and `audioSeek` (plus optional `audioError`); otherwise it keeps native controls and reports a `defaulted` diagnostic.
- Add `RegionStage`, a pan-and-zoom SVG drawing in its own `viewBox` with `RegionStageControls`, selectable `RegionStageRegion` shapes in series colors (`type`, `value`, `onValueChange`) and `RegionStagePin` markers with Popover callouts. Themes style it through `components.regionStage`. The canonical and A2UI extension catalogs add `RegionStage`; its zoom buttons take names from the new `A2uiSurface` `labels.zoomIn`, `zoomOut` and `zoomReset`, and render only when all three are set.
- Add `RelationGraph`, `nodes` and directed `edges` with optional labels, laid out from the data as a `tree`, in layers (`layered`) or on a circle (`circular`), mirrored in right-to-left text. Nodes and edges take series colors and `highlighted` or `muted` emphasis; `type`, `value` and `onValueChange` add single or multiple selection. The graph is sized in em. One node is in the tab order; Left and Right move along a row or around the ring, Up and Down to the next row, preferring linked nodes; each node announces its connections and edge descriptions through `connectionText`. Large graphs scroll and pan inside the host. Themes style it through `components.relationGraph`. The canonical and A2UI extension catalogs add `RelationGraph`; A2UI takes connection text from the new `A2uiSurface` `labels.relationOutgoing` and `labels.relationIncoming`, and reports a `defaulted` diagnostic without them.
- Breaking: every family's `series` prop takes the new `SeriesNumber` type, a number from 1 to 8. Before, `MatrixCell`, `MatrixMarker` and `MatrixRegion` took the `SeriesIndex` string `'1'` to `'8'` and `AnnotatedText` exported `AnnotatedTextSeries`; now they take `SeriesNumber` (`series={3}` instead of `series="3"`), a string throws, and `AnnotatedTextSeries` is removed. Colors do not change, and `SeriesIndex` stays the `tokens.series` key.

## 0.0.99

- Add `AnnotatedText`, text split into `tokens` with tagged `spans`, labels stacked under tokens, and `arcs` between tokens. Spans may overlap and nest, each in its own lane and series color; arcs are measured from the token boxes and redrawn as the text wraps, resizes or changes direction. One token is in the tab order, arrow keys, Home and End move between tokens, and each token announces its text, labels, spans and arcs. Themes style it through `components.annotatedText`. The canonical catalog and A2UI extension catalog add `AnnotatedText` (`label`, `tokens`, `spans`, `arcs`), and `validateA2uiAccessibility` flags one without a label.
- Add `Matrix`, an interactive grid with `MatrixRow`, `MatrixColumnHeader`, `MatrixRowHeader`, `MatrixCorner`, `MatrixCell` (`value`, `state` of `active`, `muted` or `highlighted`, `series` 1 to 8, `disabled`, `altText`), `MatrixMarker` (`solid` or `outline`) and `MatrixRegion` (`row`, `column`, `rowSpan`, `columnSpan`, `label`), which outlines a block of cells and describes each cell inside it; spans stop at the last row and column, and a region starting outside the grid is hidden. Arrow keys, Home, End and Ctrl+Home or End move a roving tab stop that remembers the last cell and moves to a neighbour when that cell is removed; Space, Enter or a click selects cells with a `value` (`type: 'single' | 'multiple'`). Rows share `columns` tracks of at least `components.matrix.cellSize`, and the Matrix scrolls sideways when they do not fit. The canonical and A2UI extension catalogs add `Matrix` with `columns`, `rows` of cells, `regions` and `selection` bound to a string list, and `validateA2uiAccessibility` flags a Matrix without a label or with an unlabelled row or column.
- New `SortableList` and `SortableListItem` reorder a list by dragging a handle or with the keyboard, with `value`, `defaultValue`, `onValueChange`, `name`, app-written `instructionsText`, `pickUpText`, `moveText`, `dropText` and `cancelText`, and an optional `handleLabel`. The catalog and the A2UI extension catalog add `SortableList`; `A2uiSurface` labels add `sortableInstructions`, `sortablePickUp`, `sortableMove`, `sortableDrop`, `sortableCancel` and `sortableHandle`.

## 0.0.98

- A2UI `ChoicePicker` takes its filter input's name and placeholder from the new `A2uiSurface` `labels.filter`, a `{label}` template or a function of the picker's label, instead of fixed English text. Without it, a `filterable` picker shows every option with no filter and reports a `defaulted` diagnostic.
- `Cascader` columns switch to compact padding by their own width instead of the viewport width. Columns shrink to fit a popup narrowed by a small viewport, and keep wide padding on a wide screen however many levels are open.
- A horizontal `TabsList` whose tabs overflow fades the logical edge that hides more tabs and marks it with `data-overflow-start` or `data-overflow-end`, so the A2UI `Tabs` shows it too; forced colors keep the system scrollbar instead. Focus, arrow keys, Home, End and a new selection scroll only the list to bring the tab clear of the fade, smoothly unless reduced motion is on.
- `AppShell` switches to its mobile layout, with the sidebar in a `Drawer`, when the shell itself is narrower than 40rem. Before, it followed the viewport, so a shell in a narrow preview pane or iframe region of a wide window kept its 16rem sidebar; now a shell narrower than 40rem in a wide window uses the drawer. In a box that sizes to its content, the shell is 64rem wide, or the viewport width when that is narrower, and never wider than its containing block, so on a phone it fits the screen and uses the drawer. `--rad-sidebar-width` and `--rad-sidebar-collapsed-width` take lengths, not percentages.
- A filterable A2UI `ChoicePicker` with radio or checkbox display puts its filter input inside the group, after the label and before the options, as chips already did, so screen readers hear it as part of the group. Before, the filter sat above the label, outside the `<fieldset>`. The picker's root is now that `<fieldset>` (`data-slot="field a2ui-choice-picker"`), which no longer carries the `radio-group` or `checkbox-group` slot.
- The A2UI extension catalog's `Row` takes `wrap` (default `false`) so its children can wrap onto more lines in a narrow column. Surfaces on the basic catalog keep the specification's `Row`, which has no `wrap`.

## 0.0.97

- An invalid grouped `Field` (`RadioGroup`, `CheckboxGroup`, `Rating`, `ColorPicker`, `Fieldset`, and A2UI `ChoicePicker`, chips included) puts `aria-invalid` and its error on each control inside, so screen readers announce the error on focus; the `<fieldset>` keeps its description and caller `aria-describedby`, and keeps `aria-invalid` and the error only while some control inside lacks them, such as one in a nested `Field`. A plain `Input`, `Select`, or other Radiant control placed directly in a group now turns invalid and reads the group error. A caller `aria-invalid` on a group now also marks its controls and paints it invalid.
- A horizontal A2UI `List` wraps its items onto more lines instead of overflowing a narrow column. The A2UI `Row` still keeps one line, as the canonical Row does by default.
- `Button` is never wider than its container. Before, a label longer than the container pushed the button past its edge; now the label wraps inside the button and breaks inside a word only when the word alone is too long. Each run of text children renders in its own `span` inside the label.
- `StageHeader` puts `StageActions` beside a title of at least 12rem and wraps them below the title when they do not fit, from 30rem wide. Before, many or wide actions squeezed the title to a few pixels or overlapped it.
- `CompareItemHeader`, `CompareItemBody`, and `CompareItemFooter` break long words instead of overflowing their column.
- A Badge in an A2UI `Row` keeps short words whole while the text beside it shrinks, and wraps a long value within half the line. Before, a crowded Row could break a word such as "Open" between letters.
- The A2UI `Modal` trigger keeps its own width instead of stretching across the column.

## 0.0.96

- Add `seriesPalette(palette)` to `@cognitap/radiant/color` and the root: light and dark `tokens.series` solids for a `recommendColorPalette` result, moved in lightness only where the palette's surface, canvas, or foreground needs it, with `checks` and `pass` for the series contrast and color-vision targets (types `SeriesPalette`, `SeriesPaletteCheck`, `SeriesSolids`, and `SeriesVision`).
- Breaking: `chartPalette(palette)` is deprecated and its colors change. Before, it returned `series1` to `series6` from the `primary`, `support`, `success`, `warning`, and `danger` fills and the `neutral` foreground, so success sat next to danger; now it returns `series1` to `series8` equal to `seriesPalette(palette)`, so it also sets the `series7` and `series8` chart overrides. Migrate by setting `seriesPalette(palette).light` and `.dark` as `tokens.series` in each mode instead of `components.chart`.
- Add `--rad-typography-flow-component` (default `spacing.airy`) and `--rad-typography-flow-component-gap` (default `spacing.normal`), set at `typography.flow.component` and `componentGap`: inside `data-rad-prose` they space text from components and components from each other, and a direct child with `data-rad-flow="text"` spaces as text.
- Add `HeadingLevelProvider` and `useHeadingLevel(depth)`. Without `level`, `StageTitle`, `AlertTitle`, `EmptyStateTitle`, and `AccordionTrigger` use the provided level; a titled Stage and `AccordionContent` put their content one level deeper.
- `A2uiSurface` takes `headingLevel`, the level of the surface's top headings, and `prose`, which renders a root Column as a prose flow with prose text roles; another root reports a `fallback` diagnostic. Adapters receive `flow` (new `A2uiFlow` type).
- `LineChart`, `BarChart`, `AreaChart`, `PieChart`, `Timeline`, and grouped `Field` reset their margins in the components layer instead of with a utility, so prose spacing applies to them.
- Breaking: a `data-rad-prose` container no longer caps its own width. Before, it was limited to the body measure; now only its text children are, and components span the container. Add `max-inline-size: var(--rad-typography-roles-prose-body-measure)` to the container to keep the old width.
- Breaking: headings inside a titled Stage are one level below the title. Before, an Alert title in an A2UI Stage or a `StageBody` was `h2`, like the Stage title; now it is `h3`.
- Add intent layouts that adapt to their container, never the viewport: `Split` (`SplitMain`, `SplitSecondary`; `ratio`) stacks two areas below 40rem and keeps source order in both layouts; `Grid` fits equal items into as many columns as its width holds at `components.grid.minItemWidth` (12rem), up to `maxColumns` (1 to 6); `Compare` (a list of two to four `CompareItem`s with `CompareItemHeader`, `CompareItemBody`, `CompareItemFooter`; other counts throw) lines up options on shared rows from 32rem (48rem for four); `Reveal` shows `items` one at a time with host-labelled previous and next buttons, keeps hidden steps mounted, names each step group with `positionLabel`, and announces a newly shown step politely. All take `gap` from the spacing scale, throw on values outside their unions, and take 20rem in a box that sizes to its content. The canonical catalog and A2UI extension catalog add `Split` (`side` places the secondary area first at `start`), `Grid`, `Compare`, `CompareItem`, and `Reveal`; the A2UI path coerces out-of-range props and item counts with diagnostics, `A2uiSurface` `labels` gains `revealPrevious`, `revealNext`, and `revealPosition` (a function or a `{index}`/`{count}` template; without them a Reveal shows every step and reports a `defaulted` diagnostic), and `validateA2uiAccessibility` flags a CompareItem without a header.
- `Stage` can expand into a modal view and back without remounting its parts, so widget state, focus, selection and scroll survive. Set `expandTo` (`'dialog'` or `'panel'`, with `side` `'start' | 'end'`) and own it with `open`, `defaultOpen` and `onOpenChange`; the new `StageExpand` button toggles it, named by the required `expandLabel` and `collapseLabel`. The view is a native modal `<dialog>` named by `StageTitle` when it opens and a `generic` wrapper while collapsed: it contains focus, Escape and backdrop clicks collapse it, and it springs open under `MotionProvider` unless motion is reduced. Themes set its width with `components.stage.expandedWidth` (dialog) and `components.stage.panelWidth` (panel).

## 0.0.95

- Add `Stage`, a frame for custom widgets with `StageHeader`, `StageTitle`, `StageDescription`, `StageActions`, `StageBody`, and `StageFooter`. Stage is an inline-size container: its header and footer lay out by its own width, and it takes 20rem in a box that sizes to its content. `StageBody` `aspectRatio` holds the body size while content streams in, clips taller content, and leaves room for a body-filling control's focus ring. Themes style it through `components.stage`. The canonical catalog and A2UI extension catalog add `Stage` (`title`, `description`, `aspectRatio`, `padding`, `actions`, `child`, `footer`); the A2UI Stage is a group named by its title, and `validateA2uiAccessibility` flags a Stage without a title.
- Add `anchor` to `Popover`, `Tooltip`, and `HoverCard`: position against an HTML or SVG element, a viewport `{ x, y, width, height }` rect, or a rect getter instead of the trigger, with flipping, theme, and direction kept. Popups reposition on rect changes, scroll, resize, and SVG transform or `viewBox` changes; flipped rects are normalized, and non-finite ones keep the last position. Rect-anchored popups portal to the nearest HTML ancestor, even inside SVG. `useTooltip()` returns `anchorProps` for trigger-less anchors (new `TooltipAnchorProps` type). `PopoverContent` and `HoverCardContent` take `returnFocusRef`; without it, focus returns to the trigger, a focusable anchor, or the previously focused element. New types: `PopoverAnchor` and `PopoverAnchorRect`.
- Add the public series tokens `--rad-series-1-` to `--rad-series-8-` `solid`, `soft`, `border`, and `text` (`tokens.series`, with `SeriesIndex` and `SeriesTokens` types), which every theme and mode sets: eight distinct hues that stay apart under simulated color-vision deficiencies. Charts accept up to eight series.
- Breaking: chart colors change. Before, series 1 to 6 mixed `accent`, `focus`, `warning`, and `danger` with `foreground`, then used `foreground` and `muted-foreground`; now series N reads `--rad-series-N-solid` (blue, orange, emerald, pink, sky, amber, violet, red by default). `components.chart.series1` to `series8` still override them. A `PieChart` with more than six slices colors slices 7 and 8 with series 7 and 8 instead of repeating series 1 and 2.
- The A2UI extension catalog adds `Alert`, `Badge`, `Progress`, `Accordion`, `Table`, and `Toast` with their `tone`, `announce` and `density` vocabulary; invalid values coerce with diagnostics. `Accordion` items each name their `panel`. `Table` takes agent-defined `columns` and renders each of `rows`, usually a template over a data path keyed by item index, as a `Row` with one cell per column. `Toast` shows while the data path bound to `open` is true, so the host raises it by setting that path in reply to an action (writing false first to show it again); dismissal writes false, and it closes after 5 seconds unless `duration` is set. Toasts use an enclosing host `ToastProvider` and its viewport, else the surface's own viewport, named by the new `A2uiSurface` `labels.notifications` (without either, toasts render nothing and report a fallback diagnostic); `labels.toastClose` adds a close button. `validateA2uiAccessibility` flags missing alert, badge, toast and progress text, an unbound toast `open`, a missing table caption, rows that do not match the columns, and untitled or repeated accordion items.

## 0.0.94

- Add `A2UI_BASIC_CATALOG_REVISION` to `@cognitap/radiant/a2ui`, pinning the `@a2ui/web_core` release and specification basic catalog that Radiant's A2UI rendering was tested against and naming that release in the `catalog.json` description; the official basic `catalogId` is unchanged.
- Render the A2UI `Row`, `Column`, `List`, `Card`, `Divider`, `Tabs`, and `Modal` with Radiant `Stack`, `Card`, `Separator`, `Tabs`, and `Dialog`: `Row` and `Column` translate `justify` and `align` (unknown values fall back to the defaults) and box each child, growing it by `weight`; a templated `List` renders one item per data entry with paths relative to it; `Tabs` follow their panel components when reordered; and `Modal` opens a native dialog from its Button `trigger`, named by the trigger text. Escape and backdrop clicks close a `Modal`; the new `A2uiSurface` `labels.modalClose` adds a close button with host-supplied text. `validateA2uiAccessibility` flags untitled tabs and a `Modal` without a Button trigger or trigger text. Row and List hosts carry `data-slot` `stack a2ui-row` and `stack a2ui-list`.
- Breaking: the A2UI `Column` gap reads `--rad-spacing-normal` instead of `--rad-surface-gap` (both 1rem by default), and its `data-slot` changes from `a2ui-column` to `stack a2ui-column`, so exact `[data-slot="a2ui-column"]` selectors no longer match; use `[data-slot~="a2ui-column"]`.
- Add the A2UI extension catalog: `radiantA2uiExtensionRegistry` renders `Select` and `Combobox` (options from `items`, a literal list or a data binding), `RadioGroup`, `Switch`, and `Textarea` with `controlSize`, two-way binding and `checks`, alongside every basic component, and publishes `extension-catalog.json`. `Combobox` writes a bound `query`, sends a debounced `search` action and shows `loading`, so the host fetches results. `A2uiSurface` and `validateA2uiAccessibility` default to it and accept both catalog IDs; components outside their catalog degrade to text. `createA2uiRegistry` takes `extends`. The catalog `Switch` entry gains `controlSize`.
- A2UI `Button` stays disabled while its `checks` fail.
- Add `PUBLIC_THEME_TOKENS`, the `PublicThemeToken` type and `themeTokenVar` for components built outside Radiant, and `createA2uiExtensionEntry`, which turns an `extendCatalog` entry into an A2UI registry entry with its generated schema and guidance, `createA2uiExtensionRegistry`, which extends `radiantA2uiExtensionRegistry` with those entries under a host `catalogId` and adds the instructions their props need, plus `readA2uiValue`, `writeA2uiBinding`, `runA2uiAction` and `isA2uiChildNode` so app adapters use the surface state and actions without importing `@a2ui/web_core`; duplicate registry names now say they cannot shadow another entry.

## 0.0.93

- Add `Stack`, a one-dimensional flex layout with `orientation`, `gap` from the theme spacing scale, `align`, `justify`, and `wrap`.
- Breaking: catalog entries, including `extendCatalog` entries, require `guidance` (`{ whenToUse, whenNotToUse, examples: [string, string] }`) within `CATALOG_GUIDANCE_TOKEN_BUDGET`, with props written as `` `prop: value` `` spans the entry accepts; before, `guidance` was optional with optional examples. `@cognitap/radiant/catalog` adds `renderCatalogGuidance`, `renderCatalogInstructions`, `describeCatalogEntry` and `estimateCatalogTokens`. Generated A2UI catalogs carry wire-correct guidance in each description and per-catalog `instructions`.
- Render A2UI `Icon`, `Image`, `Video`, and `AudioPlayer` with native elements and controls, map icon names and check media URLs through `A2uiMediaProvider` (`icons`, `urlPolicy`; `lucideA2uiIcons` from `@cognitap/radiant/a2ui/lucide` for the optional `lucide-react` peer), add the `imageAltRule` and `mediaNameRule` accessibility rules, and pass an optional `reportDiagnostic` to registry adapters.
- Render the A2UI `DateTimeInput` as a native `date`, `time`, or `datetime-local` Radiant `Input` bound to the data model, with failed `checks` shown as its `Field` error; zoned values show in local time and save in UTC.
- Run the A2UI basic-catalog functions (`required`, `email`, `regex`, `length`, `numeric`, `and`, `or`, `not`, and formatting) in `checks` and bindings, formatting in the `LocaleProvider` locale, and list them in `catalog.json`; `openUrl` is omitted so navigation stays with the host.

## 0.0.92

- Add `@cognitap/radiant/catalog` defining Radiant's canonical, protocol-independent model-facing catalog with schema validation, forbidden-prop guardrails, and `extendCatalog`.
- Add `@cognitap/radiant/a2ui` with `A2uiSurface`, the A2UI 1.0 component registry, and generated `catalog.json` for rendering A2UI surfaces with Radiant components.
- Coerce invalid, missing, forbidden, and mixed controlled/uncontrolled props at the A2UI boundary, isolate failing nodes inside per-node text-fallback error boundaries, and report structured diagnostics via `onDiagnostic` and `summarizeCatalogDiagnostics`.
- Add the protocol-independent `CatalogActionEvent` contract (`{ action, surfaceId, nodeId, state }`) in `@cognitap/radiant/catalog`, bind `CheckBox`, `ChoicePicker`, and `Slider` to client-local surface state in `@cognitap/radiant/a2ui`, and deliver immutable state snapshots on named outbound actions.
- Add the themeable `tight | normal | airy` spacing scale (`--rad-spacing-tight`, `-normal`, `-airy`), `Card` `padding` and `Table` `density` steps with per-step component overrides, and the `Spacing` type.
- Stream A2UI surfaces progressively: components arrive in any order as `aria-hidden` Skeleton placeholders under an `aria-busy` surface, updates before `createSurface` are buffered, and unknown components and catalog or protocol errors reach `onDiagnostic` as `kind: 'error'` diagnostics with a `code` (counted in `summarizeCatalogDiagnostics().errors`).
- Merge incremental A2UI surface patches by stable node ID against detached wire history to preserve local state, focus, scroll position, and drags, animate newly added rendered instances once, and restore lost focus in active documents.
- Add `validateA2uiAccessibility` to `@cognitap/radiant/a2ui`, a pure check of A2UI surfaces against per-entry accessibility rules with optional safe fixes; `A2uiSurface` warns in development, and every registry entry must declare `accessibility` rules.

## 0.0.91

- `ToastViewport` anchors to logical inline-end so notifications appear on the left in RTL.
- `Collapsible`, `Accordion`, `Spoiler`, and `NavLinkGroup` mirror their disclosure chevron in RTL.
- `TimeInput` keeps numeric clock segments (`hour:minute[:second]`) left-to-right in RTL while keeping `dayPeriod` in the ambient flow.
- `Switch`, `Checkbox`, `Radio`, and `TagsInput` forward direct `dir` overrides to their root wrappers, and `ScrollArea` and `ToggleGroup` react to dynamic ancestor direction changes.

## 0.0.90

- InlineEdit supports single-line editing with explicit save, cancel, and validation.

- DateField offers localized segmented date entry and submits an ISO civil date.

- ListBox provides an always-visible single or multiple chooser for rich options and native forms.

- RangeSlider sets lower and upper numeric bounds on one track with two native form controls.

## 0.0.89

- Indicator keeps its marker next to the target in a stretching grid.

## 0.0.88

- Rating hides its decorative radio markers when using the standalone stylesheet.

- RingProgress shows native progress or meter readings with themed circular arcs, segments, and spring motion.

- NumberFormatter displays localized numbers, currencies, percentages, and units in inline text.

- Indicator pins a dot or capped count to a logical corner and supplies a status-aware name for the target.

## 0.0.87

- Dropzone includes its padding and borders in its width when using the standalone stylesheet.

## 0.0.86

- Dropzone clears its feedback on native form reset in WebKit.

- The compiled stylesheet hides Dropzone's duplicate file controls and Spoiler's summary when all content fits.

## 0.0.85

- Highlight marks text matches while preserving the original text, with optional case sensitivity and diacritic folding.

- Spoiler previews long content at a fixed height and uses the themed disclosure motion to expand it.

- CopyButton copies text with a temporary confirmation and visible retry guidance when the clipboard is unavailable.

- Tour anchors non-modal onboarding steps to page controls and moves focus as participants navigate.

- Dropzone adds drag-and-drop file selection, native browsing, and file type, size, and count checks.

## 0.0.84

- ColorInput combines editable color text, a swatch preview, and ColorPicker with native validation and submission.

- ColorPicker edits OKLCH, hex, and RGB colors with keyboard controls, swatches, and optional browser sampling.

- Rating provides a native radio-group rating input and a read-only display with accessible score text.

- DataTable adds sortable columns, row selection, sticky headers, and windowed rows to semantic tables.

- Timeline presents dated events with native timestamps, themed indicators, and an active event.

- Stepper shows current, completed, upcoming, and error states in horizontal or vertical flows with linear or free navigation.

- Cascader picks a path through linked listboxes with per-level loading and direction-aware keyboard navigation.

- TreeSelect reuses Tree in Select’s popup and shows selected paths or tags with native form submission.

- Tree supports keyboard navigation, single and multiple selection, mixed checkboxes, async children, and fixed-height virtualization.

- Horizontal sliders in RTL follow the visual direction of the arrow keys across browsers.

- LocaleProvider’s bilingual report story shows keyboard navigation in French tabs nested in a Hebrew report.

## 0.0.83

- TimeInput accepts a `style` prop for per-instance styling, including the inline AM/PM text and underline colors.

- DateRangePicker accepts `defaultFocusedDate` for an empty range and can complete a range in the calendar after an end date is typed first.
- DateRangePicker connects both fields to shared descriptions and errors from a surrounding Field group.

- DatePicker accepts `defaultFocusedDate` to open an empty field on the desired calendar date while keeping today and the selected value independent.

## 0.0.82

- Calendar accepts `defaultFocusedDate` to open on a date independently of the selection and today marker.

- TimeInput supports localized segmented wall-clock entry, a single inline AM/PM button, optional seconds, arrow stepping and ISO time submission with native forms.

- DateRangePicker combines localized start and end fields, a range Calendar and optional presets, and submits both ISO dates in native forms.

- DatePicker supports localized segmented date entry and Calendar selection, and submits an ISO date with native forms.

- Calendar supports keyboard date and range selection with localized weeks, Gregorian and Buddhist calendars, and unavailable dates.

- LocaleProvider supplies app and subtree locales for number editing and search. Use getLocaleAttributes in the root layout to set native language and direction before hydration.

## 0.0.81

- **Breaking:** AppShell drops `useSidebar`, the `sidebarId` prop and `useAppShell()`'s `collapsedControlled`, `openControlled` and `sidebarId`, which no layout needed. SidebarTrigger still points `aria-controls` at the navigation. Before: `useSidebar()?.collapsedControlled`, `<AppShell sidebarId="nav">`. After: `useAppShell()`, and read control from the `collapsed` or `open` you pass; omit `sidebarId`.
- **Breaking:** CarouselAutoPlay takes `playLabel` and `pauseLabel` instead of `children`, so its text names the next action in both states. Before: `<CarouselAutoPlay>Pause</CarouselAutoPlay>`. After: `<CarouselAutoPlay playLabel="Play" pauseLabel="Pause" />`. It no longer accepts `aria-label` or `aria-labelledby`, so `playLabel` and `pauseLabel` are the only way to name the control. The defaults stay `Play slides` and `Pause slides`; an empty label throws. `CarouselAutoPlayProps` is exported.
- **Breaking:** `useCarousel()` no longer returns `playing` or `setPlaying`; CarouselAutoPlay owns playback and the root sets `data-playing` while slides rotate. Before: `useCarousel()?.setPlaying(false)`. After: render `<CarouselAutoPlay />`.
- CarouselIndicators takes `controlSize`, so its buttons match the Previous and Next buttons beside them.
- **Breaking:** Charts no longer take `plotLabel`. The scrolling plot is named by the chart's `label`, so charts on one page no longer share the name "Chart plot". Before: `<LineChart label="Sessions" plotLabel="Sessions plot" … />`. After: `<LineChart label="Sessions" … />`.
- **Breaking:** the chart data table's caption, and so the table's accessible name, is the chart's `label`, without an English "data" suffix or a "Chart data" fallback. Before: `getByRole('table', { name: 'Sessions data' })`. After: `getByRole('table', { name: 'Sessions' })`. `ChartDataTable` accepts any `ReactNode` as `label`.
- Chart parts set `data-slot` (`chart-caption`, `chart-description`, `chart-plot`, `chart-legend`, `chart-disclosure`, `chart-empty`, `chart-tooltip`).
- MultiSelect draws one field well around its chips, input and buttons that reads `control.field`, and its list anchors to that well. Compose it with the new `MultiSelectControl` (or `ComboboxControl`); the default composition uses it.

## 0.0.80

- Form's render callback receives `focusInvalid` with `errors` and `pending`, as `useForm` does, so a review button needs no child component.
- **Breaking:** `useResizable()` no longer returns `controlled` or `orientation`, which no layout control needed. Before: `useResizable()?.orientation`. After: read the `orientation` you pass to `Resizable`.
- ResizableHandle sets `data-disabled` when the group is disabled or the handle has no room to move, beside `aria-disabled`.
- **Breaking:** NavigationMenu no longer takes `items`, and `NavigationMenuItemConfig` is removed. Triggers and contents register their own `value`, like Tabs, and a section is disabled on its trigger. Before: `<NavigationMenu items={[{ value: 'learn' }, { value: 'docs', disabled: true }]}>` … `<NavigationMenuTrigger value="docs">`. After: `<NavigationMenu>` … `<NavigationMenuTrigger value="docs" disabled>`. A `value` or request that names no mounted, enabled trigger leaves the menu closed instead of throwing, duplicate trigger or content values throw once mounted, and trigger and panel IDs end in the value instead of its index.

## 0.0.79

- A segmented ToggleGroup indicator follows an ancestor `dir` change.
- Combobox, Autocomplete and MultiSelect lists hide when an ancestor dialog or popover closes, and show again when that ancestor is visible if the list stays open.
- A timed Toast pauses while a touch is held. A touch hover does not pause it.
- TypeScript accepts `import '@cognitap/radiant/styles.css'` and `import '@cognitap/radiant/reset.css'` without a local CSS module declaration.
- Prose list padding and `pre` scrolling skip children marked `data-rad-not-prose` or `data-slot`, as the other prose rules already do. Inline code styling also skips code that is marked or sits inside a marked element.
- **Breaking:** class merging no longer reads an unhinted token utility as a size, width, style or font family, which Tailwind never did. Replace `className="text-(--rad-tabs-font-size)"` with `className="text-(length:--rad-tabs-font-size)"`. This removes about 75 KB of minified JavaScript from every bundle, and `styles.css` drops the token utility classes no component uses, such as `.gap-(--rad-tabs-gap)`.
- Declare `react-dom` `^19.3.0` as a peer dependency next to `react`. Popover, Select, Combobox, Tooltip and AppShell import it.
- `styles.css` no longer defines utility classes that no component uses, such as `.container`, `.collapse`, `.table`, `.hidden` and `.border`, so host elements with those class names keep their own styles. It also no longer sets or reads Tailwind's `:root` variables, such as `--spacing`, so a page's own `--spacing` leaves component sizes alone.

## 0.0.78

- Show required and range errors from NumberField, TagsInput and MultiSelect on their own FormField instead of FormError.
- **Breaking:** Fieldset styles its legend through `parts.label`, like Field, RadioGroup and CheckboxGroup. Before: `<Fieldset legend="Shipping" parts={{ legend: … }} />`. After: `<Fieldset legend="Shipping" parts={{ label: … }} />`.
- RadioGroup passes its `form` prop to every radio, so a group placed outside its form submits its value.
- Checkboxes in an invalid CheckboxGroup show the invalid border, as radios in an invalid RadioGroup do.
- Radios outside an invalid RadioGroup keep their normal border, even inside a Form with errors.
- Keep a caller's `data-slot` tokens after the family's own on Link, Input, Textarea, Checkbox, Switch, Radio, Slider, FileInput, the Select, Combobox, Autocomplete, MultiSelect and Command parts, TooltipContent and the Dialog, AlertDialog and Drawer content, title and description, instead of replacing them.
- Draw every keyboard focus ring from the family focus overrides and the `focus` tokens. Carousel, Toast, ScrollArea, CodeBlock, ContextMenu, Table, Select, Combobox, NativeSelect, NavLink, Resizable, AppShell and chart points ignored some of them, such as `focus.style`.
- Add `focusWidth`, `focusOffset` and `focusStyle` to the `select` and `combobox` overrides, and `focusStyle` to `nativeSelect`, `inputGroup`, `navLink` and `resizable`.
- Highlight the focused Menu, ContextMenu and Menubar item with the accent fill that Select and Combobox options use, instead of a faint tint.
- **Breaking:** menu rows (MenuItem, MenuCheckboxItem, MenuRadioItem, MenuSubTrigger and their ContextMenu and Menubar versions) no longer accept `variant`, `controlSize`, `iconOnly` or `fullWidth`, which never changed how they looked, and no longer render `data-variant` or `data-control-size`. Before: `<MenuItem variant="solid" controlSize="small">Delete</MenuItem>`. After: `<MenuItem>Delete</MenuItem>`.
- **Breaking:** menu row `tone` now colors the row and takes `neutral` (the default), `warning` or `danger`, so `data-tone` is `neutral` unless set. Before: `<MenuItem tone="danger">` rendered `data-tone="danger"` and looked like any other row; `tone="accent"` was accepted. After: `<MenuItem tone="danger">` has danger text and a solid danger highlight; use `neutral` instead of `accent`. Theme the rest colors with `menu.itemWarningColor` and `menu.itemDangerColor`.
- Menu rows set `data-disabled` when disabled, and checked MenuCheckboxItem and MenuRadioItem rows set `data-selected`, beside their ARIA attributes. Disabled MenubarTriggers set `data-disabled` too.
- **Breaking:** Dialog, AlertDialog, Drawer and Command content carry a `<family>-content` slot, like every other overlay. Before: `data-slot="dialog"`, `"dialog alert-dialog"`, `"dialog drawer"`, `"dialog command"`. After: `"dialog-content"`, `"dialog-content alert-dialog-content"`, `"dialog-content drawer-content"`, `"dialog-content command-content"`; select `[data-slot~="drawer-content"]` instead of `[data-slot~="drawer"]`.
- **Breaking:** Breadcrumb, Pagination, ToastViewport and CommandInput require `aria-label` or `aria-labelledby` and throw without one, instead of defaulting to an English name. Before: `<Pagination>`. After: `<Pagination aria-label="Pages">`.
- CarouselViewport takes the Carousel's name instead of "Slides", and a Toast without a ToastTitle needs `aria-label` or `aria-labelledby` instead of being called "Notification".
- Add `removeLabel` to TagsInput, ComboboxTags and MultiSelectTags, a function from a tag's text to its remove button's name. It defaults to `Remove ${text}`.
- NavigationMenuViewport takes `aria-label` and `aria-labelledby`. Closed, it takes the NavigationMenu's name instead of "Navigation sections".
- Popover, Menu, MenuSub, Menubar, HoverCard, Dialog, AlertDialog, Drawer, Command, Combobox, Autocomplete, MultiSelect and AppShell's SidebarTrigger triggers set `data-state="open|closed"` beside `aria-expanded`, like Select and NavigationMenu triggers.
- NavLink, NavigationMenuLink, PaginationLink, PaginationButton, BreadcrumbLink, BreadcrumbPage and the current Carousel indicator set `data-selected` on the current item, beside `aria-current`, so `[data-selected]` selects every current or selected item.
- Boolean data attributes are empty when set: AppShell and Sidebar `data-collapsed`, AppShell `data-mobile`, SidebarContent `data-expanded-only`, NavigationMenu `data-disabled`, CodeBlock `data-line-numbers` and Toast `data-queued` and `data-paused`. Before: `[data-collapsed="true"]`. After: `[data-collapsed]`. A running Toast had `data-paused="false"`; now it has no `data-paused`.

## 0.0.77

- Draw the native scrollbars of Dialog, Drawer, Popover, Tooltip, Toast, NavigationMenu, Select, Combobox, TableContainer, Textarea, Tabs lists and the Carousel viewport like AppShell's: ScrollArea's thumb color on a clear track.

## 0.0.76

- Draw the Sidebar and AppShellMain scrollbars as a ScrollArea-colored thumb on a clear track, instead of the browser's default gutter.

## 0.0.75

- Fix thick borders on the unbordered sides of the AppShell header, Sidebar, CodeBlock header and table rows when the optional reset is not imported.

## 0.0.74

- Add FileInput, a native file input presented with a Button choose action and the chosen file names, which works in Field and native forms.
- Add `description` to Radio, shown under the label and linked to the input with `aria-describedby`, with a `parts.description` style.
- Add `onValueChange(value: number)` to Slider, beside the native `onChange`.
- Add `thumbWidth`, `thumbHeight` and `thumbBorderStyle` slider tokens. `thumbSize` still sizes both axes when they are unset, and the border style falls back to `control.borderStyle`.
- Add `steppers={false}` to NumberField to hide the increment and decrement buttons. Arrow and Page keys still step the value.
- Set Collapsible and Accordion trigger and content padding separately with `--rad-collapsible-trigger-padding` and `--rad-collapsible-content-padding`. Both fall back to `--rad-collapsible-padding`, so existing themes look the same.
- Keep a closed Popover, Tooltip or Dialog hidden even when application CSS sets its `display`.
- Pressed Buttons and ToggleGroup items mix 20% of their text color into their fill, so the pressed state stays visible when `control.selected` matches a variant's rest look, as Radiant's outline buttons did. Set `components.button.selectedLayer` to change the amount.

## 0.0.73

- Reserve ScrollArea's scrollbar space only on an axis that overflows, so short CodeBlocks and lists lose their empty 24px gutter.
- Keep visually hidden and other absolutely positioned content inside AppShellMain and Sidebar, so it scrolls with them instead of making the page taller.

## 0.0.72

- Draw the selected tab and the active NavLink with `control.selected`, and the Tabs list with `control.track`. Tab triggers take the action voice and corners concentric with the list, and Tabs content takes the surface radius and corner shape.
- Take the NavLink active weight from `typography.headingWeight` and the current breadcrumb's font from the label role.
- Give Badge, Tag, Kbd and Avatar the control radius, corner shape, border width and border style. Badge, Tag and Avatar take the action voice and Kbd its text transform. Avatar stays round unless the control radius is `0px`.
- Wrap TagsInput's tags and text input in one field well that reads `control.field`.
- Stop chart points inheriting Button's pressed shape and shadow, and take the chart caption weight from the title role.
- Keep inline actions free of the theme's button highlight and sheen.
- Give Neon and Ticket avatars the control radius.
- Draw Popover, HoverCard, Menu, ContextMenu, Menubar, Select, Combobox, Command, Tooltip, Dialog, AlertDialog, Drawer and the NavigationMenu viewport with the overlay role: `surface.overlayBackground`, `surface.overlayShadow` and `surface.backdropFilter`. Tooltips keep their own background.
- Highlight rows in menus, listboxes and Command with `control.item`, and give them corners concentric with their panel.
- Mark the chosen Select and Combobox option and the open Menubar menu with `control.selected` when a theme sets it.
- Style menu items as rows. They no longer inherit Button's uppercase, pressed shape, shadow or backdrop.
- Round Drawer's edges that face the page with the surface radius.
- Give Tooltip the surface corner shape and a radius capped at `0.5rem`, and the Menubar the control corner shape and the track border width.
- Fix the NavigationMenu viewport border width, which read a missing token, and use the overlay shadow.
- Set menu, Select and Command group labels in the `ui-label` role.
- Glass frosts every floating panel through `surface.backdropFilter`, without per-component overrides.
- Draw surfaces with the whole `surface` role. Alert, Toast, TableContainer, EmptyState, CodeBlock and the Carousel viewport take the surface corner shape. Table rows and borders, CodeBlock, EmptyState's solid variants and Separator take the surface border style. Card, Alert, Toast and Collapsible take the surface backdrop filter.
- Give Collapsible, Accordion items and TableContainer the surface shadow, overridable with `components.collapsible.shadow` and `components.table.shadow`.
- Tint Collapsible and Accordion triggers on hover.
- Set Table column headers in the action voice at the small control font size.
- Round InlineCode at half the control radius, capped at 0.375em, with the control corner shape.
- Draw the current Carousel indicator with `control.selected`.
- Set the Sidebar label in the UI title typography role.
- `control.indicator.thumbShadow` now defaults to `none`, and `control.track.background` and `control.track.borderWidth` default to unset, so each family keeps its own look until a theme sets them. Before, they defaulted to a small shadow, `color.neutral` and `0px`.
- Give Checkbox, Radio and Switch the `control.indicator` shadows, and the Switch and Slider thumbs `thumbShadow`. Checkbox and Radio boxes scale with `motion.pressScale` while pressed.
- Draw Progress, Meter, Skeleton, the Slider rail, ScrollArea's rail and Resizable's hover with `control.track`: background, border width and shadow.
- Cap Switch, Slider, Progress, Meter and ScrollArea corners at half their thickness, and give them the control corner shape. A `0px` radius gives bars. Progress and Meter no longer force a pill.
- Make the Switch thumb corner concentric with its track.
- Take the Progress and Meter border width and style from the control tokens instead of the surface ones. Skeleton takes the surface corner shape.

## 0.0.71

- Draw Input, Textarea, NativeSelect, InputGroup, OTPField, Select and Combobox wells with `control.field`: background, border color, shadow and backdrop filter. InputGroup gains the control corner shape and border style.
- Style the Select trigger as a field. It no longer inherits Button's uppercase, sheen, hover lift or pressed shape, and it does not scale on press.
- Keep NumberField steppers, the PasswordInput toggle and Tag's remove button flat, in the field's voice, whatever the theme gives Button.
- Add role tokens so a theme styles every family that plays a role at once: `control.action`, `control.field`, `control.indicator`, `control.track`, `control.selected`, `control.item`, `surface.overlayBackground`, `surface.backdropFilter` and the `motion` press keys. Button, ButtonGroup, ToggleGroup and Pagination read them.
- Draw pressed toggles, the current page and the segmented ToggleGroup indicator with `control.selected`. Segments and the indicator now use corners concentric with their track.
- Keep ButtonGroup's inner corners square while a segment is pressed.
- Rewrite the example themes so each shows a distinct design language, and add Neon and Editorial. Breaking: `expressive` is removed from `@cognitap/radiant/examples`; start from `soft` or `jelly` instead.

## 0.0.70

- Add an optional charts entry with SVG line, bar, area and pie charts, palette-derived colors, native data tables and keyboard-reachable tooltips.

## 0.0.69

- Add Carousel with native scroll snap, direction-aware controls, drag navigation and opt-in autoplay that pauses for interaction and reduced motion.

## 0.0.68

- Add Form with native validation, Field error mapping, asynchronous submission and optional form-library integration.

## 0.0.67

- Add Sidebar and AppShell with native landmarks, collapsible navigation, a responsive Drawer and application-owned layout persistence.
- Keep Button motion cleanup safe after its owning iframe is removed.

## 0.0.66

- **Breaking:** CheckboxGroup builds on Field's group layout and takes `label` instead of `legend`. Before: `<CheckboxGroup legend="Channels" parts={{ legend: … }} />`. After: `<CheckboxGroup label="Channels" parts={{ label: … }} />`. Its root `data-slot` is `field checkbox-group`; match `[data-slot~="checkbox-group"]` instead of `fieldset`.
- **Breaking:** CheckboxGroup `value` and `defaultValue` are `string[]`, matching `onValueChange`. Before: `readonly string[]` was accepted. After: pass a mutable array.
- CheckboxGroup adds `required` and `requiredIndicator`. `required` blocks native form submission until at least one enabled option is checked.
- A group Field's label is spaced from its options by the group gap, so RadioGroup's label no longer sits flush against the first radio.
- PasswordInput's reveal button no longer sets `aria-pressed`; its Show and Hide label alone says what it does.
- ButtonGroup keeps a caller's `data-slot` tokens after `button-group` instead of dropping them.
- DrawerHandle accepts `aria-labelledby` as its accessible name, as well as `aria-label`.
- **Breaking:** CommandTrigger's props are DialogTrigger's, so toggle props are rejected the same way. Before: an object holding `pressed: true` could be typed as `CommandTriggerProps`. After: a type error. Runtime is unchanged; the trigger already ignored them.

## 0.0.65

- **Breaking:** MenuItem, MenuSubTrigger, and the ContextMenu and Menubar item and sub-trigger parts no longer accept `pressed`, `defaultPressed`, `onPressedChange` or `aria-pressed`, and ignore them at runtime. Before: `<MenuItem pressed>Bold</MenuItem>` rendered a `menuitem` with `aria-pressed="true"`. After: a type error; use `<MenuCheckboxItem checked onCheckedChange={...}>` for a toggled command.
- **Breaking:** PopoverClose no longer accepts toggle props, matching DialogClose. Before: `<PopoverClose pressed />` rendered `aria-pressed`. After: a type error, ignored at runtime.
- **Breaking:** ToggleGroup chooses its treatment with `variant`. Before: `<ToggleGroup appearance="segmented">`, `data-appearance`, `ToggleGroupAppearance`, `useToggleGroup().appearance`. After: `variant`, `data-variant`, `ToggleGroupVariant`, `useToggleGroup().variant`.
- **Breaking:** ToggleGroupItem marks selection with a boolean `data-selected`. Before: `data-state="on"` / `"off"`. After: `data-selected` on pressed items. `aria-pressed` is unchanged.
- **Breaking:** ToggleGroup and Toolbar use the shared `Orientation` type. Before: `ToggleGroupOrientation`, `ToolbarOrientation`. After: `Orientation`, with the same values.
- Add `ContextMenuRenderProps` and `ToggleGroupRenderProps`. MenuCheckboxItem uses the shared `CheckedOwner` type.

## 0.0.64

- Add NavigationMenu with native navigation links, delayed hover disclosure and a shared spring viewport.

## 0.0.63

- **Breaking:** Combobox chooses one or many with `type`, defaulting to `'single'`. Before: `<Combobox multiple />`, `useCombobox({ multiple: true })`. After: `<Combobox type="multiple" />`, `useCombobox({ type: 'multiple' })`.
- **Breaking:** Combobox, Autocomplete and MultiSelect name their load-failure text `errorText`, matching `loadingText`, `emptyText` and Command. Before: `<Combobox error="Could not load" />`. After: `<Combobox errorText="Could not load" />`.
- **Breaking:** ComboboxTrigger, ComboboxClear and the Autocomplete and MultiSelect triggers and clears no longer accept toggle props, and ignore them at runtime. Before: `<ComboboxTrigger pressed />` rendered `aria-pressed`. After: a type error, and no `aria-pressed`.
- **Breaking:** TagsInput styles its validation message through `parts.error`, with `data-slot="tags-input-error"`. Before: `parts.message`, `[data-slot="tags-input-message"]`.
- Combobox, Autocomplete and MultiSelect accept `aria-invalid` on the root and forward it to the input.
- Add `ComboboxRenderProps` and `AutocompleteRenderProps` for the `render` prop on Trigger and Clear.

## 0.0.62

- Add Resizable with draggable and keyboard separators, bounded collapsible panels, direction support and application-owned layout persistence.

## 0.0.61

- **Breaking:** Pagination page links and buttons default to `controlSize="medium"`, matching Button and Link. Before: `<PaginationLink href="?page=2">` rendered small. After: it renders medium. Pass `controlSize="small"` to keep the old size.
- Breadcrumb, Pagination and TableContainer check their names with the shared rule. A blank `aria-label` beside a nonempty `aria-labelledby` no longer throws, TableContainer accepts both, and the error reads "<Name> requires aria-label or aria-labelledby."

## 0.0.60

- Add NumberField with locale-aware decimal, percent and currency editing, keyboard stepping, blur clamping and raw native form values.

## 0.0.59

- Add CodeBlock and InlineCode with consumer-supplied highlighting, line numbers, keyboard scrolling and copy feedback.

## 0.0.58

- Progress fallback text matches Meter: `aria-valuetext` when given, otherwise "value of max". Before: "value / max", ignoring `aria-valuetext`.

## 0.0.57

- **Breaking:** DialogTrigger and DialogClose no longer accept `pressed`, `defaultPressed`, `onPressedChange` or `aria-pressed`, and ignore them at runtime. The AlertDialog, Drawer and Command trigger and close parts change with them. Before: `<DialogTrigger defaultPressed>` rendered `aria-pressed` beside `aria-expanded`. After: a type error, and no `aria-pressed`.
- **Breaking:** PopoverTrigger and MenuTrigger no longer accept toggle props. Before: `<PopoverTrigger defaultPressed />` type-checked and rendered `aria-pressed` beside `aria-expanded`. After: `pressed`, `defaultPressed`, `onPressedChange` and `aria-pressed` are rejected by the types and ignored at runtime.
- **Breaking:** ToastAction and ToastClose no longer accept toggle props, because neither is a toggle. Before: `<ToastAction pressed altText="…">` rendered `aria-pressed`. After: a type error, ignored at runtime.

## 0.0.56

- Fix EmptyState's no-results boundary to honor its border-width token.

## 0.0.55

- Add EmptyState for first use, empty searches and recovery, with consumer-chosen headings and actions.

## 0.0.54

- Add the `Orientation` type, used by Slider and Tabs.
- Select accepts `aria-invalid` on the root and forwards it to the trigger. `SelectTrigger`'s own `aria-invalid` still works and wins.
- Select accepts `readOnly`. The trigger stays focusable and sets `aria-readonly`, but opens nothing and the value doesn't change. The value still submits, and a read-only Select is not checked for `required`.
- Add the `SelectRenderProps` and `TabsRenderProps` types for `SelectTrigger` and `TabsTrigger` `render`.
- **Breaking:** SelectItem marks selection with a boolean `data-selected`. Before: `data-state="checked"` / `data-state="unchecked"`. After: `data-selected` present or absent. `aria-selected` is unchanged.
- **Breaking:** SelectTrigger no longer accepts toggle props. Before: `<SelectTrigger defaultPressed />` type-checked and made the trigger a toggle. After: `pressed`, `defaultPressed`, `onPressedChange` and `aria-pressed` are rejected by the types and ignored at runtime.
- **Breaking:** TabsTrigger marks the selected tab with a boolean `data-selected`. Before: `data-state="active"` / `data-state="inactive"`. After: `data-selected` on the selected tab only. `aria-selected` is unchanged.
- **Breaking:** TabsContent no longer sets `data-state`. Before: `[data-state=active]` matched the visible panel. After: target `[role=tabpanel]:not([hidden])`.

## 0.0.53

- Add Command.

## 0.0.52

- Field passes `aria-invalid` and `aria-describedby` from its root to the control it labels.
- RadioGroup `name` is optional. Without it, a generated name keeps grouping, arrow keys and form submission working.
- **Breaking:** Checkbox no longer accepts `readOnly`, which a native checkbox ignores. Before: `<Checkbox readOnly />` still toggled and submitted. After: a type error; use `disabled` or show the value as text.
- **Breaking:** Radio no longer accepts `readOnly`, for the same reason. Before: `<Radio readOnly />` still checked on click. After: a type error.

## 0.0.51

- Add Autocomplete.

## 0.0.50

- Add NavLink.

## 0.0.49

- Add PasswordInput.

## 0.0.48

- Add Meter.

## 0.0.47

- Add NativeSelect.

## 0.0.46

- Fix InputGroup addon focus.

## 0.0.45

- Add InputGroup.

## 0.0.44

- Add Kbd.

## 0.0.43

- Add ButtonGroup.

## 0.0.42

- Fix OTPField selection.

## 0.0.41

- Add OTPField: numeric/alphanumeric slots over one native input.

## 0.0.40

- Add Combobox multiple mode, MultiSelect, TagsInput and removable Tag.

## 0.0.39

- Fix nested Drawer alignment.

## 0.0.38

- Add Drawer.

## 0.0.37

- Add Menubar.

## 0.0.36

- Add ContextMenu.
- Add Menu groups, labels and separators.
- Add checkable Menu items.
- Add Menu submenus.
- Add MenuItem.closeOnSelect.

## 0.0.35

- Add HoverCard.
- Track inline anchor text changes in popup placement.
- Keep popup portals outside phrasing-only hosts.

## 0.0.34

- Add Toolbar.

## 0.0.33

- **Breaking:** ButtonProps union. Before: `interface` extension. After: type intersection and distributive omission.
- Add ToggleGroup.
- Add Button pressed/defaultPressed/onPressedChange.

## 0.0.32

- Add ScrollArea.

## 0.0.31

- Add AspectRatio.

## 0.0.30

- Add CheckboxGroup.

## 0.0.29

- Add Fieldset.

## 0.0.28

- Add Table.
- Preserve external Link defaults in Pagination direction links.

## 0.0.27

- Add Pagination.

## 0.0.26

- Add Breadcrumb.

## 0.0.25

- Add Avatar.

## 0.0.24

- Add Badge.

## 0.0.23

- Add Separator.

## 0.0.22

- Add Skeleton.

## 0.0.21

- Add Spinner.

## 0.0.20

- Add Progress.

## 0.0.19

- Add Toast.

## 0.0.18

- Add Alert.

## 0.0.17

- Add Menu.

## 0.0.16

- Add Tooltip.

## 0.0.15

- Add Popover.

## 0.0.14

- Add AlertDialog.

## 0.0.13

- Add Combobox.

## 0.0.12

- Add Tabs.

## 0.0.11

- Add Slider.

## 0.0.10

- Add draggable Switch: Field, forms, sizing, themes.

## 0.0.9

- Add Textarea: Field, forms, themes, resizing.

## 0.0.8

- Add Select: item focus, Field/forms, themes, springs, stable trigger-width alignment.

## 0.0.7

- **Breaking:** example themes moved from core. Before: `import { jelly, themes } from '@cognitap/radiant'`. After: `import { jelly, themes } from '@cognitap/radiant/examples'`. `defaultTheme` stays in core; `themeDefinitions` exposes example definitions.

- Reconcile pre-hydration disclosures: Collapsible adopts local changes once; controlled Collapsible/Accordion restore ownership without requests.

- Align Card/compound-part minimum widths.

- Let Accordion shrink in narrow grid/flex layouts.

- Update disclosure resize/inert cleanup; retain native pre-hydration fallback and motion-off height/markers.

- Bound Dialog exits to two seconds/500 descendants; skip nested dialogs and customized built-ins.

- Wrap Radio/Checkbox labels; retain indicator size.

- Release MotionLink springs on lost capture/removed destinations; preserve native navigation.

- Bind Button presses to active input; cancel unavailable motion and theme-off lift/shift.

## 0.0.6

- Add opt-in `/motion` and `/motion/react` springs with serializable theme profiles; root imports stay engine-free.
- Add `MotionProvider` for Button/Dialog actions, disclosure height and Dialog presentation; dismissal/focus stay immediate.
- Add `MotionLink` spring feedback for action-shaped links.
- Add one-axis drag with release, snapping, cancellation and keyboard alternatives.
- Add `useSpringFollow` for changing targets and `useSpringLayout` for grid and flex resize and reorder.
- Motion follows live reduced-motion settings, `motion="off"` and the theme's motion profile. See [motion](docs/motion.md).

## 0.0.5

- Add typography recipes (`typography.typesetting`): Body/Headings/UI/Code fonts, 16 styles and separate prose/UI rhythms.
- Add the React-free `@cognitap/radiant/typography` entry with `generateTypography`.
- Add `data-rad-prose`, `data-rad-text` and `data-rad-type-container` HTML hooks.
- Add font axis ranges (`ThemeFontAxis`) to theme document font metadata.
- **Breaking:** component text now uses the UI typography roles. UI line heights are explicit, and checkbox, radio and disclosure labels use the label weight. Check wrapping in your layouts.

  Earlier leaves still apply. Migrate to roles:

  | Before                             | After                         |
  | ---------------------------------- | ----------------------------- |
  | `family`, `bodySize`, `bodyWeight` | `roles['ui-body']`            |
  | `smallSize`                        | `roles['ui-supporting'].size` |
  | `headingSize`, `headingWeight`     | `roles['ui-title']`           |
  | `labelWeight`                      | `roles['ui-label'].weight`    |

  Apply `family` and `letterSpacing` to all four roles.

## 0.0.4

- Add versioned, JSON-portable `ThemeDocument` with section merge, replace and reset.
- Add `generateColorWall` in `@cognitap/radiant/color`: 18 palettes from one brand color, with Classic, Balanced and Expressive presets.
- Add `recommendColorPalette`: a working palette, light and dark color roles, and contrast checks.
- Add `updateThemeAppearance` for palettes, spacing, density, radius, border, elevation and backdrops.

## 0.0.3

- Add Link, Field, Input, Checkbox, RadioGroup, Radio, Dialog, Collapsible, Accordion and Card using native elements.
- Add `defineTheme` and `ThemeScope`: typed shared tokens, per-component overrides, and light, dark and system modes.
- Add eight presets as named exports and readonly `themes`.
- Add Button `variant`, `tone`, `controlSize`, `pending`, `iconOnly`, `fullWidth` and `render`.
- Add `ThemeStyle` for typed `--rad-*` variables in `style`.
- `data-slot` holds a set of identities. Select with `~=`, as in `[data-slot~="button"]`.
- Controlled/default pairs and ownership changes during a mount throw.
- **Breaking:** CSS variables gain the `--rad-` prefix and semantic names.

  ```css
  /* Before */
  --color-primary: #166534;
  /* After */
  --rad-color-accent: #166534;
  ```

  | Before                                                  | After                                                                                      |
  | ------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
  | `--color-background`                                    | `--rad-color-surface`; the page canvas is `--rad-surface-canvas`                           |
  | `--color-foreground`, `--color-border`, `--color-focus` | `--rad-color-foreground`, `--rad-color-border`, `--rad-color-focus`                        |
  | `--color-primary`, `--color-primary-foreground`         | `--rad-color-accent`, `--rad-color-accent-foreground`                                      |
  | `--color-primary-hover`, `--color-primary-active`       | Removed; hover and press colors derive from the accent                                     |
  | `--color-disabled`, `--color-disabled-foreground`       | Removed; disabled controls use `--rad-color-disabled-*` and `--rad-state-disabled-opacity` |
  | `--radius-control`                                      | `--rad-control-radius`                                                                     |

- **Breaking:** the Tailwind route no longer registers unprefixed aliases. Replace `bg-primary` with `bg-(--rad-color-accent)` and `rounded-control` with `rounded-(--rad-control-radius)`.

## 0.0.2

- Tooling/documentation cleanup; no API change.

## 0.0.1

- First public release.
