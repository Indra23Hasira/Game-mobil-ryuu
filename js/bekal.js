// Belanjaan setelah dibayar: dijinjing, dimakan atau diminum, ditaruh di mobil, lalu disimpan di kulkas rumah.
import * as T from 'three';
import { GOODS } from './goods.js';
const MAKAN = ['eskrim', 'pisang', 'apel', 'roti', 'cokelat', 'wortel'], MINUM = ['jus', 'susu'], REMAH = { eskrim: [1, .75, .85], pisang: [1, .92, .6], apel: [.95, .9, .7], roti: [.85, .6, .3], cokelat: [.35, .18, .1], wortel: [1, .55, .15] };
const smooth = u => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };
export class Bekal {
  constructor(rooms) { this.rooms = rooms; this.S = rooms.S; this.isi = []; this.di = null; this.makan = null; }
  get tangan() { return this.isi.length > 0 && !this.di && !this.rooms.push; }
  tambah(c) { this.isi.push(...c); this.isi.length = Math.min(this.isi.length, 24); this.di = null; this.tampil(); }
  habis() { this.isi = []; this.di = null; this.tampil(); }
  tampil() { const S = this.S, R = this.rooms; if (!this.isi.length) this.di = null; if (!this.m) { if (!this.isi.length) return; this.m = new T.Mesh(R.tasG(true), R.goods.mat); this.m.castShadow = true; } const m = this.m; m.clear(); this.isi.slice(-4).forEach((k, i) => { const q = new T.Mesh(R.goods.geo[k], R.goods.mat); q.position.set((i % 2 - .5) * .09, k === 'sereal' || k === 'susu' || k === 'jus' ? .1 : .17, (Math.floor(i / 2) - .5) * .055); q.rotation.set(0, i * 1.1, k === 'pisang' || k === 'roti' || k === 'wortel' ? .9 : .1); q.scale.setScalar(.82); m.add(q); });
    if (this.di) { const c = this.di, [x, y, z] = c.seat; m.position.set(-x, y + .47 * c.sc, z + .02); m.rotation.set(-.12, .25, 0); m.scale.setScalar(1.15 * c.sc); c.body.add(m); } else if (this.tangan) { m.position.set(.235, .235, .02); m.rotation.set(0, Math.PI / 2, 0); m.scale.setScalar(1); S.boy.root.add(m); } else m.removeFromParent(); }
  // naik mobil sambil membawa kantong: kantongnya ikut ditaruh di kursi sebelah
  naik(c) { this.selesai(); if (!this.tangan) return false; this.di = c; this.tampil(); return true; }
  taruh(c) { const S = this.S; S.sound.door(1); S.boy.act.reach = 1; this.di = c; this.tampil(); S.say('Belanjaan ditaruh di mobil'); }
  angkat() { const S = this.S; S.sound.pick(); S.boy.act.reach = 1; this.di = null; this.tampil(); S.say('Belanjaan dibawa. Simpan di kulkas rumah, yuk'); }
  pilih() { return MAKAN.find(k => this.isi.includes(k)) || MINUM.find(k => this.isi.includes(k)); }
  // kegiatan cadangan bila tidak ada kegiatan lain di dekat pemain
  dekat() { const S = this.S; if (this.makan || S.pl.mode !== 'walk' || !this.isi.length || this.rooms.push) return null; const c = this.rooms.cur ? null : S.mobil(); if (this.di) return c === this.di ? { icon: '🛍️', label: 'Ambil Belanjaan', run: () => this.angkat() } : null; if (c) return { icon: '🛍️', label: 'Taruh di Mobil', run: () => this.taruh(c) }; const k = this.pilih(); return k ? { icon: GOODS[k][1], label: (MINUM.includes(k) ? 'Minum ' : 'Makan ') + GOODS[k][0], run: () => this.santap(k) } : null; }
  santap(k) { const S = this.S, g = this.rooms.goods; this.isi.splice(this.isi.indexOf(k), 1); this.tampil(); const m = new T.Mesh(g.geo[k], g.mat); S.boy.root.add(m); this.makan = { k, m, t: 0, n: 0, minum: MINUM.includes(k) }; S.sound.pick(); }
  selesai() { if (!this.makan) return; this.makan.m.removeFromParent(); this.makan = null; this.S.boy.act.suap = 0; }
  tick(dt) { const M = this.makan, S = this.S; if (!M) return; M.t += dt; const t = M.t, B = .62, n = M.minum ? 3 : 4, akhir = .45 + n * B, naik = smooth(t / .45) * (1 - smooth((t - akhir) / .4)), u = t > .45 && t < akhir ? (t - .45) / B % 1 : 0, dekat = Math.sin(u * Math.PI); S.boy.act.suap = naik * (.86 + .14 * dekat);
    const p = [-.20 + .165 * naik, .50 + .37 * naik, .10 + (.235 - .045 * dekat) * naik]; M.m.position.set(...p); const s = 1.05 * (M.minum ? 1 : 1 - M.n / n * .8); M.m.scale.setScalar(Math.max(.001, s)); M.m.rotation.set(M.minum ? -(.35 + .75 * dekat) * naik : -.3, M.k === 'cokelat' || M.k === 'roti' ? .5 : 0, 0);
    const b = Math.floor((t - .45) / B + .5); if (t > .45 && b > M.n && M.n < n) { M.n++; const r = S.boy.root, w = r.localToWorld(new T.Vector3(0, .90, .22)); if (M.minum) S.sound.note(190 + M.n * 25, .12, .12, 'sine'); else { S.sound.burst(1500, .09, .16, 'bandpass'); S.sound.burst(2600, .05, .10, 'highpass'); const c = REMAH[M.k]; for (let i = 0; i < 7; i++) S.fx.add(w.x, w.y, w.z, (Math.random() - .5) * .8, Math.random() * .7, (Math.random() - .5) * .8, .025, .7, ...c, .95, 2, 0); } }
    if (t > akhir && !M.ok) { M.ok = 1; M.m.visible = false; S.sound.note(660, .14, .12, 'triangle'); S.sound.note(880, .22, .12, 'triangle', .1); S.say(!this.isi.length ? 'Habis! Kenyang deh' : this.pilih() ? (M.minum ? 'Segar!' : 'Nyam nyam, enak!') : 'Sisanya disimpan di kulkas rumah, yuk'); } if (t > akhir + .42) this.selesai(); }
}
