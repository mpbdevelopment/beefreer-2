/* BeeFreer - state, history, selection */
(function () {
  'use strict';
  const U = window.BFUtils;

  const State = {
    doc: null,
    selection: null, // { kind: 'row'|'col'|'block'|'settings', id, parentId, rowId }
    history: [],
    future: [],
    listeners: new Set(),
    suspendHistory: 0,
    lastPushAt: 0,
    coalesceMs: 400,

    defaultDoc() {
      return {
        version: 1,
        settings: {
          contentWidth: 600,
          backgroundColor: '#f4f4f4',
          contentBackgroundColor: '#ffffff',
          defaultFontFamily: "Arial, Helvetica, sans-serif",
          defaultTextColor: '#333333',
          defaultLinkColor: '#1a73e8',
          defaultFontSize: 14,
          defaultLineHeight: 1.5,
          previewText: ''
        },
        rows: []
      };
    },

    setDoc(doc, { resetHistory = true } = {}) {
      this.doc = doc;
      this.selection = null;
      if (resetHistory) {
        this.history = [];
        this.future = [];
      }
      this.emit({ doc: true, sel: true });
    },

    on(fn) { this.listeners.add(fn); return () => this.listeners.delete(fn); },
    emit(info = { doc: true, sel: true }) {
      this.listeners.forEach(fn => {
        try { fn(this.doc, this.selection, info); } catch (e) { console.error(e); }
      });
    },

    pushHistory({ coalesce = false } = {}) {
      if (this.suspendHistory > 0) return;
      const now = Date.now();
      if (coalesce && now - this.lastPushAt < this.coalesceMs && this.history.length) {
        return;
      }
      this.lastPushAt = now;
      this.history.push(U.clone(this.doc));
      if (this.history.length > 100) this.history.shift();
      this.future.length = 0;
    },

    transact(label, fn) {
      this.pushHistory();
      this.suspendHistory++;
      try { fn(); } finally { this.suspendHistory--; }
      this.emit({ doc: true, sel: false });
    },

    undo() {
      if (!this.history.length) return;
      this.future.push(U.clone(this.doc));
      this.doc = this.history.pop();
      this.lastPushAt = 0;
      this.cleanupSelection();
      this.emit({ doc: true, sel: true });
    },
    redo() {
      if (!this.future.length) return;
      this.history.push(U.clone(this.doc));
      this.doc = this.future.pop();
      this.lastPushAt = 0;
      this.cleanupSelection();
      this.emit({ doc: true, sel: true });
    },

    /* Selection */
    select(sel) {
      // Skip if no change
      const a = this.selection || {};
      const b = sel || {};
      if (a.kind === b.kind && a.id === b.id) return;
      this.selection = sel;
      this.emit({ doc: false, sel: true });
    },
    clearSelection() { this.select(null); },

    /* Lookup helpers */
    findRow(rowId) {
      if (!this.doc) return null;
      return this.doc.rows.find(r => r.id === rowId) || null;
    },
    findColumn(colId) {
      if (!this.doc) return null;
      for (const r of this.doc.rows) {
        const c = r.columns.find(c => c.id === colId);
        if (c) return { row: r, col: c };
      }
      return null;
    },
    findBlock(blockId) {
      if (!this.doc) return null;
      for (const r of this.doc.rows) {
        for (const c of r.columns) {
          const idx = c.blocks.findIndex(b => b.id === blockId);
          if (idx >= 0) return { row: r, col: c, block: c.blocks[idx], index: idx };
        }
      }
      return null;
    },

    /* Mutations */
    addRow(row, atIndex) {
      this.pushHistory();
      const idx = atIndex == null ? this.doc.rows.length : atIndex;
      this.doc.rows.splice(idx, 0, row);
      this.emit({ doc: true, sel: false });
    },
    removeRow(rowId) {
      this.pushHistory();
      const idx = this.doc.rows.findIndex(r => r.id === rowId);
      if (idx < 0) return;
      this.doc.rows.splice(idx, 1);
      this.cleanupSelection();
      this.emit({ doc: true, sel: false });
    },

    cleanupSelection() {
      const s = this.selection;
      if (!s) return;
      if (s.kind === 'row' && !this.findRow(s.id)) this.selection = null;
      else if (s.kind === 'col' && !this.findColumn(s.id)) this.selection = null;
      else if (s.kind === 'block' && !this.findBlock(s.id)) this.selection = null;
    },
    moveRow(rowId, toIndex) {
      this.pushHistory();
      const idx = this.doc.rows.findIndex(r => r.id === rowId);
      if (idx < 0) return;
      const [r] = this.doc.rows.splice(idx, 1);
      let target = toIndex;
      if (target > idx) target--; // adjust after removal
      if (target < 0) target = 0;
      if (target > this.doc.rows.length) target = this.doc.rows.length;
      this.doc.rows.splice(target, 0, r);
      this.emit({ doc: true, sel: false });
    },
    duplicateRow(rowId) {
      this.pushHistory();
      const idx = this.doc.rows.findIndex(r => r.id === rowId);
      if (idx < 0) return;
      const cloned = U.clone(this.doc.rows[idx]);
      cloned.id = U.uid('row');
      cloned.columns.forEach(c => {
        c.id = U.uid('col');
        c.blocks.forEach(b => { b.id = U.uid('blk'); });
      });
      this.doc.rows.splice(idx + 1, 0, cloned);
      this.emit({ doc: true, sel: false });
    },

    addBlock(block, colId, atIndex) {
      const found = this.findColumn(colId);
      if (!found) return;
      this.pushHistory();
      const i = atIndex == null ? found.col.blocks.length : atIndex;
      found.col.blocks.splice(i, 0, block);
      this.emit({ doc: true, sel: false });
    },
    removeBlock(blockId) {
      const found = this.findBlock(blockId);
      if (!found) return;
      this.pushHistory();
      found.col.blocks.splice(found.index, 1);
      this.cleanupSelection();
      this.emit({ doc: true, sel: false });
    },
    duplicateBlock(blockId) {
      const found = this.findBlock(blockId);
      if (!found) return;
      this.pushHistory();
      const c = U.clone(found.block);
      c.id = U.uid('blk');
      found.col.blocks.splice(found.index + 1, 0, c);
      this.emit({ doc: true, sel: false });
    },
    moveBlock(blockId, toColId, toIndex) {
      const src = this.findBlock(blockId);
      const dest = this.findColumn(toColId);
      if (!src || !dest) return;
      this.pushHistory();
      const sameCol = src.col.id === dest.col.id;
      // Remove from source
      src.col.blocks.splice(src.index, 1);
      let t = toIndex == null ? dest.col.blocks.length : toIndex;
      if (sameCol && t > src.index) t--;
      if (t < 0) t = 0;
      if (t > dest.col.blocks.length) t = dest.col.blocks.length;
      dest.col.blocks.splice(t, 0, src.block);
      this.emit({ doc: true, sel: false });
    },

    updateRow(rowId, patch) {
      const r = this.findRow(rowId);
      if (!r) return;
      this.pushHistory();
      Object.assign(r, patch);
      this.emit({ doc: true, sel: false });
    },
    updateColumn(colId, patch) {
      const found = this.findColumn(colId);
      if (!found) return;
      this.pushHistory();
      Object.assign(found.col, patch);
      this.emit({ doc: true, sel: false });
    },
    updateBlock(blockId, patch) {
      const f = this.findBlock(blockId);
      if (!f) return;
      this.pushHistory();
      Object.assign(f.block, patch);
      this.emit({ doc: true, sel: false });
    },
    updateBlockSilent(blockId, patch) {
      // For inline edits that should not trigger immediate re-render or history
      const f = this.findBlock(blockId);
      if (!f) return;
      Object.assign(f.block, patch);
    },
    updateSettings(patch) {
      this.pushHistory();
      Object.assign(this.doc.settings, patch);
      this.emit({ doc: true, sel: false });
    },

    /* Column ops */
    setRowColumns(rowId, layout) {
      // layout: array of widths in percentages summing to 100
      const r = this.findRow(rowId);
      if (!r) return;
      this.pushHistory();
      const oldCols = r.columns;
      const newCount = layout.length;
      // preserve existing columns where possible
      const newCols = [];
      for (let i = 0; i < newCount; i++) {
        if (oldCols[i]) {
          oldCols[i].width = layout[i];
          newCols.push(oldCols[i]);
        } else {
          newCols.push(makeColumn(layout[i]));
        }
      }
      // If reducing columns, append leftover blocks to the last new column
      if (oldCols.length > newCount) {
        for (let i = newCount; i < oldCols.length; i++) {
          newCols[newCount - 1].blocks.push(...oldCols[i].blocks);
        }
      }
      r.columns = newCols;
      this.emit({ doc: true, sel: false });
    }
  };

  function makeColumn(width = 100) {
    return {
      id: U.uid('col'),
      width,
      backgroundColor: 'transparent',
      verticalAlign: 'top',
      padding: U.paddingObj(0, 0, 0, 0),
      blocks: []
    };
  }

  function makeRow(layout = [100]) {
    return {
      id: U.uid('row'),
      backgroundColor: 'transparent',
      contentBackgroundColor: 'transparent',
      contentAlign: 'center',
      padding: U.paddingObj(10, 0, 10, 0),
      columnGap: 0,
      stackOnMobile: true,
      reverseOnMobile: false,
      columns: layout.map(w => makeColumn(w))
    };
  }

  window.BFState = State;
  window.BFFactory = { makeRow, makeColumn };
})();
