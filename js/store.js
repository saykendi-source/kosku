/* KosKu — penyimpanan data.
   Mode "demo": data disimpan di HP (localStorage).
   Mode "sheet": data di Google Sheet lewat Apps Script; salinan terakhir disimpan di HP agar tetap bisa dibuka tanpa sinyal,
   dan perubahan yang gagal terkirim diantrekan lalu dikirim ulang otomatis. */
(function (root) {
  'use strict';
  const K_CFG = 'kosku-cfg', K_DEMO = 'kosku-demo', K_CACHE = 'kosku-cache', K_QUEUE = 'kosku-queue';
  const TABLES = ['kamar', 'penghuni', 'pembayaran', 'pengeluaran'];

  const read = (k, fb) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : fb; } catch (e) { return fb; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };

  const defaults = { mode: 'demo', url: '', token: '', theme: 'kuning', pemilik: 'Bu Ratna', kos: 'Kos Melati', tenggat: 5 };

  const Store = {
    cfg: Object.assign({}, defaults, read(K_CFG, {})),
    db: { kamar: [], penghuni: [], pembayaran: [], pengeluaran: [] },
    offline: false, lastSync: null,

    saveCfg(patch) { Object.assign(this.cfg, patch); write(K_CFG, this.cfg); },
    queue() { return read(K_QUEUE, []); },

    normalize(db) {
      const out = {};
      TABLES.forEach((t) => { out[t] = Array.isArray(db && db[t]) ? db[t] : []; });
      out.penghuni.forEach((p) => {
        p.aktif = !(p.aktif === false || p.aktif === 'FALSE' || p.aktif === 'false' || p.aktif === 0);
        p.sewa = Number(p.sewa) || 0; p.deposit = Number(p.deposit) || 0; p.tgl_periode = Number(p.tgl_periode) || 1;
      });
      out.kamar.forEach((k) => { k.harga = Number(k.harga) || 0; });
      out.pembayaran.forEach((b) => { b.nominal = Number(b.nominal) || 0; });
      out.pengeluaran.forEach((e) => { e.nominal = Number(e.nominal) || 0; });
      return out;
    },

    async load() {
      if (this.cfg.mode !== 'sheet') {
        this.db = this.normalize(read(K_DEMO, null) || root.KosDemo());
        write(K_DEMO, this.db);
        this.offline = false;
        return this.db;
      }
      try {
        await this.flush();
        const data = await this.call('GET');
        this.db = this.normalize(data);
        this.applyQueue();
        write(K_CACHE, { at: Date.now(), db: this.db });
        this.offline = false; this.lastSync = Date.now();
      } catch (e) {
        const c = read(K_CACHE, null);
        this.db = this.normalize(c ? c.db : null);
        this.applyQueue();
        this.offline = true; this.lastSync = c ? c.at : null;
        this.lastError = e.message;
      }
      return this.db;
    },

    // perubahan yang belum terkirim tetap terlihat di layar
    applyQueue() { this.queue().forEach((op) => this.applyLocal(op)); },
    applyLocal(op) {
      const list = this.db[op.table];
      const i = list.findIndex((r) => r.id === (op.row ? op.row.id : op.id));
      if (op.action === 'delete') { if (i >= 0) list.splice(i, 1); return; }
      if (i >= 0) list[i] = Object.assign({}, list[i], op.row); else list.push(Object.assign({}, op.row));
    },

    async commit(ops) {
      ops.forEach((op) => this.applyLocal(op));
      if (this.cfg.mode !== 'sheet') { write(K_DEMO, this.db); return { ok: true }; }
      write(K_QUEUE, this.queue().concat(ops));
      write(K_CACHE, { at: Date.now(), db: this.db });
      try { await this.flush(); this.offline = false; return { ok: true }; }
      catch (e) { this.offline = true; return { ok: false, queued: true, error: e.message }; }
    },
    save(table, row) { return this.commit([{ action: 'upsert', table, row }]); },
    remove(table, id) { return this.commit([{ action: 'delete', table, id }]); },

    async flush() {
      const q = this.queue();
      if (!q.length || this.cfg.mode !== 'sheet') return;
      await this.call('POST', { ops: q });
      write(K_QUEUE, []);
    },

    async call(method, body) {
      if (!this.cfg.url) throw new Error('Alamat Apps Script belum diisi');
      let res;
      if (method === 'GET') {
        const u = this.cfg.url + (this.cfg.url.includes('?') ? '&' : '?') + 'action=all&token=' + encodeURIComponent(this.cfg.token);
        res = await fetch(u, { method: 'GET', redirect: 'follow' });
      } else {
        // text/plain agar tidak memicu preflight CORS di Apps Script
        res = await fetch(this.cfg.url, { method: 'POST', redirect: 'follow', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(Object.assign({ token: this.cfg.token }, body)) });
      }
      if (!res.ok) throw new Error('Server menjawab ' + res.status);
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      return data;
    },

    async test(url, token) {
      const old = { url: this.cfg.url, token: this.cfg.token };
      this.cfg.url = url; this.cfg.token = token;
      try { const d = await this.call('GET'); return { ok: true, counts: TABLES.map((t) => (d[t] || []).length) }; }
      catch (e) { return { ok: false, error: e.message }; }
      finally { Object.assign(this.cfg, old); }
    },

    resetDemo() { localStorage.removeItem(K_DEMO); },
    exportJSON() { return JSON.stringify({ dibuat: new Date().toISOString(), aplikasi: 'KosKu', data: this.db }, null, 2); }
  };
  root.KosStore = Store;
})(window);
