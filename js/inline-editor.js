/* BeeFreer - inline rich text editor and floating toolbar
   Supports: bold, italic, underline, strikethrough, font family, font size,
   text color, alignment (per-line), bullet/numbered lists, link, clear formatting.
   Block-level formatting is applied in the properties panel; inline rules win. */
(function () {
  'use strict';
  const U = window.BFUtils;
  const State = window.BFState;

  const FONTS = [
    'Arial, Helvetica, sans-serif',
    '"Helvetica Neue", Helvetica, Arial, sans-serif',
    'Georgia, serif',
    '"Times New Roman", Times, serif',
    '"Courier New", Courier, monospace',
    'Verdana, Geneva, sans-serif',
    'Tahoma, Geneva, sans-serif',
    '"Trebuchet MS", sans-serif',
    '"Lucida Console", Monaco, monospace',
    'Impact, Charcoal, sans-serif'
  ];
  const SIZES = [10, 11, 12, 13, 14, 16, 18, 20, 24, 28, 32, 36, 48, 60, 72];
  const SWATCHES = [
    '#000000', '#1f2937', '#374151', '#6b7280', '#9ca3af', '#d1d5db', '#f3f4f6', '#ffffff',
    '#dc2626', '#ea580c', '#ca8a04', '#16a34a', '#0891b2', '#1d4ed8', '#7c3aed', '#db2777'
  ];

  const InlineEditor = {
    toolbar: null,
    activeEditor: null,
    activeBlockId: null,
    suppressRestore: false,
    savedRange: null,

    init() {
      this.toolbar = document.getElementById('floating-toolbar');
      this.buildToolbar();
      // Global listeners
      document.addEventListener('mousedown', this.onGlobalMouseDown.bind(this), true);
      document.addEventListener('selectionchange', () => this.onSelectionChange());
      document.addEventListener('input', (e) => this.onInput(e));
      document.addEventListener('focusin', (e) => this.onFocusIn(e));
      document.addEventListener('focusout', (e) => this.onFocusOut(e));
      document.addEventListener('click', (e) => this.onCanvasClick(e));
      document.addEventListener('keydown', (e) => this.onKeyDown(e));
      document.addEventListener('paste', (e) => this.onPaste(e));
      // Hide on scroll/resize
      window.addEventListener('resize', () => this.positionToolbar());
      const wrap = document.getElementById('canvas-wrap');
      if (wrap) wrap.addEventListener('scroll', () => this.positionToolbar());
      // Disable native drag for images inside the canvas
      document.addEventListener('dragstart', (e) => {
        if (e.target.closest && e.target.closest('.canvas')) {
          e.preventDefault();
        }
      });
    },

    buildToolbar() {
      const t = this.toolbar;
      t.innerHTML = '';
      const mkBtn = (cmd, icon, title, value) => U.el('button', {
        class: 'ft-btn', title, dataset: { cmd, value: value || '' },
        onmousedown: (e) => { e.preventDefault(); },
        onclick: (e) => { e.preventDefault(); this.exec(cmd, value); }
      }, [icon ? U.el('span', { html: icon }) : title]);

      t.appendChild(mkBtn('bold', '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M7 4h7a4 4 0 0 1 2.7 7 4 4 0 0 1-2.7 7H7zm3 3v4h3.5a2 2 0 0 0 0-4zm0 7v4h4a2 2 0 0 0 0-4z"/></svg>', 'Bold'));
      t.appendChild(mkBtn('italic', '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M10 4h8v3h-2.5l-3 10H15v3H7v-3h2.5l3-10H10z"/></svg>', 'Italic'));
      t.appendChild(mkBtn('underline', '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M6 3h2v9a4 4 0 0 0 8 0V3h2v9a6 6 0 0 1-12 0zm-1 17h14v2H5z"/></svg>', 'Underline'));
      t.appendChild(mkBtn('strikeThrough', '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M3 11h18v2H3zm5-3a3 3 0 1 1 6 0h2a5 5 0 0 0-10 0zm0 8h8a3 3 0 1 1-6 0H6a5 5 0 0 0 10 0z"/></svg>', 'Strikethrough'));

      t.appendChild(U.el('span', { class: 'ft-sep' }));

      // Font family
      const fontSel = U.el('select', { class: 'ft-select', title: 'Font',
        onchange: (e) => this.exec('fontName', e.target.value),
        onmousedown: (e) => e.stopPropagation()
      });
      fontSel.appendChild(U.el('option', { value: '' }, ['Default font']));
      FONTS.forEach(f => fontSel.appendChild(U.el('option', { value: f }, [f.split(',')[0].replace(/"/g, '')])));
      t.appendChild(fontSel);

      // Font size
      const sizeSel = U.el('select', { class: 'ft-select', title: 'Size',
        onchange: (e) => this.exec('fontSize', e.target.value),
        onmousedown: (e) => e.stopPropagation()
      });
      sizeSel.appendChild(U.el('option', { value: '' }, ['Size']));
      SIZES.forEach(s => sizeSel.appendChild(U.el('option', { value: String(s) }, [s + 'px'])));
      t.appendChild(sizeSel);

      // Color picker
      const colorWrap = U.el('div', { class: 'ft-color' });
      const colorBtn = U.el('button', { class: 'ft-btn', title: 'Color',
        onmousedown: (e) => e.preventDefault(),
        onclick: (e) => { e.preventDefault(); pop.classList.toggle('visible'); }
      }, [U.el('span', { html: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M12 3 4 21h3.5l1.6-4h5.8l1.6 4H20zm-2 11 2-5 2 5z"/></svg>' }),
          U.el('span', { class: 'swatch', id: 'ft-color-swatch' })]);
      const pop = U.el('div', { class: 'ft-popover' });
      const grid = U.el('div', { class: 'swatch-grid' });
      SWATCHES.forEach(c => {
        grid.appendChild(U.el('button', { style: { background: c },
          onmousedown: (e) => e.preventDefault(),
          onclick: (e) => { e.preventDefault(); this.exec('foreColor', c); pop.classList.remove('visible'); }
        }));
      });
      pop.appendChild(grid);
      const customRow = U.el('div', { style: { marginTop: '6px' } }, [
        U.el('input', { type: 'color', value: '#000000',
          onmousedown: (e) => e.stopPropagation(),
          oninput: (e) => this.exec('foreColor', e.target.value)
        })
      ]);
      pop.appendChild(customRow);
      colorWrap.appendChild(colorBtn);
      colorWrap.appendChild(pop);
      t.appendChild(colorWrap);

      t.appendChild(U.el('span', { class: 'ft-sep' }));

      // Alignment (per-line)
      t.appendChild(mkBtn('justifyLeft', '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M3 4h18v2H3zm0 5h12v2H3zm0 5h18v2H3zm0 5h12v2H3z"/></svg>', 'Align left'));
      t.appendChild(mkBtn('justifyCenter', '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M3 4h18v2H3zm3 5h12v2H6zM3 14h18v2H3zm3 5h12v2H6z"/></svg>', 'Center'));
      t.appendChild(mkBtn('justifyRight', '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M3 4h18v2H3zm6 5h12v2H9zM3 14h18v2H3zm6 5h12v2H9z"/></svg>', 'Align right'));
      t.appendChild(mkBtn('justifyFull', '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M3 4h18v2H3zm0 5h18v2H3zm0 5h18v2H3zm0 5h18v2H3z"/></svg>', 'Justify'));

      t.appendChild(U.el('span', { class: 'ft-sep' }));

      // Lists
      t.appendChild(mkBtn('insertUnorderedList', '<svg viewBox="0 0 24 24"><circle cx="5" cy="6" r="1.5" fill="currentColor"/><circle cx="5" cy="12" r="1.5" fill="currentColor"/><circle cx="5" cy="18" r="1.5" fill="currentColor"/><path fill="currentColor" d="M9 5h12v2H9zm0 6h12v2H9zm0 6h12v2H9z"/></svg>', 'Bulleted list'));
      t.appendChild(mkBtn('insertOrderedList', '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M3 4h2v3H4v1h2v1H3v1h3v1H3v1h2v3H3zM9 5h12v2H9zm0 6h12v2H9zm0 6h12v2H9z"/></svg>', 'Numbered list'));

      t.appendChild(U.el('span', { class: 'ft-sep' }));

      // Link
      t.appendChild(U.el('button', { class: 'ft-btn', title: 'Link',
        onmousedown: (e) => e.preventDefault(),
        onclick: async (e) => {
          e.preventDefault();
          this.saveRange();
          const url = await U.prompt('Enter URL', 'https://', { title: 'Add link' });
          this.restoreRange();
          if (url == null) return;
          if (!url.trim()) {
            this.exec('unlink');
          } else {
            this.exec('createLink', U.sanitizeUrl(url));
          }
        },
        html: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1 1.4 1.4 1-1a3 3 0 0 1 4.2 4.2l-3 3a3 3 0 0 1-4.2 0zm4-2a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1-1.4-1.4-1 1a3 3 0 0 1-4.2-4.2l3-3a3 3 0 0 1 4.2 0z"/></svg>'
      }));

      t.appendChild(U.el('button', { class: 'ft-btn', title: 'Remove formatting',
        onmousedown: (e) => e.preventDefault(),
        onclick: (e) => { e.preventDefault(); this.exec('removeFormat'); },
        html: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M5 4h14v3h-2V6h-4v8h-2V6H7v1H5zM3 19l2-2 4 4 2-2-4-4 2-2h-3z"/></svg>'
      }));
    },

    exec(cmd, value) {
      this.restoreRange();
      const ed = this.activeEditor;
      if (!ed) return;
      ed.focus();
      try {
        if (cmd === 'fontSize') {
          // execCommand fontSize accepts 1-7. We use a workaround to apply px.
          this.applyFontSize(value);
        } else if (cmd === 'fontName' && !value) {
          // remove font: wrap in a noop is hard; use removeFormat on selection's font tags
          this.removeInline('fontName');
        } else {
          document.execCommand(cmd, false, value);
        }
      } catch (e) { console.warn(e); }
      // Mirror to state model (HTML)
      this.commitEditorHtml(ed);
      // Reposition toolbar after change
      setTimeout(() => this.positionToolbar(), 10);
    },

    applyFontSize(px) {
      // Use execCommand fontSize=7 then replace generated tag with span
      if (!px) return;
      document.execCommand('styleWithCSS', false, true);
      try {
        document.execCommand('fontSize', false, '7');
      } catch (e) {}
      // Find all <font size="7"> created and replace with <span style="font-size:Xpx">
      const ed = this.activeEditor;
      if (!ed) return;
      const fonts = ed.querySelectorAll('font[size="7"]');
      fonts.forEach(f => {
        const span = document.createElement('span');
        span.style.fontSize = px + 'px';
        while (f.firstChild) span.appendChild(f.firstChild);
        f.replaceWith(span);
      });
    },

    removeInline(prop) {
      // Best-effort removal of inline font-family from selection
      const sel = window.getSelection();
      if (!sel || !sel.rangeCount) return;
      const range = sel.getRangeAt(0);
      const fragment = range.cloneContents();
      const wrap = document.createElement('div');
      wrap.appendChild(fragment);
      wrap.querySelectorAll('font, span').forEach(node => {
        if (prop === 'fontName') {
          node.style.fontFamily = '';
          if (node.tagName === 'FONT') node.removeAttribute('face');
        }
        if (!node.getAttribute('style') && node.tagName === 'SPAN') {
          while (node.firstChild) node.parentNode.insertBefore(node.firstChild, node);
          node.remove();
        }
      });
      // Re-insert
      range.deleteContents();
      const frag = document.createDocumentFragment();
      while (wrap.firstChild) frag.appendChild(wrap.firstChild);
      range.insertNode(frag);
    },

    saveRange() {
      const sel = window.getSelection();
      if (sel && sel.rangeCount) this.savedRange = sel.getRangeAt(0).cloneRange();
    },
    restoreRange() {
      if (!this.savedRange) return;
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(this.savedRange);
    },

    onFocusIn(e) {
      const ed = e.target.closest && e.target.closest('[contenteditable="true"]');
      if (!ed || !ed.closest('.canvas')) return;
      this.activeEditor = ed;
      const blockEl = ed.closest('.bf-block');
      this.activeBlockId = blockEl ? blockEl.dataset.blockId : null;
      // Select the block in the state
      if (this.activeBlockId && (!State.selection || State.selection.id !== this.activeBlockId)) {
        State.select({ kind: 'block', id: this.activeBlockId });
      }
      this.positionToolbar();
    },

    onFocusOut(e) {
      // Don't clear if focus moves into the toolbar
      setTimeout(() => {
        const active = document.activeElement;
        if (active && (active.closest && active.closest('.floating-toolbar'))) return;
        if (active && active.getAttribute && active.getAttribute('contenteditable') === 'true') return;
        // Commit and hide
        if (this.activeEditor) this.commitEditorHtml(this.activeEditor);
        this.hideToolbar();
        this.activeEditor = null;
        this.activeBlockId = null;
      }, 60);
    },

    onSelectionChange() {
      const sel = window.getSelection();
      if (!sel || !sel.rangeCount) return;
      const node = sel.anchorNode;
      if (!node) return;
      const ed = (node.nodeType === 1 ? node : node.parentElement).closest('[contenteditable="true"]');
      if (!ed || !ed.closest('.canvas')) {
        this.hideToolbar();
        return;
      }
      this.activeEditor = ed;
      const blockEl = ed.closest('.bf-block');
      this.activeBlockId = blockEl ? blockEl.dataset.blockId : null;
      this.saveRange();
      this.positionToolbar();
      this.updateToolbarState();
    },

    onInput(e) {
      const ed = e.target.closest && e.target.closest('[contenteditable="true"]');
      if (!ed || !ed.closest('.canvas')) return;
      this.commitEditorHtml(ed);
    },

    onKeyDown(e) {
      const ed = e.target.closest && e.target.closest('[contenteditable="true"]');
      if (!ed || !ed.closest('.canvas')) return;
      const kind = ed.dataset.editable;
      // Buttons: prevent newlines (single-line)
      if (kind === 'button' && e.key === 'Enter') {
        e.preventDefault();
        ed.blur();
      }
      // Heading: avoid creating new headings on Enter; insert a line break instead
      if (kind === 'heading' && e.key === 'Enter') {
        e.preventDefault();
        document.execCommand('insertLineBreak');
      }
    },

    onPaste(e) {
      const ed = e.target.closest && e.target.closest('[contenteditable="true"]');
      if (!ed || !ed.closest('.canvas')) return;
      // Plain text paste preserves user formatting from the editor without
      // injecting outside fonts / inline styles that would corrupt the design.
      e.preventDefault();
      const text = (e.clipboardData || window.clipboardData).getData('text/plain');
      // For text blocks, allow basic formatting from clipboard html if present
      const html = (e.clipboardData || window.clipboardData).getData('text/html');
      if (html && ed.dataset.editable === 'text') {
        const cleaned = sanitizePastedHtml(html);
        document.execCommand('insertHTML', false, cleaned);
      } else {
        const escaped = text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
          .replace(/\n/g, '<br>');
        document.execCommand('insertHTML', false, escaped);
      }
    },

    commitEditorHtml(ed) {
      const blockEl = ed.closest('.bf-block');
      if (!blockEl) return;
      const id = blockEl.dataset.blockId;
      const found = State.findBlock(id);
      if (!found) return;
      const html = ed.innerHTML;
      const editableKind = ed.dataset.editable;
      // Coalesce rapid keystrokes into a single history entry
      State.pushHistory({ coalesce: true });
      if (editableKind === 'button') {
        // For buttons, store text only (strip tags)
        found.block.text = ed.textContent;
      } else {
        found.block.html = html;
      }
      // Don't re-render (editor is live). Schedule debounced autosave.
      this.scheduleAutosave();
    },

    scheduleAutosave() {
      if (this._autosaveTimer) clearTimeout(this._autosaveTimer);
      this._autosaveTimer = setTimeout(() => {
        if (window.BFStorage) window.BFStorage.autoSave(State.doc);
      }, 600);
    },

    onCanvasClick(e) {
      // Selection handling on canvas: clicking blocks/rows/cols selects them
      const t = e.target;
      const canvas = document.getElementById('canvas');
      if (!canvas || !canvas.contains(t)) return;

      // ignore element-toolbar clicks (handled in their own handlers)
      if (t.closest('.elem-toolbar')) return;
      // ignore drag handles
      if (t.closest('[data-handle="1"]')) return;

      // If click is inside a contenteditable, handled by focus
      if (t.closest('[contenteditable="true"]')) {
        const blockEl = t.closest('.bf-block');
        if (blockEl) State.select({ kind: 'block', id: blockEl.dataset.blockId });
        return;
      }

      // Find the most specific selectable
      const block = t.closest('[data-kind="block"], .bf-block');
      const col = t.closest('[data-kind="col"]');
      const row = t.closest('[data-kind="row"]');
      if (block && block.dataset.blockId) {
        State.select({ kind: 'block', id: block.dataset.blockId });
      } else if (col && col.dataset.colId) {
        State.select({ kind: 'col', id: col.dataset.colId });
      } else if (row && row.dataset.rowId) {
        State.select({ kind: 'row', id: row.dataset.rowId });
      }
    },

    onGlobalMouseDown(e) {
      // Click outside canvas/sidebar -> clear selection
      const canvas = document.getElementById('canvas');
      if (!canvas) return;
      if (e.target.closest('.canvas') || e.target.closest('.sidebar') || e.target.closest('.floating-toolbar') || e.target.closest('.modal-backdrop') || e.target.closest('.app-header')) return;
      State.clearSelection();
    },

    positionToolbar() {
      const ed = this.activeEditor;
      const tb = this.toolbar;
      if (!ed || !document.body.contains(ed)) { this.hideToolbar(); return; }
      const sel = window.getSelection();
      let rect = null;
      if (sel && sel.rangeCount) {
        const r = sel.getRangeAt(0);
        if (r && !r.collapsed) {
          rect = r.getBoundingClientRect();
        }
      }
      if (!rect || (!rect.width && !rect.height)) {
        rect = ed.getBoundingClientRect();
      }
      tb.style.transform = '';
      const tbRect = tb.getBoundingClientRect();
      let top = rect.top - tbRect.height - 8;
      let left = rect.left + (rect.width / 2) - (tbRect.width / 2);
      if (top < 60) top = rect.bottom + 8;
      if (left < 8) left = 8;
      if (left + tbRect.width > window.innerWidth - 8) left = window.innerWidth - tbRect.width - 8;
      tb.style.top = '0';
      tb.style.left = '0';
      tb.style.transform = `translate(${left}px, ${top}px)`;
      tb.classList.add('visible');
    },

    hideToolbar() {
      const tb = this.toolbar;
      if (!tb) return;
      tb.classList.remove('visible');
      tb.style.transform = 'translate(-9999px, -9999px)';
    },

    updateToolbarState() {
      // Highlight active commands
      const tb = this.toolbar;
      if (!tb) return;
      tb.querySelectorAll('.ft-btn[data-cmd]').forEach(btn => {
        const cmd = btn.dataset.cmd;
        let active = false;
        try { active = document.queryCommandState(cmd); } catch (_) {}
        btn.classList.toggle('active', active);
      });
      // Update color swatch
      try {
        const c = document.queryCommandValue('foreColor');
        const sw = document.getElementById('ft-color-swatch');
        if (sw && c) sw.style.background = c;
      } catch (_) {}
    }
  };

  function sanitizePastedHtml(html) {
    const wrap = document.createElement('div');
    wrap.innerHTML = html;
    // Allowed tags
    const allowed = new Set(['B', 'STRONG', 'I', 'EM', 'U', 'S', 'STRIKE', 'SUB', 'SUP', 'BR', 'P',
      'DIV', 'SPAN', 'A', 'UL', 'OL', 'LI', 'BLOCKQUOTE', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6']);
    function clean(node) {
      const children = Array.from(node.children);
      children.forEach(clean);
      if (node.nodeType === 1) {
        if (!allowed.has(node.tagName)) {
          // unwrap
          while (node.firstChild) node.parentNode.insertBefore(node.firstChild, node);
          node.remove();
          return;
        }
        // strip on* attributes
        Array.from(node.attributes).forEach(a => {
          if (a.name.startsWith('on')) node.removeAttribute(a.name);
          if (a.name === 'href' && /^javascript:/i.test(a.value)) node.removeAttribute(a.name);
          if (!['style', 'href', 'target', 'rel'].includes(a.name)) {
            // keep style/href/etc.; drop class, id, data-* etc.
            if (!['STYLE', 'HREF', 'TARGET', 'REL'].includes(a.name.toUpperCase())) {
              if (!['style', 'href', 'target', 'rel'].includes(a.name)) {
                node.removeAttribute(a.name);
              }
            }
          }
        });
      }
    }
    Array.from(wrap.children).forEach(clean);
    return wrap.innerHTML;
  }

  window.BFInline = InlineEditor;
})();
