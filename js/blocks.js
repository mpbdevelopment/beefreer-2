/* BeeFreer - block registry: defaults, canvas render, export render */
(function () {
  'use strict';
  const U = window.BFUtils;

  // Inline SVG icons (24x24 viewBox)
  const ICON = {
    text: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M5 4h14v3h-2V6h-4v12h2v2H9v-2h2V6H7v1H5z"/></svg>',
    heading: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M5 4h2v7h6V4h2v16h-2v-7H7v7H5z"/></svg>',
    image: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M4 5h16v14H4zm2 2v8.5L9 13l3 3 3-3 4 4V7zm2 2.5a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3z"/></svg>',
    button: '<svg viewBox="0 0 24 24"><rect x="4" y="8" width="16" height="8" rx="4" fill="currentColor"/></svg>',
    divider: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M3 11h18v2H3z"/></svg>',
    spacer: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M5 4h14v2H5zm0 14h14v2H5zM11 8h2v8h-2z"/></svg>',
    html: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="m9 8-5 4 5 4 1.4-1.4L7 12l3.4-2.6zm6 0-1.4 1.4L17 12l-3.4 2.6L15 16l5-4z"/></svg>',
    social: '<svg viewBox="0 0 24 24"><circle cx="6" cy="12" r="3" fill="currentColor"/><circle cx="18" cy="6" r="3" fill="currentColor"/><circle cx="18" cy="18" r="3" fill="currentColor"/><path stroke="currentColor" stroke-width="1.5" fill="none" d="M8 11l8-4M8 13l8 4"/></svg>',
    menu: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M3 6h18v2H3zm0 5h18v2H3zm0 5h18v2H3z"/></svg>',
    video: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M4 5h16v14H4zm6 3v8l6-4z"/></svg>',
    icons: '<svg viewBox="0 0 24 24"><circle cx="6" cy="8" r="3" fill="currentColor"/><circle cx="18" cy="8" r="3" fill="currentColor"/><circle cx="12" cy="16" r="3" fill="currentColor"/></svg>'
  };

  function box(b) {
    // returns CSS for a wrapping container's outer styles (padding/bg/align)
    const p = b.padding || { top: 10, right: 10, bottom: 10, left: 10 };
    const styles = {};
    styles.padding = `${p.top || 0}px ${p.right || 0}px ${p.bottom || 0}px ${p.left || 0}px`;
    if (b.backgroundColor && b.backgroundColor !== 'transparent') styles.background = b.backgroundColor;
    return styles;
  }
  function styleString(obj) {
    return Object.entries(obj).filter(([_, v]) => v != null && v !== '').map(([k, v]) => {
      const ck = k.replace(/[A-Z]/g, m => '-' + m.toLowerCase());
      return ck + ':' + v;
    }).join(';');
  }

  const Blocks = {
    ICON,
    types: {},

    register(def) { this.types[def.type] = def; },
    get(type) { return this.types[type]; },
    list() { return Object.values(this.types).filter(t => !t.hidden); },

    /* Render block onto editing canvas (DOM element). */
    renderCanvas(block, ctx) {
      const def = this.get(block.type);
      if (!def) return U.el('div', { class: 'bf-block bf-unknown' }, [`Unknown block: ${block.type}`]);
      const wrap = U.el('div', {
        class: 'bf-block selectable block',
        dataset: { blockId: block.id, blockType: block.type }
      });
      const inner = def.render(block, ctx);
      // outer padding/bg
      const styles = box(block);
      Object.assign(wrap.style, styles);
      wrap.appendChild(inner);
      return wrap;
    },

    /* Render block as email-safe HTML string */
    renderEmail(block, ctx) {
      const def = this.get(block.type);
      if (!def || !def.email) return '';
      const p = block.padding || { top: 0, right: 0, bottom: 0, left: 0 };
      const bg = block.backgroundColor && block.backgroundColor !== 'transparent' ? block.backgroundColor : '';
      const tdStyle = `padding:${p.top||0}px ${p.right||0}px ${p.bottom||0}px ${p.left||0}px;` + (bg ? `background-color:${bg};` : '');
      const inner = def.email(block, ctx);
      return `<table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="border-collapse:collapse;">
  <tr><td style="${tdStyle}">${inner}</td></tr>
</table>`;
    }
  };

  /* ---------- Block: Text ---------- */
  Blocks.register({
    type: 'text',
    label: 'Text',
    icon: ICON.text,
    defaults() {
      return {
        id: U.uid('blk'),
        type: 'text',
        html: '<p>Click to edit text. Select text to format. You can change <strong>this line\'s</strong> alignment or formatting independently from the rest of the block.</p>',
        color: '',
        fontFamily: '',
        fontSize: 14,
        lineHeight: 1.5,
        align: 'left',
        linkColor: '',
        padding: U.paddingObj(10, 10, 10, 10),
        backgroundColor: 'transparent'
      };
    },
    render(b) {
      const style = {
        color: b.color || 'inherit',
        fontFamily: b.fontFamily || 'inherit',
        fontSize: (b.fontSize || 14) + 'px',
        lineHeight: b.lineHeight || 1.5,
        textAlign: b.align || 'left',
        '--bf-link-color': b.linkColor || ''
      };
      const ed = U.el('div', {
        class: 'bf-text bf-text-editable',
        contenteditable: 'true',
        spellcheck: 'true',
        style,
        html: b.html || '<p></p>',
        dataset: { editable: 'text' }
      });
      return ed;
    },
    email(b) {
      const fontFamily = b.fontFamily || 'Arial, Helvetica, sans-serif';
      const color = b.color || '#333333';
      const fontSize = (b.fontSize || 14) + 'px';
      const lineHeight = b.lineHeight || 1.5;
      const align = b.align || 'left';
      const html = (b.html || '').trim() || '<p></p>';
      return `<div style="font-family:${fontFamily};color:${color};font-size:${fontSize};line-height:${lineHeight};text-align:${align};">${html}</div>`;
    }
  });

  /* ---------- Block: Heading ---------- */
  Blocks.register({
    type: 'heading',
    label: 'Heading',
    icon: ICON.heading,
    defaults() {
      return {
        id: U.uid('blk'),
        type: 'heading',
        level: 'h2',
        html: 'Your heading here',
        color: '#111111',
        fontFamily: '',
        fontSize: 28,
        lineHeight: 1.2,
        fontWeight: '700',
        align: 'left',
        padding: U.paddingObj(10, 10, 10, 10),
        backgroundColor: 'transparent'
      };
    },
    render(b) {
      const style = {
        color: b.color || 'inherit',
        fontFamily: b.fontFamily || 'inherit',
        fontSize: (b.fontSize || 28) + 'px',
        lineHeight: b.lineHeight || 1.2,
        textAlign: b.align || 'left',
        fontWeight: b.fontWeight || '700',
        margin: 0
      };
      const ed = U.el(b.level || 'h2', {
        class: 'bf-heading bf-text-editable',
        contenteditable: 'true',
        spellcheck: 'true',
        style,
        html: b.html || '',
        dataset: { editable: 'heading' }
      });
      return ed;
    },
    email(b) {
      const tag = b.level || 'h2';
      const fontFamily = b.fontFamily || 'Arial, Helvetica, sans-serif';
      const color = b.color || '#111111';
      const fontSize = (b.fontSize || 28) + 'px';
      const lineHeight = b.lineHeight || 1.2;
      const fontWeight = b.fontWeight || '700';
      const align = b.align || 'left';
      return `<${tag} style="margin:0;font-family:${fontFamily};color:${color};font-size:${fontSize};line-height:${lineHeight};font-weight:${fontWeight};text-align:${align};">${b.html || ''}</${tag}>`;
    }
  });

  /* ---------- Block: Image ---------- */
  Blocks.register({
    type: 'image',
    label: 'Image',
    icon: ICON.image,
    defaults() {
      return {
        id: U.uid('blk'),
        type: 'image',
        src: 'https://via.placeholder.com/600x300?text=Image',
        alt: '',
        href: '',
        widthPct: 100,
        align: 'center',
        padding: U.paddingObj(10, 10, 10, 10),
        backgroundColor: 'transparent'
      };
    },
    render(b) {
      const wrap = U.el('div', {
        class: 'bf-image-wrap',
        style: { textAlign: b.align || 'center' }
      });
      const img = U.el('img', {
        class: 'bf-image',
        src: U.sanitizeUrl(b.src),
        alt: b.alt || '',
        style: { width: (b.widthPct || 100) + '%', maxWidth: '100%', height: 'auto', display: 'inline-block' },
        draggable: 'false'
      });
      if (b.href) {
        const a = U.el('a', { href: '#', onclick: (e) => e.preventDefault() }, [img]);
        wrap.appendChild(a);
      } else {
        wrap.appendChild(img);
      }
      return wrap;
    },
    email(b) {
      const align = b.align || 'center';
      const width = b.widthPct || 100;
      const src = U.sanitizeUrl(b.src);
      const alt = U.escapeAttr(b.alt || '');
      const href = U.sanitizeUrl(b.href);
      const img = `<img src="${U.escapeAttr(src)}" alt="${alt}" width="${width}%" style="display:block;border:0;outline:none;text-decoration:none;width:${width}%;max-width:100%;height:auto;" />`;
      const linked = href ? `<a href="${U.escapeAttr(href)}" target="_blank" rel="noopener" style="text-decoration:none;">${img}</a>` : img;
      return `<div style="text-align:${align};line-height:0;">${linked}</div>`;
    }
  });

  /* ---------- Block: Button ---------- */
  Blocks.register({
    type: 'button',
    label: 'Button',
    icon: ICON.button,
    defaults() {
      return {
        id: U.uid('blk'),
        type: 'button',
        text: 'Click Me',
        href: 'https://example.com',
        align: 'center',
        bgColor: '#1a73e8',
        color: '#ffffff',
        fontFamily: '',
        fontSize: 16,
        fontWeight: '600',
        paddingX: 24,
        paddingY: 12,
        borderRadius: 6,
        border: 'none',
        borderColor: '#1a73e8',
        borderWidth: 0,
        fullWidth: false,
        padding: U.paddingObj(10, 10, 10, 10),
        backgroundColor: 'transparent'
      };
    },
    render(b) {
      const wrap = U.el('div', {
        class: 'bf-button-wrap',
        style: { textAlign: b.align || 'center' }
      });
      const btn = U.el('a', {
        class: 'bf-button' + (b.fullWidth ? ' full' : ''),
        href: '#',
        onclick: (e) => e.preventDefault(),
        style: {
          background: b.bgColor || '#1a73e8',
          color: b.color || '#ffffff',
          fontFamily: b.fontFamily || 'inherit',
          fontSize: (b.fontSize || 16) + 'px',
          fontWeight: b.fontWeight || '600',
          padding: `${b.paddingY || 12}px ${b.paddingX || 24}px`,
          borderRadius: (b.borderRadius || 0) + 'px',
          border: (b.borderWidth ? `${b.borderWidth}px solid ${b.borderColor || b.bgColor}` : '0'),
          textDecoration: 'none'
        }
      }, [
        U.el('span', {
          contenteditable: 'true',
          spellcheck: 'true',
          style: { outline: 'none', display: 'inline-block', minWidth: '20px' },
          dataset: { editable: 'button' }
        }, [b.text || 'Button'])
      ]);
      wrap.appendChild(btn);
      return wrap;
    },
    email(b) {
      const align = b.align || 'center';
      const href = U.sanitizeUrl(b.href);
      const bg = b.bgColor || '#1a73e8';
      const color = b.color || '#ffffff';
      const fontFamily = b.fontFamily || 'Arial, Helvetica, sans-serif';
      const fontSize = (b.fontSize || 16) + 'px';
      const fontWeight = b.fontWeight || '600';
      const py = b.paddingY || 12;
      const px = b.paddingX || 24;
      const radius = (b.borderRadius || 0) + 'px';
      const border = b.borderWidth ? `${b.borderWidth}px solid ${b.borderColor || bg}` : '0';
      const fullWidth = !!b.fullWidth;
      const text = U.escapeHtml(b.text || 'Button');
      const widthAttr = fullWidth ? 'width="100%"' : '';
      const widthStyle = fullWidth ? 'width:100%;' : '';
      const td = `<td align="center" bgcolor="${bg}" style="border-radius:${radius};${widthStyle}">
        <a href="${U.escapeAttr(href)}" target="_blank" rel="noopener" style="display:inline-block;${fullWidth ? 'width:100%;box-sizing:border-box;' : ''}background-color:${bg};color:${color};font-family:${fontFamily};font-size:${fontSize};font-weight:${fontWeight};text-decoration:none;padding:${py}px ${px}px;border-radius:${radius};border:${border};">${text}</a>
      </td>`;
      return `<table role="presentation" border="0" cellpadding="0" cellspacing="0" align="${align}" style="margin:0 ${align === 'center' ? 'auto' : align === 'right' ? '0 0 auto' : '0'};${widthStyle}" ${widthAttr}>
        <tr>${td}</tr>
      </table>`;
    }
  });

  /* ---------- Block: Divider ---------- */
  Blocks.register({
    type: 'divider',
    label: 'Divider',
    icon: ICON.divider,
    defaults() {
      return {
        id: U.uid('blk'),
        type: 'divider',
        color: '#dddddd',
        thickness: 1,
        style: 'solid',
        widthPct: 100,
        align: 'center',
        padding: U.paddingObj(10, 10, 10, 10),
        backgroundColor: 'transparent'
      };
    },
    render(b) {
      const wrap = U.el('div', {
        class: 'bf-divider-wrap',
        style: { textAlign: b.align || 'center', lineHeight: 0 }
      });
      const inner = U.el('div', {
        style: {
          display: 'inline-block',
          width: (b.widthPct || 100) + '%',
          borderTop: `${b.thickness || 1}px ${b.style || 'solid'} ${b.color || '#dddddd'}`,
          fontSize: 0,
          lineHeight: 0
        }
      }, ['']);
      wrap.appendChild(inner);
      return wrap;
    },
    email(b) {
      const color = b.color || '#dddddd';
      const thickness = b.thickness || 1;
      const style = b.style || 'solid';
      const width = b.widthPct || 100;
      const align = b.align || 'center';
      return `<table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%"><tr><td align="${align}" style="font-size:0;line-height:0;">
        <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="${width}%" style="border-collapse:collapse;width:${width}%;">
          <tr><td style="border-top:${thickness}px ${style} ${color};font-size:0;line-height:0;">&nbsp;</td></tr>
        </table>
      </td></tr></table>`;
    }
  });

  /* ---------- Block: Spacer ---------- */
  Blocks.register({
    type: 'spacer',
    label: 'Spacer',
    icon: ICON.spacer,
    defaults() {
      return {
        id: U.uid('blk'),
        type: 'spacer',
        height: 24,
        padding: U.paddingObj(0, 0, 0, 0),
        backgroundColor: 'transparent'
      };
    },
    render(b) {
      return U.el('div', { class: 'bf-spacer', style: { height: (b.height || 24) + 'px', lineHeight: 0, fontSize: 0 } }, [' ']);
    },
    email(b) {
      const h = b.height || 24;
      return `<div style="height:${h}px;line-height:${h}px;font-size:1px;mso-line-height-rule:exactly;">&nbsp;</div>`;
    }
  });

  /* ---------- Block: HTML ---------- */
  Blocks.register({
    type: 'html',
    label: 'HTML',
    icon: ICON.html,
    defaults() {
      return {
        id: U.uid('blk'),
        type: 'html',
        code: '<p style="text-align:center;color:#666">Custom HTML block. Edit in the right panel.</p>',
        padding: U.paddingObj(10, 10, 10, 10),
        backgroundColor: 'transparent'
      };
    },
    render(b) {
      const w = U.el('div', { class: 'bf-html-raw' });
      w.innerHTML = b.code || '';
      return w;
    },
    email(b) {
      return b.code || '';
    }
  });

  /* ---------- Block: Social ---------- */
  const SOCIAL_LIBRARY = {
    facebook: { color: '#1877F2', label: 'Facebook' },
    twitter:  { color: '#1DA1F2', label: 'Twitter' },
    instagram:{ color: '#E4405F', label: 'Instagram' },
    linkedin: { color: '#0A66C2', label: 'LinkedIn' },
    youtube:  { color: '#FF0000', label: 'YouTube' },
    tiktok:   { color: '#000000', label: 'TikTok' },
    pinterest:{ color: '#E60023', label: 'Pinterest' },
    github:   { color: '#181717', label: 'GitHub' },
    email:    { color: '#666666', label: 'Email' },
    web:      { color: '#666666', label: 'Website' }
  };
  function socialIconSrc(key, size) {
    const s = SOCIAL_LIBRARY[key] || SOCIAL_LIBRARY.web;
    const letter = (s.label[0] || '?').toUpperCase();
    const sz = size || 32;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${sz}" height="${sz}" viewBox="0 0 32 32"><circle cx="16" cy="16" r="16" fill="${s.color}"/><text x="16" y="21" font-family="Arial, Helvetica, sans-serif" font-size="16" font-weight="700" fill="#ffffff" text-anchor="middle">${letter}</text></svg>`;
    return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
  }
  Blocks.register({
    type: 'social',
    label: 'Social',
    icon: ICON.social,
    SOCIAL_LIBRARY,
    socialIconSrc,
    defaults() {
      return {
        id: U.uid('blk'),
        type: 'social',
        items: [
          { icon: 'facebook', href: 'https://facebook.com' },
          { icon: 'twitter', href: 'https://twitter.com' },
          { icon: 'instagram', href: 'https://instagram.com' },
          { icon: 'linkedin', href: 'https://linkedin.com' }
        ],
        iconSize: 32,
        gap: 8,
        align: 'center',
        padding: U.paddingObj(10, 10, 10, 10),
        backgroundColor: 'transparent'
      };
    },
    render(b) {
      const wrap = U.el('div', {
        class: 'bf-social',
        style: { justifyContent: b.align === 'left' ? 'flex-start' : b.align === 'right' ? 'flex-end' : 'center', gap: (b.gap || 8) + 'px' }
      });
      (b.items || []).forEach(it => {
        const a = U.el('a', { href: '#', onclick: (e) => e.preventDefault(), style: { display: 'inline-flex' } }, [
          U.el('img', { src: socialIconSrc(it.icon, b.iconSize), alt: (SOCIAL_LIBRARY[it.icon]?.label || it.icon), width: b.iconSize, height: b.iconSize, draggable: 'false' })
        ]);
        wrap.appendChild(a);
      });
      return wrap;
    },
    email(b) {
      const align = b.align || 'center';
      const gap = b.gap || 8;
      const size = b.iconSize || 32;
      const items = (b.items || []).map((it) => {
        const meta = SOCIAL_LIBRARY[it.icon] || SOCIAL_LIBRARY.web;
        const src = socialIconSrc(it.icon, size);
        return `<td style="padding:0 ${gap/2}px;"><a href="${U.escapeAttr(U.sanitizeUrl(it.href))}" target="_blank" rel="noopener" style="text-decoration:none;display:inline-block;"><img src="${U.escapeAttr(src)}" width="${size}" height="${size}" alt="${U.escapeAttr(meta.label)}" style="display:block;border:0;width:${size}px;height:${size}px;" /></a></td>`;
      }).join('');
      return `<table role="presentation" border="0" cellpadding="0" cellspacing="0" align="${align}" style="margin:0 ${align === 'center' ? 'auto' : align === 'right' ? '0 0 auto' : '0'};"><tr>${items}</tr></table>`;
    }
  });

  /* ---------- Block: Menu ---------- */
  Blocks.register({
    type: 'menu',
    label: 'Menu',
    icon: ICON.menu,
    defaults() {
      return {
        id: U.uid('blk'),
        type: 'menu',
        items: [
          { label: 'Home', href: '#' },
          { label: 'Shop', href: '#' },
          { label: 'About', href: '#' },
          { label: 'Contact', href: '#' }
        ],
        color: '#1a73e8',
        fontFamily: '',
        fontSize: 14,
        fontWeight: '500',
        align: 'center',
        separator: '|',
        spacing: 12,
        padding: U.paddingObj(10, 10, 10, 10),
        backgroundColor: 'transparent'
      };
    },
    render(b) {
      const justify = b.align === 'left' ? 'flex-start' : b.align === 'right' ? 'flex-end' : 'center';
      const wrap = U.el('div', {
        class: 'bf-menu',
        style: { justifyContent: justify, gap: (b.spacing || 12) + 'px',
          fontFamily: b.fontFamily || 'inherit', fontSize: (b.fontSize || 14) + 'px',
          color: b.color || 'inherit', fontWeight: b.fontWeight || '500' }
      });
      (b.items || []).forEach((it, i) => {
        const a = U.el('a', { href: '#', onclick: (e) => e.preventDefault(),
          style: { color: b.color || 'inherit', textDecoration: 'none' } }, [it.label || '']);
        wrap.appendChild(a);
        if (b.separator && i < b.items.length - 1) {
          wrap.appendChild(U.el('span', { class: 'sep' }, [b.separator]));
        }
      });
      return wrap;
    },
    email(b) {
      const align = b.align || 'center';
      const spacing = b.spacing || 12;
      const sep = b.separator || '';
      const items = (b.items || []);
      const cells = [];
      items.forEach((it, i) => {
        cells.push(`<td style="padding:0 ${spacing/2}px;font-family:${b.fontFamily || 'Arial, Helvetica, sans-serif'};font-size:${(b.fontSize||14)}px;color:${b.color || '#1a73e8'};font-weight:${b.fontWeight || '500'};"><a href="${U.escapeAttr(U.sanitizeUrl(it.href))}" target="_blank" rel="noopener" style="color:${b.color || '#1a73e8'};text-decoration:none;">${U.escapeHtml(it.label || '')}</a></td>`);
        if (sep && i < items.length - 1) {
          cells.push(`<td style="font-family:${b.fontFamily || 'Arial, Helvetica, sans-serif'};font-size:${(b.fontSize||14)}px;color:${b.color || '#1a73e8'};opacity:.5;">${U.escapeHtml(sep)}</td>`);
        }
      });
      return `<table role="presentation" border="0" cellpadding="0" cellspacing="0" align="${align}" style="margin:0 ${align === 'center' ? 'auto' : align === 'right' ? '0 0 auto' : '0'};"><tr>${cells.join('')}</tr></table>`;
    }
  });

  /* ---------- Block: Video (thumbnail + link) ---------- */
  Blocks.register({
    type: 'video',
    label: 'Video',
    icon: ICON.video,
    defaults() {
      return {
        id: U.uid('blk'),
        type: 'video',
        thumbnail: 'https://via.placeholder.com/600x340?text=Video',
        href: 'https://youtube.com',
        widthPct: 100,
        align: 'center',
        showPlay: true,
        padding: U.paddingObj(10, 10, 10, 10),
        backgroundColor: 'transparent'
      };
    },
    render(b) {
      const wrap = U.el('div', { class: 'bf-video', style: { textAlign: b.align || 'center' } });
      const a = U.el('a', { class: 'bf-video-wrap', href: '#', onclick: (e) => e.preventDefault(),
        style: { width: (b.widthPct || 100) + '%', display: 'inline-block', position: 'relative' } });
      const img = U.el('img', { src: U.sanitizeUrl(b.thumbnail), alt: 'Play video',
        style: { display: 'block', width: '100%', height: 'auto' }, draggable: 'false' });
      a.appendChild(img);
      if (b.showPlay !== false) {
        const play = U.el('span', { class: 'bf-video-play',
          html: '<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="30" fill="rgba(0,0,0,.55)"/><polygon points="26,20 46,32 26,44" fill="#ffffff"/></svg>' });
        a.appendChild(play);
      }
      wrap.appendChild(a);
      return wrap;
    },
    email(b) {
      const align = b.align || 'center';
      const width = b.widthPct || 100;
      const href = U.sanitizeUrl(b.href);
      const src = U.sanitizeUrl(b.thumbnail);
      const playOverlay = b.showPlay !== false ? `<div style="position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);"><svg width="64" height="64" viewBox="0 0 64 64"><circle cx="32" cy="32" r="30" fill="rgba(0,0,0,.55)"/><polygon points="26,20 46,32 26,44" fill="#ffffff"/></svg></div>` : '';
      const inner = `<a href="${U.escapeAttr(href)}" target="_blank" rel="noopener" style="display:inline-block;position:relative;width:${width}%;text-decoration:none;">
        <img src="${U.escapeAttr(src)}" alt="Play video" style="display:block;width:100%;border:0;" />
        ${playOverlay}
      </a>`;
      return `<div style="text-align:${align};line-height:0;">${inner}</div>`;
    }
  });

  /* ---------- Block: Icons (icon + label) ---------- */
  Blocks.register({
    type: 'icons',
    label: 'Icons',
    icon: ICON.icons,
    defaults() {
      const iconUrl = (color, letter) => 'data:image/svg+xml;utf8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 48 48"><circle cx="24" cy="24" r="22" fill="${color}"/><text x="24" y="31" font-family="Arial, Helvetica, sans-serif" font-size="24" font-weight="700" fill="#fff" text-anchor="middle">${letter}</text></svg>`);
      return {
        id: U.uid('blk'),
        type: 'icons',
        items: [
          { src: iconUrl('#1a73e8', '1'), label: 'Feature one', href: '' },
          { src: iconUrl('#16a34a', '2'), label: 'Feature two', href: '' },
          { src: iconUrl('#e11d48', '3'), label: 'Feature three', href: '' }
        ],
        iconSize: 48,
        gap: 16,
        align: 'center',
        labelColor: '#333',
        labelSize: 13,
        padding: U.paddingObj(10, 10, 10, 10),
        backgroundColor: 'transparent'
      };
    },
    render(b) {
      const justify = b.align === 'left' ? 'flex-start' : b.align === 'right' ? 'flex-end' : 'center';
      const wrap = U.el('div', { class: 'bf-icons', style: { justifyContent: justify, gap: (b.gap || 16) + 'px' } });
      (b.items || []).forEach(it => {
        const item = U.el('div', { class: 'bf-icons-item' }, [
          U.el('img', { src: U.sanitizeUrl(it.src), alt: it.label || '', width: b.iconSize, height: b.iconSize, draggable: 'false' }),
          U.el('span', { class: 'lbl', style: { color: b.labelColor || '#333', fontSize: (b.labelSize || 13) + 'px' } }, [it.label || ''])
        ]);
        wrap.appendChild(item);
      });
      return wrap;
    },
    email(b) {
      const align = b.align || 'center';
      const gap = b.gap || 16;
      const size = b.iconSize || 48;
      const items = (b.items || []).map(it => {
        const a = it.href ? `<a href="${U.escapeAttr(U.sanitizeUrl(it.href))}" target="_blank" rel="noopener" style="text-decoration:none;color:${b.labelColor || '#333'};">` : '<span style="color:' + (b.labelColor || '#333') + ';">';
        const ac = it.href ? '</a>' : '</span>';
        return `<td align="center" style="padding:0 ${gap/2}px;font-family:Arial, Helvetica, sans-serif;font-size:${(b.labelSize||13)}px;color:${b.labelColor||'#333'};">
          ${a}<img src="${U.escapeAttr(it.src)}" width="${size}" height="${size}" alt="${U.escapeAttr(it.label||'')}" style="display:block;margin:0 auto 6px;border:0;width:${size}px;height:${size}px;" /><span>${U.escapeHtml(it.label||'')}</span>${ac}
        </td>`;
      }).join('');
      return `<table role="presentation" border="0" cellpadding="0" cellspacing="0" align="${align}" style="margin:0 ${align === 'center' ? 'auto' : align === 'right' ? '0 0 auto' : '0'};"><tr>${items}</tr></table>`;
    }
  });

  window.BFBlocks = Blocks;
})();
