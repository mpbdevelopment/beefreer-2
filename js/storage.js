/* BeeFreer - localStorage save/load */
(function () {
  'use strict';
  const KEY_AUTOSAVE = 'beefreer:autosave';
  const KEY_LIST = 'beefreer:templates';

  const Storage = {
    autoSave(doc) {
      try {
        localStorage.setItem(KEY_AUTOSAVE, JSON.stringify(doc));
        return true;
      } catch (e) {
        console.warn('Autosave failed', e);
        return false;
      }
    },
    loadAutoSave() {
      try {
        const raw = localStorage.getItem(KEY_AUTOSAVE);
        return raw ? JSON.parse(raw) : null;
      } catch (e) { return null; }
    },
    listTemplates() {
      try {
        const raw = localStorage.getItem(KEY_LIST);
        if (!raw) return [];
        const arr = JSON.parse(raw);
        return Array.isArray(arr) ? arr : [];
      } catch (e) { return []; }
    },
    saveTemplate(name, doc) {
      const list = this.listTemplates();
      const existing = list.findIndex(t => t.name === name);
      const entry = { name, savedAt: Date.now(), doc };
      if (existing >= 0) list[existing] = entry;
      else list.push(entry);
      try {
        localStorage.setItem(KEY_LIST, JSON.stringify(list));
        return true;
      } catch (e) {
        console.warn('Save failed', e);
        return false;
      }
    },
    deleteTemplate(name) {
      const list = this.listTemplates().filter(t => t.name !== name);
      localStorage.setItem(KEY_LIST, JSON.stringify(list));
    },
    getTemplate(name) {
      return this.listTemplates().find(t => t.name === name) || null;
    },
    exportJSON(doc) {
      return JSON.stringify(doc, null, 2);
    },
    importJSON(json) {
      try { return JSON.parse(json); } catch (e) { return null; }
    }
  };

  window.BFStorage = Storage;
})();
