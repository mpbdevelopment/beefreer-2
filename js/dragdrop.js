/* BeeFreer - drag and drop engine.
   Sources:
     - sidebar block tile  -> new block
     - sidebar row tile    -> new row
     - canvas block handle -> move existing block (any row/column)
     - canvas row handle   -> reorder existing row
   Targets:
     - block: any column (between or at end of blocks)
     - row: between/before/after rows in canvas
*/
(function () {
  'use strict';
  const U = window.BFUtils;
  const State = window.BFState;
  const Blocks = window.BFBlocks;
  const Factory = window.BFFactory;

  const DD = {
    drag: null,         // current drag info
    ghost: null,
    indicator: null,
    canvas: null,

    init() {
      this.ghost = document.getElementById('drag-ghost');
      this.indicator = document.getElementById('drop-indicator');
      this.canvas = document.getElementById('canvas');

      // Sidebar items use a single global pointerdown handler
      document.addEventListener('pointerdown', this.onPointerDown.bind(this), true);
      document.addEventListener('pointermove', this.onPointerMove.bind(this));
      document.addEventListener('pointerup', this.onPointerUp.bind(this));
      document.addEventListener('pointercancel', this.cancelDrag.bind(this));
      window.addEventListener('blur', this.cancelDrag.bind(this));
      document.addEventListener('keydown', (e) => { if (e.key === 'Escape') this.cancelDrag(); });
    },

    onPointerDown(e) {
      if (e.button !== 0) return;
      const target = e.target;

      // Sidebar block tile
      const blockTile = target.closest && target.closest('.block-tile');
      if (blockTile && blockTile.dataset.blockType) {
        e.preventDefault();
        this.startDrag(e, {
          source: 'newBlock',
          payload: { type: blockTile.dataset.blockType },
          ghostLabel: blockTile.dataset.blockLabel || blockTile.dataset.blockType
        });
        return;
      }
      // Sidebar row tile
      const rowTile = target.closest && target.closest('.row-tile');
      if (rowTile && rowTile.dataset.layout) {
        e.preventDefault();
        const layout = rowTile.dataset.layout.split(',').map(Number);
        this.startDrag(e, {
          source: 'newRow',
          payload: { layout },
          ghostLabel: layout.length + ' column' + (layout.length > 1 ? 's' : '')
        });
        return;
      }
      // Canvas: block move handle (inside elem-toolbar)
      const handle = target.closest && target.closest('[data-handle="1"]');
      if (handle) {
        e.preventDefault();
        e.stopPropagation();
        const kind = handle.dataset.kind;
        const id = handle.dataset.id;
        if (kind === 'block') {
          this.startDrag(e, { source: 'moveBlock', payload: { blockId: id }, ghostLabel: 'Move block' });
        } else if (kind === 'row') {
          this.startDrag(e, { source: 'moveRow', payload: { rowId: id }, ghostLabel: 'Move row' });
        }
        return;
      }
    },

    startDrag(e, info) {
      this.drag = Object.assign({}, info, {
        startX: e.clientX,
        startY: e.clientY,
        active: false,
        pointerId: e.pointerId,
        targetInfo: null
      });
      // Hide inline editor toolbar during drag
      if (window.BFInline) window.BFInline.hideToolbar();
    },

    activateDrag() {
      if (!this.drag || this.drag.active) return;
      this.drag.active = true;
      document.body.classList.add('dragging');
      this.ghost.textContent = this.drag.ghostLabel || 'Drop';
    },

    onPointerMove(e) {
      if (!this.drag) return;
      const dx = e.clientX - this.drag.startX;
      const dy = e.clientY - this.drag.startY;
      if (!this.drag.active && Math.hypot(dx, dy) < 5) return;
      this.activateDrag();

      // Move ghost
      this.ghost.style.transform = `translate(${e.clientX + 12}px, ${e.clientY + 12}px)`;

      // Compute drop target
      const isRow = this.drag.source === 'newRow' || this.drag.source === 'moveRow';
      let target = isRow ? this.computeRowTarget(e.clientX, e.clientY) : this.computeBlockTarget(e.clientX, e.clientY);
      this.drag.targetInfo = target;
      if (target) {
        this.showIndicator(target);
      } else {
        this.hideIndicator();
      }
    },

    onPointerUp(e) {
      if (!this.drag) return;
      const dragInfo = this.drag;
      this.drag = null;
      document.body.classList.remove('dragging');
      this.ghost.style.transform = 'translate(-9999px, -9999px)';
      this.hideIndicator();

      if (!dragInfo.active) return;

      const target = dragInfo.targetInfo;
      if (!target) return;

      // Perform action
      if (dragInfo.source === 'newBlock') {
        const def = Blocks.get(dragInfo.payload.type);
        if (!def) return;
        const newBlock = def.defaults();
        if (target.kind === 'block') {
          State.addBlock(newBlock, target.colId, target.index);
          State.select({ kind: 'block', id: newBlock.id });
        } else if (target.kind === 'row') {
          // dropped at a row gap with no row context; create a new row containing this block
          const r = Factory.makeRow([100]);
          r.columns[0].blocks.push(newBlock);
          State.addRow(r, target.index);
          State.select({ kind: 'block', id: newBlock.id });
        }
      } else if (dragInfo.source === 'newRow') {
        const r = Factory.makeRow(dragInfo.payload.layout);
        if (target.kind === 'row') {
          State.addRow(r, target.index);
          State.select({ kind: 'row', id: r.id });
        } else if (target.kind === 'block') {
          // user dropped a row tile inside a column -> add a new row above the column's row instead
          const col = State.findColumn(target.colId);
          if (col) {
            const idx = State.doc.rows.findIndex(rr => rr.id === col.row.id);
            State.addRow(r, idx + 1);
            State.select({ kind: 'row', id: r.id });
          } else {
            State.addRow(r);
          }
        }
      } else if (dragInfo.source === 'moveBlock') {
        const blockId = dragInfo.payload.blockId;
        if (target.kind === 'block') {
          State.moveBlock(blockId, target.colId, target.index);
          State.select({ kind: 'block', id: blockId });
        } else if (target.kind === 'row') {
          // Move into a brand new row at target.index
          const blk = State.findBlock(blockId);
          if (!blk) return;
          State.transact('moveBlockToNewRow', () => {
            // remove from origin
            blk.col.blocks.splice(blk.index, 1);
            // create new row
            const r = Factory.makeRow([100]);
            r.columns[0].blocks.push(blk.block);
            State.doc.rows.splice(target.index, 0, r);
          });
          State.select({ kind: 'block', id: blockId });
        }
      } else if (dragInfo.source === 'moveRow') {
        if (target.kind === 'row') {
          State.moveRow(dragInfo.payload.rowId, target.index);
          State.select({ kind: 'row', id: dragInfo.payload.rowId });
        }
      }
    },

    cancelDrag() {
      if (!this.drag) return;
      this.drag = null;
      document.body.classList.remove('dragging');
      this.ghost.style.transform = 'translate(-9999px, -9999px)';
      this.hideIndicator();
    },

    /* Hit testing */
    computeBlockTarget(x, y) {
      // First, try to land in a column
      const cols = Array.from(this.canvas.querySelectorAll('[data-col-inner="1"]'));
      let bestCol = null;
      let bestDist = Infinity;
      for (const c of cols) {
        const r = c.getBoundingClientRect();
        if (!r.width || !r.height) continue;
        const inside = x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
        const cx = Math.max(r.left, Math.min(r.right, x));
        const cy = Math.max(r.top, Math.min(r.bottom, y));
        const dist = Math.hypot(x - cx, y - cy);
        if (inside) { bestCol = c; bestDist = -1; break; }
        if (dist < bestDist) { bestDist = dist; bestCol = c; }
      }
      if (!bestCol || bestDist > 80) {
        // No good column - allow row-level drop
        return this.computeRowTarget(x, y);
      }
      const colId = bestCol.dataset.colId;
      const col = State.findColumn(colId);
      if (!col) return null;
      const blocks = Array.from(bestCol.querySelectorAll(':scope > .bf-block'));
      if (!blocks.length) {
        const r = bestCol.getBoundingClientRect();
        return {
          kind: 'block', colId, index: 0,
          indicator: { x: r.left + 8, y: r.top + r.height / 2 - 1, width: r.width - 16, height: 2 }
        };
      }
      // Find gap (before each block, after last)
      let bestIdx = 0;
      let bestGapDist = Infinity;
      let bestY = 0;
      let bestRect = null;
      for (let i = 0; i <= blocks.length; i++) {
        let gapY;
        let leftRect;
        if (i === 0) {
          const r = blocks[0].getBoundingClientRect();
          gapY = r.top;
          leftRect = r;
        } else if (i === blocks.length) {
          const r = blocks[blocks.length - 1].getBoundingClientRect();
          gapY = r.bottom;
          leftRect = r;
        } else {
          const a = blocks[i - 1].getBoundingClientRect();
          const b = blocks[i].getBoundingClientRect();
          gapY = (a.bottom + b.top) / 2;
          leftRect = a;
        }
        const dist = Math.abs(y - gapY);
        if (dist < bestGapDist) {
          bestGapDist = dist;
          bestIdx = i;
          bestY = gapY;
          bestRect = leftRect;
        }
      }
      const colRect = bestCol.getBoundingClientRect();
      return {
        kind: 'block', colId, index: bestIdx,
        indicator: { x: colRect.left + 4, y: bestY - 1, width: colRect.width - 8, height: 2 }
      };
    },

    computeRowTarget(x, y) {
      const rows = Array.from(this.canvas.querySelectorAll(':scope > .bf-row'));
      const canvasRect = this.canvas.getBoundingClientRect();
      if (!rows.length) {
        return { kind: 'row', index: 0,
          indicator: { x: canvasRect.left + 8, y: canvasRect.top + 8, width: canvasRect.width - 16, height: 2 } };
      }
      let bestIdx = 0, bestDist = Infinity, bestY = 0;
      for (let i = 0; i <= rows.length; i++) {
        let gapY;
        let rect;
        if (i === 0) {
          rect = rows[0].getBoundingClientRect();
          gapY = rect.top;
        } else if (i === rows.length) {
          rect = rows[rows.length - 1].getBoundingClientRect();
          gapY = rect.bottom;
        } else {
          const a = rows[i - 1].getBoundingClientRect();
          const b = rows[i].getBoundingClientRect();
          rect = a;
          gapY = (a.bottom + b.top) / 2;
        }
        const d = Math.abs(y - gapY);
        if (d < bestDist) { bestDist = d; bestIdx = i; bestY = gapY; }
      }
      return {
        kind: 'row', index: bestIdx,
        indicator: { x: canvasRect.left + 4, y: bestY - 1, width: canvasRect.width - 8, height: 3 }
      };
    },

    showIndicator(target) {
      const ind = this.indicator;
      const i = target.indicator;
      ind.classList.remove('box');
      ind.style.transform = `translate(${i.x}px, ${i.y}px)`;
      ind.style.width = i.width + 'px';
      ind.style.height = i.height + 'px';
    },
    hideIndicator() {
      this.indicator.style.transform = 'translate(-9999px, -9999px)';
    }
  };

  window.BFDD = DD;
})();
