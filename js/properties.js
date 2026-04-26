/* BeeFreer - properties panel */
(function () {
  'use strict';
  const U = window.BFUtils;
  const State = window.BFState;
  const Blocks = window.BFBlocks;

  const Properties = {
    panel: null,
    header: null,
    init() {
      this.panel = document.getElementById('props-body');
      this.header = document.getElementById('props-header');
      State.on((doc, sel, info) => {
        // Avoid clobbering inputs while user types in the panel
        const active = document.activeElement;
        const inPanel = active && this.panel.contains(active);
        if (info && !info.sel && inPanel) return;
        this.refresh();
      });
    },
    refresh() {
      const sel = State.selection;
      const doc = State.doc;
      this.panel.innerHTML = '';
      if (!sel) {
        this.header.textContent = 'Email Settings';
        this.panel.appendChild(buildSettings(doc));
        return;
      }
      if (sel.kind === 'row') {
        const row = State.findRow(sel.id);
        if (!row) return;
        this.header.textContent = 'Row';
        this.panel.appendChild(buildRowProps(row));
      } else if (sel.kind === 'col') {
        const f = State.findColumn(sel.id);
        if (!f) return;
        this.header.textContent = 'Column';
        this.panel.appendChild(buildColumnProps(f.row, f.col));
      } else if (sel.kind === 'block') {
        const f = State.findBlock(sel.id);
        if (!f) return;
        this.header.textContent = (Blocks.get(f.block.type)?.label || 'Block') + ' Block';
        this.panel.appendChild(buildBlockProps(f.block));
      }
    }
  };

  /* Helpers for inputs */
  function group(title, children) {
    const g = U.el('div', { class: 'prop-group' }, [
      U.el('div', { class: 'prop-group-title' }, [title])
    ]);
    children.forEach(c => g.appendChild(c));
    return g;
  }
  function row(label, control) {
    return U.el('div', { class: 'prop' }, [
      U.el('label', {}, [label]),
      control
    ]);
  }
  function rowFull(control) {
    return U.el('div', { class: 'prop full' }, [control]);
  }
  function input(value, onInput, attrs = {}) {
    return U.el('input', Object.assign({
      type: 'text', value: value == null ? '' : value,
      oninput: (e) => onInput(e.target.value)
    }, attrs));
  }
  function numberInput(value, onInput, min = 0, max = 9999, step = 1) {
    return U.el('input', {
      type: 'number', value: value == null ? '' : value, min, max, step,
      oninput: (e) => onInput(e.target.value === '' ? '' : Number(e.target.value))
    });
  }
  function colorInput(value, onChange, allowTransparent = true) {
    const wrap = U.el('div', { class: 'color-row' });
    const isTransparent = !value || value === 'transparent';
    const ci = U.el('input', { type: 'color', value: U.expandHex(isTransparent ? '#ffffff' : value),
      oninput: (e) => { ti.value = e.target.value; onChange(e.target.value); } });
    const ti = U.el('input', { type: 'text', value: isTransparent ? 'transparent' : value,
      oninput: (e) => { onChange(e.target.value); if (U.isHex(e.target.value)) ci.value = U.expandHex(e.target.value); } });
    wrap.appendChild(ci); wrap.appendChild(ti);
    if (allowTransparent) {
      wrap.appendChild(U.el('button', { class: 'btn secondary', title: 'Transparent',
        onclick: () => { ti.value = 'transparent'; onChange('transparent'); }
      }, ['×']));
    }
    return wrap;
  }
  function selectInput(value, options, onChange) {
    const sel = U.el('select');
    options.forEach(opt => {
      const o = typeof opt === 'object' ? opt : { value: opt, label: String(opt) };
      const oel = U.el('option', { value: o.value }, [o.label]);
      if (String(o.value) === String(value)) oel.selected = true;
      sel.appendChild(oel);
    });
    sel.addEventListener('change', () => onChange(sel.value));
    return sel;
  }
  function segmented(value, options, onChange) {
    const wrap = U.el('div', { class: 'seg' });
    options.forEach(o => {
      const opt = typeof o === 'object' ? o : { value: o, label: String(o) };
      const b = U.el('button', { onclick: () => onChange(opt.value) }, [opt.label]);
      if (String(opt.value) === String(value)) b.classList.add('active');
      wrap.appendChild(b);
    });
    return wrap;
  }
  function paddingControl(value, onChange) {
    const v = value || { top: 0, right: 0, bottom: 0, left: 0 };
    const wrap = U.el('div', { class: 'padding-grid' });
    ['top', 'right', 'bottom', 'left'].forEach(k => {
      wrap.appendChild(U.el('div', {}, [
        U.el('label', {}, [k.charAt(0).toUpperCase() + k.slice(1)]),
        numberInput(v[k] || 0, (val) => {
          const newV = Object.assign({}, v); newV[k] = Number(val) || 0; onChange(newV);
        }, 0, 200, 1)
      ]));
    });
    return wrap;
  }
  function checkbox(value, onChange, label) {
    const wrap = U.el('label', { class: 'checkbox-row' });
    const c = U.el('input', { type: 'checkbox', oninput: (e) => onChange(e.target.checked) });
    if (value) c.checked = true;
    wrap.appendChild(c);
    wrap.appendChild(U.el('span', {}, [label]));
    return wrap;
  }
  function listEditor(items, onChange, columns = ['label', 'href']) {
    const wrap = U.el('div', { class: 'list-editor' });
    const mkRow = (item, idx) => {
      const r = U.el('div', { class: 'list-row' });
      r.appendChild(U.el('span', { class: 'grip' }, ['⋮⋮']));
      columns.forEach(col => {
        r.appendChild(U.el('input', {
          type: 'text', placeholder: col, value: item[col] || '',
          oninput: (e) => { item[col] = e.target.value; onChange(items); }
        }));
      });
      r.appendChild(U.el('button', { class: 'rm', title: 'Remove',
        onclick: () => { items.splice(idx, 1); onChange(items); } }, ['×']));
      return r;
    };
    items.forEach((it, i) => wrap.appendChild(mkRow(it, i)));
    const addBtn = U.el('button', { class: 'btn secondary', onclick: () => {
      const blank = {}; columns.forEach(c => blank[c] = '');
      items.push(blank); onChange(items);
    } }, ['+ Add item']);
    wrap.appendChild(addBtn);
    return wrap;
  }

  /* Settings */
  function buildSettings(doc) {
    const s = doc.settings;
    const c = document.createDocumentFragment();
    const wrap = U.el('div', {});
    wrap.appendChild(group('Email body', [
      row('Width (px)', numberInput(s.contentWidth, v => State.updateSettings({ contentWidth: Number(v) || 600 }), 320, 1200, 10)),
      row('Page background', colorInput(s.backgroundColor, v => State.updateSettings({ backgroundColor: v }), false)),
      row('Content background', colorInput(s.contentBackgroundColor, v => State.updateSettings({ contentBackgroundColor: v }), false)),
      row('Preview text', input(s.previewText || '', v => State.updateSettings({ previewText: v })))
    ]));
    wrap.appendChild(group('Defaults', [
      row('Font family', selectInput(s.defaultFontFamily, [
        'Arial, Helvetica, sans-serif',
        '"Helvetica Neue", Helvetica, Arial, sans-serif',
        'Georgia, serif',
        '"Times New Roman", Times, serif',
        '"Courier New", Courier, monospace',
        'Verdana, Geneva, sans-serif',
        'Tahoma, Geneva, sans-serif',
        '"Trebuchet MS", sans-serif'
      ].map(f => ({ value: f, label: f.split(',')[0].replace(/"/g, '') })), v => State.updateSettings({ defaultFontFamily: v }))),
      row('Font size', numberInput(s.defaultFontSize, v => State.updateSettings({ defaultFontSize: Number(v) || 14 }), 8, 48, 1)),
      row('Line height', numberInput(s.defaultLineHeight, v => State.updateSettings({ defaultLineHeight: Number(v) || 1.5 }), 1, 3, 0.1)),
      row('Text color', colorInput(s.defaultTextColor, v => State.updateSettings({ defaultTextColor: v }), false)),
      row('Link color', colorInput(s.defaultLinkColor, v => State.updateSettings({ defaultLinkColor: v }), false))
    ]));
    c.appendChild(wrap);
    return c;
  }

  /* Row props */
  function buildRowProps(rowData) {
    const c = document.createDocumentFragment();
    const wrap = U.el('div', {});
    wrap.appendChild(group('Layout', [
      rowFull(U.el('div', {}, [
        U.el('div', { class: 'muted', style: { marginBottom: '6px' } }, ['Choose column layout:']),
        layoutPicker(rowData)
      ])),
      row('Column gap', numberInput(rowData.columnGap || 0, v => State.updateRow(rowData.id, { columnGap: Number(v) || 0 }), 0, 60))
    ]));
    wrap.appendChild(group('Background', [
      row('Outer background', colorInput(rowData.backgroundColor, v => State.updateRow(rowData.id, { backgroundColor: v }))),
      row('Content background', colorInput(rowData.contentBackgroundColor, v => State.updateRow(rowData.id, { contentBackgroundColor: v })))
    ]));
    wrap.appendChild(group('Padding', [
      rowFull(paddingControl(rowData.padding, v => State.updateRow(rowData.id, { padding: v })))
    ]));
    wrap.appendChild(group('Mobile', [
      rowFull(checkbox(rowData.stackOnMobile !== false, v => State.updateRow(rowData.id, { stackOnMobile: v }), 'Stack columns on mobile')),
      rowFull(checkbox(rowData.reverseOnMobile === true, v => State.updateRow(rowData.id, { reverseOnMobile: v }), 'Reverse stacking order'))
    ]));
    wrap.appendChild(group('Actions', [
      U.el('div', { class: 'btn-row' }, [
        U.el('button', { class: 'btn secondary', onclick: () => State.duplicateRow(rowData.id) }, ['Duplicate']),
        U.el('button', { class: 'btn danger', onclick: async () => {
          if (await U.confirm('Delete this row and all its content?')) State.removeRow(rowData.id);
        } }, ['Delete'])
      ])
    ]));
    c.appendChild(wrap);
    return c;
  }
  function layoutPicker(rowData) {
    const layouts = [
      [100], [50, 50], [33, 33, 34], [25, 25, 25, 25],
      [33, 67], [67, 33], [25, 75], [75, 25], [25, 50, 25]
    ];
    const cur = rowData.columns.map(c => Math.round(c.width)).join(',');
    const wrap = U.el('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '6px' } });
    layouts.forEach(layout => {
      const key = layout.join(',');
      const isActive = cur === key || cur === layout.join(',');
      const tile = U.el('button', {
        class: 'row-tile', style: { padding: '8px', cursor: 'pointer',
          border: isActive ? '2px solid var(--brand)' : '1px solid var(--border)' },
        onclick: () => State.setRowColumns(rowData.id, layout)
      });
      const prev = U.el('div', { class: 'row-preview' });
      layout.forEach(w => prev.appendChild(U.el('span', { style: { flex: w + ' 0 0' } })));
      tile.appendChild(prev);
      wrap.appendChild(tile);
    });
    return wrap;
  }

  /* Column props */
  function buildColumnProps(rowData, colData) {
    const wrap = U.el('div', {});
    wrap.appendChild(group('Layout', [
      row('Width (%)', numberInput(Math.round(colData.width), v => {
        const nv = Math.max(5, Math.min(100, Number(v) || 5));
        State.updateColumn(colData.id, { width: nv });
      }, 5, 100, 1)),
      row('Vertical align', segmented(colData.verticalAlign || 'top',
        [{ value: 'top', label: 'Top' }, { value: 'middle', label: 'Middle' }, { value: 'bottom', label: 'Bottom' }],
        v => State.updateColumn(colData.id, { verticalAlign: v })))
    ]));
    wrap.appendChild(group('Background', [
      row('Background', colorInput(colData.backgroundColor, v => State.updateColumn(colData.id, { backgroundColor: v })))
    ]));
    wrap.appendChild(group('Padding', [
      rowFull(paddingControl(colData.padding, v => State.updateColumn(colData.id, { padding: v })))
    ]));
    return wrap;
  }

  /* Block props */
  function buildBlockProps(b) {
    const wrap = U.el('div', {});
    const def = Blocks.get(b.type);
    if (def && typeof def.props === 'function') {
      const custom = def.props(b, { State, U, group, row, rowFull, input, numberInput, colorInput, selectInput, segmented, paddingControl, checkbox, listEditor });
      if (custom) wrap.appendChild(custom);
    } else {
      wrap.appendChild(buildBlockPropsAuto(b));
    }
    wrap.appendChild(group('Spacing', [
      row('Background', colorInput(b.backgroundColor, v => State.updateBlock(b.id, { backgroundColor: v }))),
      rowFull(paddingControl(b.padding, v => State.updateBlock(b.id, { padding: v })))
    ]));
    wrap.appendChild(group('Actions', [
      U.el('div', { class: 'btn-row' }, [
        U.el('button', { class: 'btn secondary', onclick: () => State.duplicateBlock(b.id) }, ['Duplicate']),
        U.el('button', { class: 'btn danger', onclick: async () => {
          if (await U.confirm('Delete this block?')) State.removeBlock(b.id);
        } }, ['Delete'])
      ])
    ]));
    return wrap;
  }

  /* Default per-type controls */
  function buildBlockPropsAuto(b) {
    return U.el('div', {});
  }

  /* Per-type props (registered onto block defs) */
  function setProps(type, fn) {
    const d = Blocks.get(type);
    if (d) d.props = fn;
  }

  setProps('text', (b) => {
    return group('Text style', [
      row('Font family', selectInput(b.fontFamily || '', fontOptions(), v => State.updateBlock(b.id, { fontFamily: v }))),
      row('Font size', numberInput(b.fontSize || 14, v => State.updateBlock(b.id, { fontSize: Number(v) || 14 }), 8, 96)),
      row('Line height', numberInput(b.lineHeight || 1.5, v => State.updateBlock(b.id, { lineHeight: Number(v) || 1.5 }), 1, 3, 0.1)),
      row('Color', colorInput(b.color, v => State.updateBlock(b.id, { color: v }))),
      row('Link color', colorInput(b.linkColor, v => State.updateBlock(b.id, { linkColor: v }))),
      row('Block alignment', segmented(b.align || 'left',
        ['left', 'center', 'right', 'justify'].map(a => ({ value: a, label: a })),
        v => State.updateBlock(b.id, { align: v })))
    ]);
  });
  setProps('heading', (b) => {
    return group('Heading', [
      row('Level', segmented(b.level || 'h2', [
        { value: 'h1', label: 'H1' }, { value: 'h2', label: 'H2' }, { value: 'h3', label: 'H3' }, { value: 'h4', label: 'H4' }
      ], v => State.updateBlock(b.id, { level: v }))),
      row('Font family', selectInput(b.fontFamily || '', fontOptions(), v => State.updateBlock(b.id, { fontFamily: v }))),
      row('Font size', numberInput(b.fontSize || 28, v => State.updateBlock(b.id, { fontSize: Number(v) || 28 }), 10, 96)),
      row('Line height', numberInput(b.lineHeight || 1.2, v => State.updateBlock(b.id, { lineHeight: Number(v) || 1.2 }), 1, 3, 0.1)),
      row('Weight', selectInput(b.fontWeight || '700', [
        { value: '400', label: 'Normal' }, { value: '600', label: 'Semibold' },
        { value: '700', label: 'Bold' }, { value: '800', label: 'Extra bold' }
      ], v => State.updateBlock(b.id, { fontWeight: v }))),
      row('Color', colorInput(b.color, v => State.updateBlock(b.id, { color: v }))),
      row('Block alignment', segmented(b.align || 'left',
        ['left', 'center', 'right'].map(a => ({ value: a, label: a })),
        v => State.updateBlock(b.id, { align: v })))
    ]);
  });
  setProps('image', (b) => {
    return group('Image', [
      row('Image URL', input(b.src, v => State.updateBlock(b.id, { src: v }))),
      U.el('div', { class: 'prop full' }, [
        U.el('button', { class: 'btn secondary btn-block', onclick: () => uploadImage(b) }, ['Upload from device'])
      ]),
      row('Alt text', input(b.alt, v => State.updateBlock(b.id, { alt: v }))),
      row('Link', input(b.href, v => State.updateBlock(b.id, { href: v }))),
      row('Width (%)', numberInput(b.widthPct || 100, v => State.updateBlock(b.id, { widthPct: Math.min(100, Math.max(10, Number(v) || 100)) }), 10, 100, 5)),
      row('Alignment', segmented(b.align || 'center', ['left', 'center', 'right'].map(a => ({ value: a, label: a })),
        v => State.updateBlock(b.id, { align: v })))
    ]);
  });
  function uploadImage(b) {
    const inp = document.createElement('input');
    inp.type = 'file';
    inp.accept = 'image/*';
    inp.onchange = () => {
      const file = inp.files[0];
      if (!file) return;
      const r = new FileReader();
      r.onload = () => State.updateBlock(b.id, { src: r.result });
      r.readAsDataURL(file);
    };
    inp.click();
  }

  setProps('button', (b) => {
    return group('Button', [
      row('Text', input(b.text, v => State.updateBlock(b.id, { text: v }))),
      row('Link', input(b.href, v => State.updateBlock(b.id, { href: v }))),
      row('Background', colorInput(b.bgColor, v => State.updateBlock(b.id, { bgColor: v }), false)),
      row('Text color', colorInput(b.color, v => State.updateBlock(b.id, { color: v }), false)),
      row('Font family', selectInput(b.fontFamily || '', fontOptions(), v => State.updateBlock(b.id, { fontFamily: v }))),
      row('Font size', numberInput(b.fontSize || 16, v => State.updateBlock(b.id, { fontSize: Number(v) || 16 }), 8, 64)),
      row('Weight', selectInput(b.fontWeight || '600', [
        { value: '400', label: 'Normal' }, { value: '500', label: 'Medium' },
        { value: '600', label: 'Semibold' }, { value: '700', label: 'Bold' }
      ], v => State.updateBlock(b.id, { fontWeight: v }))),
      row('Padding X', numberInput(b.paddingX || 24, v => State.updateBlock(b.id, { paddingX: Number(v) || 24 }), 0, 100)),
      row('Padding Y', numberInput(b.paddingY || 12, v => State.updateBlock(b.id, { paddingY: Number(v) || 12 }), 0, 60)),
      row('Border radius', numberInput(b.borderRadius || 0, v => State.updateBlock(b.id, { borderRadius: Number(v) || 0 }), 0, 50)),
      row('Border width', numberInput(b.borderWidth || 0, v => State.updateBlock(b.id, { borderWidth: Number(v) || 0 }), 0, 10)),
      row('Border color', colorInput(b.borderColor, v => State.updateBlock(b.id, { borderColor: v }), false)),
      row('Alignment', segmented(b.align || 'center', ['left', 'center', 'right'].map(a => ({ value: a, label: a })),
        v => State.updateBlock(b.id, { align: v }))),
      rowFull(checkbox(b.fullWidth, v => State.updateBlock(b.id, { fullWidth: v }), 'Full width'))
    ]);
  });

  setProps('divider', (b) => {
    return group('Divider', [
      row('Color', colorInput(b.color, v => State.updateBlock(b.id, { color: v }), false)),
      row('Thickness', numberInput(b.thickness || 1, v => State.updateBlock(b.id, { thickness: Number(v) || 1 }), 1, 20)),
      row('Style', selectInput(b.style || 'solid', ['solid', 'dashed', 'dotted', 'double'], v => State.updateBlock(b.id, { style: v }))),
      row('Width (%)', numberInput(b.widthPct || 100, v => State.updateBlock(b.id, { widthPct: Number(v) || 100 }), 10, 100, 5)),
      row('Alignment', segmented(b.align || 'center', ['left', 'center', 'right'].map(a => ({ value: a, label: a })),
        v => State.updateBlock(b.id, { align: v })))
    ]);
  });

  setProps('spacer', (b) => {
    return group('Spacer', [
      row('Height (px)', numberInput(b.height || 24, v => State.updateBlock(b.id, { height: Number(v) || 24 }), 1, 400))
    ]);
  });

  setProps('html', (b) => {
    return group('HTML code', [
      rowFull(U.el('textarea', { oninput: (e) => State.updateBlock(b.id, { code: e.target.value }) }, [b.code || '']))
    ]);
  });

  setProps('social', (b) => {
    const lib = Blocks.get('social').SOCIAL_LIBRARY;
    return group('Social', [
      rowFull(U.el('div', {}, [
        U.el('div', { class: 'muted', style: { marginBottom: '6px' } }, ['Icons:']),
        socialList(b, lib)
      ])),
      row('Icon size', numberInput(b.iconSize || 32, v => State.updateBlock(b.id, { iconSize: Number(v) || 32 }), 16, 96)),
      row('Gap', numberInput(b.gap || 8, v => State.updateBlock(b.id, { gap: Number(v) || 8 }), 0, 40)),
      row('Alignment', segmented(b.align || 'center', ['left', 'center', 'right'].map(a => ({ value: a, label: a })),
        v => State.updateBlock(b.id, { align: v })))
    ]);
  });
  function socialList(b, lib) {
    const wrap = U.el('div', { class: 'list-editor' });
    b.items.forEach((it, i) => {
      const r = U.el('div', { class: 'list-row' });
      r.appendChild(U.el('span', { class: 'grip' }, ['⋮⋮']));
      r.appendChild(selectInput(it.icon, Object.keys(lib).map(k => ({ value: k, label: lib[k].label })),
        v => { it.icon = v; State.updateBlock(b.id, { items: b.items.slice() }); }));
      r.appendChild(U.el('input', { type: 'text', placeholder: 'URL', value: it.href || '',
        oninput: (e) => { it.href = e.target.value; State.updateBlock(b.id, { items: b.items.slice() }); } }));
      r.appendChild(U.el('button', { class: 'rm', onclick: () => {
        const items = b.items.slice(); items.splice(i, 1); State.updateBlock(b.id, { items });
      } }, ['×']));
      wrap.appendChild(r);
    });
    wrap.appendChild(U.el('button', { class: 'btn secondary', onclick: () => {
      const items = b.items.slice();
      items.push({ icon: 'web', href: 'https://' });
      State.updateBlock(b.id, { items });
    } }, ['+ Add icon']));
    return wrap;
  }

  setProps('menu', (b) => {
    return group('Menu', [
      rowFull(listEditor(b.items.slice(), items => State.updateBlock(b.id, { items: items.slice() }), ['label', 'href'])),
      row('Color', colorInput(b.color, v => State.updateBlock(b.id, { color: v }), false)),
      row('Font family', selectInput(b.fontFamily || '', fontOptions(), v => State.updateBlock(b.id, { fontFamily: v }))),
      row('Font size', numberInput(b.fontSize || 14, v => State.updateBlock(b.id, { fontSize: Number(v) || 14 }), 8, 48)),
      row('Weight', selectInput(b.fontWeight || '500', [
        { value: '400', label: 'Normal' }, { value: '500', label: 'Medium' },
        { value: '600', label: 'Semibold' }, { value: '700', label: 'Bold' }
      ], v => State.updateBlock(b.id, { fontWeight: v }))),
      row('Spacing', numberInput(b.spacing || 12, v => State.updateBlock(b.id, { spacing: Number(v) || 12 }), 0, 60)),
      row('Separator', input(b.separator || '', v => State.updateBlock(b.id, { separator: v }), { placeholder: '|, •, /, ...' })),
      row('Alignment', segmented(b.align || 'center', ['left', 'center', 'right'].map(a => ({ value: a, label: a })),
        v => State.updateBlock(b.id, { align: v })))
    ]);
  });

  setProps('video', (b) => {
    return group('Video', [
      row('Thumbnail URL', input(b.thumbnail, v => State.updateBlock(b.id, { thumbnail: v }))),
      U.el('div', { class: 'prop full' }, [
        U.el('button', { class: 'btn secondary btn-block', onclick: () => uploadImage(b) }, ['Upload thumbnail'])
      ]),
      row('Video URL', input(b.href, v => State.updateBlock(b.id, { href: v }))),
      row('Width (%)', numberInput(b.widthPct || 100, v => State.updateBlock(b.id, { widthPct: Number(v) || 100 }), 10, 100, 5)),
      row('Alignment', segmented(b.align || 'center', ['left', 'center', 'right'].map(a => ({ value: a, label: a })),
        v => State.updateBlock(b.id, { align: v }))),
      rowFull(checkbox(b.showPlay !== false, v => State.updateBlock(b.id, { showPlay: v }), 'Show play overlay'))
    ]);
  });

  setProps('icons', (b) => {
    return group('Icons', [
      rowFull(iconsList(b)),
      row('Icon size', numberInput(b.iconSize || 48, v => State.updateBlock(b.id, { iconSize: Number(v) || 48 }), 16, 128)),
      row('Gap', numberInput(b.gap || 16, v => State.updateBlock(b.id, { gap: Number(v) || 16 }), 0, 60)),
      row('Label color', colorInput(b.labelColor, v => State.updateBlock(b.id, { labelColor: v }), false)),
      row('Label size', numberInput(b.labelSize || 13, v => State.updateBlock(b.id, { labelSize: Number(v) || 13 }), 8, 24)),
      row('Alignment', segmented(b.align || 'center', ['left', 'center', 'right'].map(a => ({ value: a, label: a })),
        v => State.updateBlock(b.id, { align: v })))
    ]);
  });
  function iconsList(b) {
    const wrap = U.el('div', { class: 'list-editor' });
    b.items.forEach((it, i) => {
      const r = U.el('div', { class: 'list-row', style: { gridTemplateColumns: '26px 1fr 1fr 26px' } });
      r.appendChild(U.el('span', { class: 'grip' }, ['⋮⋮']));
      r.appendChild(U.el('input', { type: 'text', placeholder: 'Label', value: it.label || '',
        oninput: (e) => { it.label = e.target.value; State.updateBlock(b.id, { items: b.items.slice() }); } }));
      r.appendChild(U.el('input', { type: 'text', placeholder: 'Link (optional)', value: it.href || '',
        oninput: (e) => { it.href = e.target.value; State.updateBlock(b.id, { items: b.items.slice() }); } }));
      r.appendChild(U.el('button', { class: 'rm', onclick: () => {
        const items = b.items.slice(); items.splice(i, 1); State.updateBlock(b.id, { items });
      } }, ['×']));
      const upload = U.el('div', { class: 'prop full' }, [
        U.el('button', { class: 'btn secondary btn-block', onclick: () => {
          const inp = document.createElement('input');
          inp.type = 'file'; inp.accept = 'image/*';
          inp.onchange = () => {
            const f = inp.files[0]; if (!f) return;
            const reader = new FileReader();
            reader.onload = () => { it.src = reader.result; State.updateBlock(b.id, { items: b.items.slice() }); };
            reader.readAsDataURL(f);
          };
          inp.click();
        } }, ['Upload icon ' + (i + 1)])
      ]);
      const wrap2 = U.el('div', {});
      wrap2.appendChild(r);
      wrap2.appendChild(upload);
      wrap.appendChild(wrap2);
    });
    wrap.appendChild(U.el('button', { class: 'btn secondary', onclick: () => {
      const items = b.items.slice();
      const url = 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 48 48"><circle cx="24" cy="24" r="22" fill="#888"/></svg>');
      items.push({ src: url, label: 'New', href: '' });
      State.updateBlock(b.id, { items });
    } }, ['+ Add icon']));
    return wrap;
  }

  function fontOptions() {
    return [
      { value: '', label: 'Default' },
      { value: 'Arial, Helvetica, sans-serif', label: 'Arial' },
      { value: '"Helvetica Neue", Helvetica, Arial, sans-serif', label: 'Helvetica' },
      { value: 'Georgia, serif', label: 'Georgia' },
      { value: '"Times New Roman", Times, serif', label: 'Times New Roman' },
      { value: '"Courier New", Courier, monospace', label: 'Courier New' },
      { value: 'Verdana, Geneva, sans-serif', label: 'Verdana' },
      { value: 'Tahoma, Geneva, sans-serif', label: 'Tahoma' },
      { value: '"Trebuchet MS", sans-serif', label: 'Trebuchet MS' },
      { value: '"Lucida Console", Monaco, monospace', label: 'Lucida Console' }
    ];
  }

  window.BFProperties = Properties;
})();
