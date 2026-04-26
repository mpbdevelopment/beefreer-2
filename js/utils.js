/* BeeFreer - utility helpers */
(function () {
  'use strict';

  const Utils = {
    uid(prefix = 'id') {
      return prefix + '_' + Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-3);
    },
    clone(value) {
      if (value === null || typeof value !== 'object') return value;
      if (typeof structuredClone === 'function') {
        try { return structuredClone(value); } catch (_) { /* fallthrough */ }
      }
      return JSON.parse(JSON.stringify(value));
    },
    escapeHtml(s) {
      if (s == null) return '';
      return String(s)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    },
    escapeAttr(s) { return Utils.escapeHtml(s); },
    sanitizeUrl(url) {
      if (!url) return '';
      const trimmed = String(url).trim();
      if (/^javascript:/i.test(trimmed)) return '';
      if (/^data:(?!image\/)/i.test(trimmed)) return '';
      return trimmed;
    },
    debounce(fn, ms = 250) {
      let t;
      return function (...args) {
        clearTimeout(t);
        t = setTimeout(() => fn.apply(this, args), ms);
      };
    },
    el(tag, attrs = {}, children = []) {
      const e = document.createElement(tag);
      for (const k in attrs) {
        if (k === 'class') e.className = attrs[k];
        else if (k === 'style' && typeof attrs[k] === 'object') Object.assign(e.style, attrs[k]);
        else if (k === 'dataset' && typeof attrs[k] === 'object') Object.assign(e.dataset, attrs[k]);
        else if (k.startsWith('on') && typeof attrs[k] === 'function') {
          e.addEventListener(k.slice(2).toLowerCase(), attrs[k]);
        } else if (k === 'html') {
          e.innerHTML = attrs[k];
        } else if (attrs[k] != null && attrs[k] !== false) {
          e.setAttribute(k, attrs[k] === true ? '' : attrs[k]);
        }
      }
      const append = (c) => {
        if (c == null || c === false) return;
        if (Array.isArray(c)) c.forEach(append);
        else if (typeof c === 'string' || typeof c === 'number') e.appendChild(document.createTextNode(String(c)));
        else e.appendChild(c);
      };
      append(children);
      return e;
    },
    cssPadding(p) {
      if (!p) return '0';
      return `${p.top || 0}px ${p.right || 0}px ${p.bottom || 0}px ${p.left || 0}px`;
    },
    paddingObj(t = 10, r = 10, b = 10, l = 10) {
      return { top: t, right: r, bottom: b, left: l };
    },
    download(filename, content, mime = 'text/html') {
      const blob = new Blob([content], { type: mime + ';charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      }, 0);
    },
    toast(msg, kind = '') {
      const root = document.getElementById('toast-root');
      if (!root) return;
      const t = Utils.el('div', { class: 'toast' + (kind ? ' ' + kind : '') }, [msg]);
      root.appendChild(t);
      setTimeout(() => {
        t.style.opacity = '0';
        t.style.transition = 'opacity .25s';
        setTimeout(() => t.remove(), 260);
      }, 1800);
    },
    confirm(message) {
      return new Promise((resolve) => {
        const root = document.getElementById('modal-root');
        const back = Utils.el('div', { class: 'modal-backdrop' });
        const m = Utils.el('div', { class: 'modal' }, [
          Utils.el('div', { class: 'modal-header' }, ['Confirm']),
          Utils.el('div', { class: 'modal-body' }, [message]),
          Utils.el('div', { class: 'modal-footer' }, [
            Utils.el('button', { class: 'btn secondary', onclick: () => { back.remove(); resolve(false); } }, ['Cancel']),
            Utils.el('button', { class: 'btn', onclick: () => { back.remove(); resolve(true); } }, ['OK'])
          ])
        ]);
        back.appendChild(m);
        root.appendChild(back);
      });
    },
    prompt(message, defaultValue = '', { multiline = false, title = 'Input' } = {}) {
      return new Promise((resolve) => {
        const root = document.getElementById('modal-root');
        const back = Utils.el('div', { class: 'modal-backdrop' });
        const input = multiline
          ? Utils.el('textarea', { style: { width: '100%', minHeight: '120px', padding: '8px', border: '1px solid #d1d5db', borderRadius: '6px' } }, [defaultValue])
          : Utils.el('input', { type: 'text', value: defaultValue, style: { width: '100%', padding: '8px', border: '1px solid #d1d5db', borderRadius: '6px' } });
        const m = Utils.el('div', { class: 'modal' }, [
          Utils.el('div', { class: 'modal-header' }, [title]),
          Utils.el('div', { class: 'modal-body' }, [
            Utils.el('div', { style: { marginBottom: '8px' } }, [message]),
            input
          ]),
          Utils.el('div', { class: 'modal-footer' }, [
            Utils.el('button', { class: 'btn secondary', onclick: () => { back.remove(); resolve(null); } }, ['Cancel']),
            Utils.el('button', { class: 'btn', onclick: () => { const v = input.value; back.remove(); resolve(v); } }, ['OK'])
          ])
        ]);
        back.appendChild(m);
        root.appendChild(back);
        setTimeout(() => { input.focus(); if (input.select) try { input.select(); } catch (_) {} }, 30);
        input.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' && !multiline) { e.preventDefault(); back.remove(); resolve(input.value); }
          if (e.key === 'Escape') { back.remove(); resolve(null); }
        });
      });
    },
    showModal(title, bodyEl, { okLabel = 'OK', onOk, cancelLabel = 'Cancel', wide = false } = {}) {
      return new Promise((resolve) => {
        const root = document.getElementById('modal-root');
        const back = Utils.el('div', { class: 'modal-backdrop' });
        const m = Utils.el('div', { class: 'modal', style: wide ? { maxWidth: '760px' } : {} }, [
          Utils.el('div', { class: 'modal-header' }, [title]),
          Utils.el('div', { class: 'modal-body' }, [bodyEl]),
          Utils.el('div', { class: 'modal-footer' }, [
            Utils.el('button', { class: 'btn secondary', onclick: () => { back.remove(); resolve(null); } }, [cancelLabel]),
            Utils.el('button', { class: 'btn', onclick: async () => { const v = onOk ? await onOk() : true; if (v !== false) { back.remove(); resolve(v); } } }, [okLabel])
          ])
        ]);
        back.appendChild(m);
        root.appendChild(back);
      });
    },
    rgbToHex(rgb) {
      if (!rgb) return '';
      if (rgb.startsWith('#')) return rgb;
      const m = rgb.match(/rgba?\((\d+)\s*,\s*(\d+)\s*,\s*(\d+)/);
      if (!m) return rgb;
      const toHex = (n) => Number(n).toString(16).padStart(2, '0');
      return '#' + toHex(m[1]) + toHex(m[2]) + toHex(m[3]);
    },
    isHex(c) { return /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(c); },
    expandHex(c) {
      if (!c) return '';
      if (/^#[0-9a-f]{3}$/i.test(c)) return '#' + c.slice(1).split('').map(x => x + x).join('');
      return c;
    }
  };

  window.BFUtils = Utils;
})();
