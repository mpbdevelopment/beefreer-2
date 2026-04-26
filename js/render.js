/* BeeFreer - canvas renderer */
(function () {
  'use strict';
  const U = window.BFUtils;
  const State = window.BFState;
  const Blocks = window.BFBlocks;

  const Render = {
    canvas: null,
    rendering: false,

    init(canvasEl) {
      this.canvas = canvasEl;
      State.on((doc, sel, info) => {
        if (info && info.doc) this.render();
        else applySelection();
      });
    },

    render() {
      const c = this.canvas;
      if (!c) return;
      const doc = State.doc;
      if (!doc) return;
      this.rendering = true;
      // canvas variables
      const wrap = document.getElementById('canvas-frame');
      wrap.style.setProperty('--canvas-width', (doc.settings.contentWidth || 600) + 'px');
      wrap.style.setProperty('--canvas-outer-bg', doc.settings.backgroundColor);
      wrap.style.setProperty('--canvas-content-bg', doc.settings.contentBackgroundColor);

      c.style.fontFamily = doc.settings.defaultFontFamily;
      c.style.color = doc.settings.defaultTextColor;
      c.style.fontSize = (doc.settings.defaultFontSize || 14) + 'px';
      c.style.lineHeight = doc.settings.defaultLineHeight || 1.5;

      c.dataset.empty = doc.rows.length === 0 ? 'true' : 'false';
      c.innerHTML = '';

      doc.rows.forEach((row, i) => {
        c.appendChild(makeRowEl(row));
      });

      applySelection();
      this.rendering = false;
    }
  };

  function makeRowEl(row) {
    const outer = U.el('div', {
      class: 'bf-row bf-row-outer selectable row',
      dataset: { rowId: row.id, kind: 'row' },
      style: {
        background: row.backgroundColor && row.backgroundColor !== 'transparent' ? row.backgroundColor : ''
      }
    });
    const innerStyle = {
      background: row.contentBackgroundColor && row.contentBackgroundColor !== 'transparent' ? row.contentBackgroundColor : '',
      padding: U.cssPadding(row.padding)
    };
    const inner = U.el('div', {
      class: 'bf-row-inner',
      style: innerStyle
    });
    const cols = U.el('div', {
      class: 'bf-row-cols',
      style: { gap: (row.columnGap || 0) + 'px' }
    });
    row.columns.forEach((col, i) => cols.appendChild(makeColEl(row, col, i)));
    inner.appendChild(cols);
    outer.appendChild(inner);

    // Selection toolbar
    outer.appendChild(makeElemToolbar('row', row.id));

    return outer;
  }

  function makeColEl(row, col, idx) {
    const wrap = U.el('div', {
      class: 'bf-col selectable col',
      dataset: { colId: col.id, rowId: row.id, kind: 'col' },
      style: {
        flex: `0 0 ${col.width}%`,
        maxWidth: col.width + '%',
        background: col.backgroundColor && col.backgroundColor !== 'transparent' ? col.backgroundColor : '',
        verticalAlign: col.verticalAlign || 'top',
        justifyContent: (col.verticalAlign === 'middle') ? 'center' : (col.verticalAlign === 'bottom') ? 'flex-end' : 'flex-start'
      }
    });
    const inner = U.el('div', {
      class: 'bf-col-inner',
      dataset: { colInner: '1', colId: col.id },
      style: { padding: U.cssPadding(col.padding) }
    });
    if (!col.blocks.length) {
      inner.appendChild(U.el('div', { class: 'bf-col-empty', dataset: { dropEmpty: '1', colId: col.id } }, ['Drop content here']));
    } else {
      col.blocks.forEach((b) => {
        inner.appendChild(Blocks.renderCanvas(b, { row, col }));
      });
    }
    wrap.appendChild(inner);
    wrap.appendChild(makeElemToolbar('col', col.id, { left: true }));
    return wrap;
  }

  function makeElemToolbar(kind, id, opts = {}) {
    const tb = U.el('div', { class: 'elem-toolbar' + (opts.left ? ' left' : '') });
    const label = kind === 'row' ? 'ROW' : kind === 'col' ? 'COLUMN' : 'BLOCK';
    tb.appendChild(U.el('span', { class: 'label' }, [label]));
    if (kind !== 'col') {
      tb.appendChild(U.el('button', {
        title: 'Move (drag)',
        class: 'tb-move', dataset: { handle: '1', kind, id },
        html: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M12 2 8 6h3v4H7V7L3 11l4 4v-3h4v4H8l4 4 4-4h-3v-4h4v3l4-4-4-4v3h-4V6h3z"/></svg>'
      }));
    }
    tb.appendChild(U.el('button', {
      title: 'Duplicate',
      onclick: (e) => {
        e.stopPropagation();
        if (kind === 'row') State.duplicateRow(id);
        else if (kind === 'block') State.duplicateBlock(id);
      },
      html: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M8 2h11v14H8zm-3 4h2v14h11v2H5z"/></svg>'
    }));
    tb.appendChild(U.el('button', {
      title: 'Delete',
      onclick: (e) => {
        e.stopPropagation();
        if (kind === 'row') State.removeRow(id);
        else if (kind === 'block') State.removeBlock(id);
      },
      html: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M9 3h6v2h5v2H4V5h5zm-3 6h12l-1 12H7z"/></svg>'
    }));
    return tb;
  }

  function applySelection() {
    const sel = State.selection;
    document.querySelectorAll('.canvas .selectable.selected').forEach(el => el.classList.remove('selected'));
    if (!sel) return;
    let el = null;
    if (sel.kind === 'row') el = document.querySelector(`.canvas [data-row-id="${sel.id}"][data-kind="row"]`);
    else if (sel.kind === 'col') el = document.querySelector(`.canvas [data-col-id="${sel.id}"][data-kind="col"]`);
    else if (sel.kind === 'block') el = document.querySelector(`.canvas [data-block-id="${sel.id}"]`);
    if (el) el.classList.add('selected');
  }

  // Need to also redo block toolbars (per-block) as they live inside .bf-block
  // We'll add via observer-less approach: when we render a block, we don't include the toolbar in renderCanvas.
  // Instead, we hook here: after rendering the canvas, we attach a small toolbar to each block.
  const oldRender = Render.render;
  Render.render = function () {
    oldRender.call(this);
    // Add per-block toolbar buttons
    document.querySelectorAll('.canvas .bf-block').forEach(el => {
      const id = el.dataset.blockId;
      el.appendChild(makeElemToolbar('block', id));
    });
  };

  window.BFRender = Render;
})();
