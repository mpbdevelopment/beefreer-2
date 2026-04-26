# BeeFreer by First Serve Tennis

An in-house, drag-and-drop email template builder. A self-contained alternative
to BeeFree that runs entirely in the browser as static files (no build step,
no server, no dependencies).

## Quick start

Open `index.html` in a modern browser, or serve the folder over HTTP:

```sh
python3 -m http.server 8000
# then visit http://localhost:8000
```

Drag content blocks from the left into the canvas. Click any block, row or
column to format it in the right panel. Select text inside a block to format
individual lines (alignment, font, size, color, link, lists, etc.). Export
email-safe HTML from the toolbar.

## Features

- **Drag-and-drop builder.** Move any block between any row, column, or new
  row. Drop a row tile to create a new row in any layout (1, 2, 3, 4 columns,
  1:2, 2:1, 1:3, 3:1, 1:2:1).
- **Block types.** Text, heading, image, button, divider, spacer, social icons,
  menu, video (thumbnail with link), feature icons, and raw HTML.
- **Inline rich-text editing.** Click any text block, then highlight to format.
  Bold, italic, underline, strikethrough, font family, font size, color,
  per-line alignment, bullet/numbered lists, links, and clear formatting. Block
  level alignment and styling lives in the right panel; inline rules win.
- **Per-line and per-block formatting.** Center-justify a single line or the
  whole block — both work, and inline beats block-level.
- **Robust drag engine.** Pointer-event based, works for touch and mouse, with
  drop indicators that respect column gaps and arbitrary nesting.
- **Mobile preview.** Toggle the canvas to a 375px-wide preview. The exported
  HTML stacks columns on mobile via a media query.
- **Undo/redo.** Up to 100 steps with smart coalescing so a typing burst is one
  undo step.
- **Save/load templates.** Autosaves to localStorage on every change. Save
  named templates and import/export JSON for portability.
- **Email-safe HTML export.** Table-based layout with VML for Outlook,
  inline styles, hidden preview text, and mobile media queries.

## Keyboard shortcuts

- `Ctrl/Cmd+Z` — Undo
- `Ctrl/Cmd+Y` or `Ctrl/Cmd+Shift+Z` — Redo
- `Ctrl/Cmd+S` — Save template
- `Ctrl/Cmd+D` — Duplicate selected block or row
- `Delete` / `Backspace` — Remove selected block or row (when not editing text)
- `Esc` — Cancel a drag in progress

## Project layout

```
index.html          App shell
css/styles.css      Editor chrome
css/canvas.css      Email canvas styling
js/utils.js         Helpers (DOM, modals, toasts, sanitization)
js/state.js         Document state, mutations, history (undo/redo)
js/blocks.js        Block registry: defaults, canvas + email renderers
js/render.js        Renders the canvas from state
js/inline-editor.js Floating toolbar + contenteditable handling
js/properties.js    Right-panel block/row/column/settings editors
js/dragdrop.js      Pointer-based drag engine
js/exporter.js      Email-safe HTML exporter
js/storage.js       LocalStorage save/load + JSON import/export
js/templates.js     Default starter template
js/toolbar.js       Top toolbar + keyboard shortcuts
js/app.js           App entry, sidebar wiring, autosave hookup
```
