/* BeeFreer - top toolbar wiring (undo/redo, preview, save/load, export) */
(function () {
  'use strict';
  const U = window.BFUtils;
  const State = window.BFState;
  const Storage = window.BFStorage;
  const Exporter = window.BFExporter;

  const Toolbar = {
    init() {
      const tb = document.getElementById('toolbar');
      tb.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-action]');
        if (!btn) return;
        const a = btn.dataset.action;
        this.handle(a);
      });
      // Keyboard shortcuts
      document.addEventListener('keydown', (e) => {
        const inField = document.activeElement && document.activeElement.matches && document.activeElement.matches('input, textarea, [contenteditable="true"]');
        const meta = e.metaKey || e.ctrlKey;
        if (meta) {
          if (e.key === 'z' && !e.shiftKey) {
            if (inField && document.activeElement.matches('input, textarea')) return;
            e.preventDefault(); State.undo();
          } else if ((e.key === 'y') || (e.key === 'z' && e.shiftKey)) {
            if (inField && document.activeElement.matches('input, textarea')) return;
            e.preventDefault(); State.redo();
          } else if (e.key === 's') {
            e.preventDefault();
            this.handle('save');
          } else if (e.key === 'd') {
            // Duplicate selected block/row
            const sel = State.selection;
            if (sel && !inField) {
              e.preventDefault();
              if (sel.kind === 'block') State.duplicateBlock(sel.id);
              else if (sel.kind === 'row') State.duplicateRow(sel.id);
            }
          }
          return;
        }
        // Delete / Backspace deletes the selected block when not editing text
        if ((e.key === 'Delete' || e.key === 'Backspace') && !inField) {
          const sel = State.selection;
          if (!sel) return;
          e.preventDefault();
          if (sel.kind === 'block') State.removeBlock(sel.id);
          else if (sel.kind === 'row') State.removeRow(sel.id);
        }
      });
      // Status updates
      State.on(() => this.updateStatus());
      this.updateStatus();
    },

    handle(action) {
      switch (action) {
        case 'undo': State.undo(); break;
        case 'redo': State.redo(); break;
        case 'preview-desktop': this.setPreviewMode('desktop'); break;
        case 'preview-mobile': this.setPreviewMode('mobile'); break;
        case 'preview-toggle': document.body.classList.toggle('preview-mode'); break;
        case 'new': this.newDoc(); break;
        case 'save': this.save(); break;
        case 'load': this.load(); break;
        case 'export-html': this.exportHtml(); break;
      }
    },

    setPreviewMode(mode) {
      const frame = document.getElementById('canvas-frame');
      if (mode === 'mobile') frame.classList.add('mobile');
      else frame.classList.remove('mobile');
    },

    async newDoc() {
      const ok = await U.confirm('Start a new template? Your unsaved changes will be lost (unless you saved).');
      if (!ok) return;
      const doc = window.BFState.defaultDoc();
      State.setDoc(doc);
      Storage.autoSave(doc);
      U.toast('New template', 'success');
    },

    async save() {
      const name = await U.prompt('Name for this template', '', { title: 'Save template' });
      if (!name) return;
      const ok = Storage.saveTemplate(name.trim(), State.doc);
      if (ok) U.toast('Saved "' + name + '"', 'success');
      else U.toast('Save failed', 'error');
    },

    async load() {
      const list = Storage.listTemplates();
      const body = U.el('div', {});
      if (!list.length) {
        body.appendChild(U.el('div', { class: 'muted' }, ['No saved templates yet.']));
      } else {
        const ul = U.el('div', {});
        list.sort((a, b) => b.savedAt - a.savedAt).forEach(t => {
          const itemRow = U.el('div', {
            style: { display:'flex', alignItems:'center', gap:'8px', padding:'8px', border:'1px solid var(--border)', borderRadius:'6px', marginBottom:'6px' }
          }, [
            U.el('div', { style: { flex:'1' } }, [
              U.el('div', { style: { fontWeight:'600' } }, [t.name]),
              U.el('div', { class: 'muted', style:{ fontSize:'12px' } }, [new Date(t.savedAt).toLocaleString()])
            ]),
            U.el('button', { class: 'btn', onclick: () => {
              State.setDoc(window.BFUtils.clone(t.doc));
              U.toast('Loaded "' + t.name + '"', 'success');
              const root = document.getElementById('modal-root');
              root.innerHTML = '';
            } }, ['Load']),
            U.el('button', { class: 'btn danger', onclick: async () => {
              if (await U.confirm('Delete "' + t.name + '"?')) {
                Storage.deleteTemplate(t.name);
                itemRow.remove();
                U.toast('Deleted', 'success');
              }
            } }, ['Delete'])
          ]);
          ul.appendChild(itemRow);
        });
        body.appendChild(ul);
      }
      // Also show import/export JSON
      const importExport = U.el('div', { style: { marginTop:'12px', borderTop:'1px solid var(--border)', paddingTop:'12px' } }, [
        U.el('div', { class: 'prop-group-title' }, ['Import / Export JSON']),
        U.el('div', { class: 'btn-row' }, [
          U.el('button', { class: 'btn secondary', onclick: () => {
            const json = Storage.exportJSON(State.doc);
            U.download('beefreer-template.json', json, 'application/json');
            U.toast('JSON downloaded', 'success');
          } }, ['Export JSON']),
          U.el('button', { class: 'btn secondary', onclick: () => {
            const inp = document.createElement('input');
            inp.type = 'file'; inp.accept = '.json,application/json';
            inp.onchange = () => {
              const f = inp.files[0]; if (!f) return;
              const r = new FileReader();
              r.onload = () => {
                const doc = Storage.importJSON(r.result);
                if (doc && doc.rows) { State.setDoc(doc); U.toast('Imported', 'success'); }
                else U.toast('Invalid JSON', 'error');
                document.getElementById('modal-root').innerHTML = '';
              };
              r.readAsText(f);
            };
            inp.click();
          } }, ['Import JSON'])
        ])
      ]);
      body.appendChild(importExport);

      U.showModal('Templates', body, { okLabel: 'Close', cancelLabel: 'Close', wide: true });
    },

    exportHtml() {
      const html = Exporter.exportHtml(State.doc);
      // show in a modal with copy + download
      const ta = U.el('textarea', { style: {
        width:'100%', minHeight:'320px', fontFamily:'ui-monospace, Menlo, monospace', fontSize:'12px', padding:'8px',
        border:'1px solid var(--border-strong)', borderRadius:'6px'
      } }, [html]);
      const body = U.el('div', {}, [
        U.el('div', { class: 'btn-row', style: { marginBottom:'8px' } }, [
          U.el('button', { class: 'btn', onclick: async () => {
            try {
              await navigator.clipboard.writeText(html);
              U.toast('Copied to clipboard', 'success');
            } catch (e) {
              ta.select(); document.execCommand('copy'); U.toast('Copied', 'success');
            }
          } }, ['Copy HTML']),
          U.el('button', { class: 'btn secondary', onclick: () => {
            U.download('email-' + Date.now() + '.html', html, 'text/html');
            U.toast('Downloaded', 'success');
          } }, ['Download .html']),
          U.el('button', { class: 'btn secondary', onclick: () => {
            const w = window.open('', '_blank');
            if (w) { w.document.open(); w.document.write(html); w.document.close(); }
          } }, ['Open preview tab'])
        ]),
        ta
      ]);
      U.showModal('Export HTML', body, { okLabel: 'Done', wide: true });
    },

    updateStatus() {
      const el = document.getElementById('tb-status');
      if (!el) return;
      const sel = State.selection;
      let label = '';
      if (sel) {
        if (sel.kind === 'block') {
          const f = State.findBlock(sel.id);
          if (f) label = 'Block: ' + (window.BFBlocks.get(f.block.type)?.label || f.block.type);
        } else if (sel.kind === 'row') label = 'Row selected';
        else if (sel.kind === 'col') label = 'Column selected';
      } else {
        label = 'Email settings';
      }
      el.textContent = label;
    }
  };

  window.BFToolbar = Toolbar;
})();
