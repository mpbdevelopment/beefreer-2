/* BeeFreer - app entry */
(function () {
  'use strict';
  const U = window.BFUtils;
  const State = window.BFState;
  const Render = window.BFRender;
  const Inline = window.BFInline;
  const Properties = window.BFProperties;
  const DD = window.BFDD;
  const Storage = window.BFStorage;
  const Templates = window.BFTemplates;
  const Toolbar = window.BFToolbar;
  const Blocks = window.BFBlocks;

  function init() {
    // Build sidebars
    buildContentSidebar();
    buildRowsSidebar();
    buildSettingsSidebar();
    bindSidebarTabs();

    // Init modules
    Render.init(document.getElementById('canvas'));
    Inline.init();
    Properties.init();
    DD.init();
    Toolbar.init();

    // Restore previous or load default
    const saved = Storage.loadAutoSave();
    const doc = (saved && saved.rows) ? saved : Templates.defaultTemplate();
    State.setDoc(doc);

    // Autosave on doc changes (debounced)
    const autosave = U.debounce(() => Storage.autoSave(State.doc), 500);
    State.on((doc, sel, info) => { if (info && info.doc) autosave(); });
  }

  function buildContentSidebar() {
    const panel = document.getElementById('panel-content');
    panel.appendChild(U.el('div', { class: 'section-title' }, ['Content blocks']));
    const grid = U.el('div', { class: 'block-grid' });
    Blocks.list().forEach(def => {
      grid.appendChild(U.el('div', {
        class: 'block-tile',
        dataset: { blockType: def.type, blockLabel: def.label },
        title: 'Drag to add ' + def.label
      }, [
        U.el('div', { class: 'icon', html: def.icon || '' }),
        U.el('div', { class: 'label' }, [def.label])
      ]));
    });
    panel.appendChild(grid);
    panel.appendChild(U.el('div', { class: 'section-title', style: { marginTop:'16px' } }, ['Tip']));
    panel.appendChild(U.el('div', { class: 'muted' }, [
      'Drag any block into a column. Click a block to edit; select text to format individual lines.'
    ]));
  }

  function buildRowsSidebar() {
    const panel = document.getElementById('panel-rows');
    panel.appendChild(U.el('div', { class: 'section-title' }, ['Row layouts']));
    const layouts = [
      { layout: [100], label: '1 column' },
      { layout: [50, 50], label: '2 equal columns' },
      { layout: [33, 33, 34], label: '3 equal columns' },
      { layout: [25, 25, 25, 25], label: '4 equal columns' },
      { layout: [33, 67], label: '1:2' },
      { layout: [67, 33], label: '2:1' },
      { layout: [25, 75], label: '1:3' },
      { layout: [75, 25], label: '3:1' },
      { layout: [25, 50, 25], label: '1:2:1' }
    ];
    layouts.forEach(({ layout, label }) => {
      const t = U.el('div', { class: 'row-tile', dataset: { layout: layout.join(',') } });
      t.appendChild(U.el('div', { class: 'row-label' }, [label]));
      const prev = U.el('div', { class: 'row-preview' });
      layout.forEach(w => prev.appendChild(U.el('span', { style: { flex: w + ' 0 0' } })));
      t.appendChild(prev);
      panel.appendChild(t);
    });
  }

  function buildSettingsSidebar() {
    const panel = document.getElementById('panel-settings');
    panel.appendChild(U.el('div', { class: 'section-title' }, ['Editor settings']));
    panel.appendChild(U.el('div', { class: 'muted' }, [
      'Click anywhere outside the email or hit Esc to view email-wide settings in the right panel.'
    ]));
    panel.appendChild(U.el('div', { class: 'spacer-y-8' }));
    const list = U.el('ul', { style: { paddingLeft:'16px', color:'var(--text-muted)', fontSize:'13px', lineHeight:'1.6' } }, [
      U.el('li', {}, ['Drag content blocks from the Content tab.']),
      U.el('li', {}, ['Drop new rows or move rows from the Rows tab.']),
      U.el('li', {}, ['Click a block to select; use the right panel to format.']),
      U.el('li', {}, ['Select text inside a block for line-by-line formatting.']),
      U.el('li', {}, [U.el('span', { class: 'kbd' }, ['Ctrl+Z']), ' undo · ', U.el('span', { class: 'kbd' }, ['Ctrl+Y']), ' redo · ', U.el('span', { class: 'kbd' }, ['Ctrl+S']), ' save'])
    ]);
    panel.appendChild(list);
  }

  function bindSidebarTabs() {
    const tabs = document.querySelectorAll('.sidebar.left .tab');
    tabs.forEach(t => {
      t.addEventListener('click', () => {
        tabs.forEach(x => x.classList.remove('active'));
        t.classList.add('active');
        document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
        const which = t.dataset.tab;
        document.getElementById('panel-' + which).classList.add('active');
      });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
