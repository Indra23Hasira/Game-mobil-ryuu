// Peta besar: dicubit, digeser, dan diberi tanda tujuan. Petunjuk jalannya tampil di peta kecil dan di aspal.
import * as T from 'three';
import { P, blockKind, blockId, menyatu, alas, PANTAI, PULAU, TEPI, DERMAGA, DM, AIR, RP, diDermaga } from './city.js';
import { TANDA, gambar } from './tanda.js';

const WARNA = { pantai0: '#f0dcae', pantai1: '#f0dcae', pantai2: '#f0dcae', bermain: '#f7bfd2', park: '#86c46c', field: '#86c46c', houses: '#e6d9c3', mosque: '#ece0bd', station: '#ead0c8', towers: '#d3dbe2', shops: '#eadfca', apart: '#ddd8d0' };
const ATAP = { houses: '#d98a5f', towers: '#8fa3b5', shops: '#d1a86a', apart: '#aca79f', mosque: '#c9b25e', station: '#d6655a', bermain: '#e889ac', bandara: '#8d9bb0' };
const LAUT = '#58b3d6', ASPAL = '#fdfdfb', RUTE = '#8a3ffc';
const pulau = [(PULAU[0] + .5) * P, (PULAU[1] + .5) * P], dermaga = [PANTAI * P + DM.x1 - 3, (DERMAGA + .5) * P + DM.z], gerbang = [-63, 126];
const bandara = (i, j) => i >= -3 && i <= -1 && j >= 0 && j <= 1;
const jarak = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const diLaut = (x, z) => x > TEPI && !diDermaga(x, z);

// ---- mencari jalan di jaringan jalan kota
const terbukaX = (i, j) => i < PANTAI && !menyatu(i, j - 1, i, j); // ruas dari simpang (i,j) ke (i+1,j)
const terbukaZ = (i, j) => i <= PANTAI && !menyatu(i - 1, j, i, j); // ruas dari simpang (i,j) ke (i,j+1)
// titik di jalan terdekat dari sebuah tempat, beserta kedua simpang di ujung ruasnya
function kaki(x, z) {
  const i = Math.floor(x / P), j = Math.floor(z / P);
  if (bandara(i, j) && z > 14 && z < 160) return [{ p: [gerbang[0], 2 * P], A: [-1, 2], B: [0, 2], lewat: [gerbang], d: jarak([x, z], gerbang) + 41 }];
  let L = [];
  for (const a of [i, i + 1]) if (terbukaZ(a, j)) L.push({ p: [a * P, z], A: [a, j], B: [a, j + 1], d: Math.abs(x - a * P) });
  for (const b of [j, j + 1]) if (terbukaX(i, b)) L.push({ p: [x, b * P], A: [i, b], B: [i + 1, b], d: Math.abs(z - b * P) });
  const dekat = L.filter(q => q.d < 9); if (dekat.length) L = dekat;
  return L;
}
const ARAH = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const bukaRuas = (i, j, d) => d === 0 ? terbukaX(i, j) : d === 2 ? terbukaX(i - 1, j) : d === 1 ? terbukaZ(i, j) : terbukaZ(i, j - 1);
export function cariJalan(a, b, hadap) {
  const S = kaki(...a), G = kaki(...b); if (!S.length || !G.length) return [a, b];
  const simpang = (n, d) => n[0] + ',' + n[1] + ',' + d, node = n => [n[0] * P, n[1] * P], arah = (p, n) => { const x = n[0] * P - p[0], z = n[1] * P - p[1]; return Math.abs(x) > Math.abs(z) ? (x > 0 ? 0 : 2) : z > 0 ? 1 : 3; };
  const balik = (p, q) => { if (hadap === undefined) return 0; const l = jarak(p, q); return l > 1 && ((q[0] - p[0]) * Math.sin(hadap) + (q[1] - p[1]) * Math.cos(hadap)) / l < -.5 ? 45 : 0; };
  const biaya = new Map(), dari = new Map(), antre = []; let best = Infinity, hasil = null;
  const xs = [...S, ...G].flatMap(k => [k.A[0], k.B[0]]), zs = [...S, ...G].flatMap(k => [k.A[1], k.B[1]]), x0 = Math.min(...xs) - 3, x1 = Math.min(PANTAI, Math.max(...xs) + 3), z0 = Math.min(...zs) - 3, z1 = Math.max(...zs) + 3;
  const dorong = (n, d, c, asal) => { const k = simpang(n, d); if (c < (biaya.get(k) ?? Infinity) - .01) { biaya.set(k, c); dari.set(k, asal); antre.push([n, d]); } };
  for (const s of S) {
    for (const g of G) if (String(s.A) === String(g.A) && String(s.B) === String(g.B)) { const c = s.d * 1.3 + g.d * 1.3 + jarak(s.p, g.p) + balik(s.p, g.p); if (c < best) { best = c; hasil = [s, [], g]; } }
    for (const n of [s.A, s.B]) dorong(n, arah(s.p, n), s.d * 1.3 + jarak(s.p, node(n)) + balik(s.p, node(n)), s);
  }
  while (antre.length) {
    const [n, d] = antre.shift(), k = simpang(n, d), c = biaya.get(k); if (c >= best) continue;
    for (const g of G) if (String(n) === String(g.A) || String(n) === String(g.B)) { const t = c + jarak(node(n), g.p) + g.d * 1.3 + (jarak(node(n), g.p) > 1 && arah(node(n), String(n) === String(g.A) ? g.B : g.A) !== d ? 6 : 0); if (t < best) { best = t; const L = []; let q = k, s; for (; ;) { L.unshift(q.split(',').slice(0, 2).map(v => v * P)); s = dari.get(q); if (typeof s !== 'string') break; q = s; } hasil = [s, L, g]; } }
    for (let e = 0; e < 4; e++) { if (e === (d + 2) % 4 || !bukaRuas(...n, e)) continue; const m = [n[0] + ARAH[e][0], n[1] + ARAH[e][1]]; if (m[0] < x0 || m[0] > x1 || m[1] < z0 || m[1] > z1) continue; dorong(m, e, c + P + (e === d ? 0 : 6), k); }
  }
  if (!hasil) return [a, b];
  const [s, L, g] = hasil, R = [a, ...(s.lewat || []), s.p, ...L, g.p, ...(g.lewat || []), b];
  return R.filter((p, i) => !i || jarak(p, R[i - 1]) > .5);
}

export class Peta {
  constructor(S) {
    this.S = S; this.buka_ = false; this.tuju = null; this.rute = []; this.ubin = {}; this.jari = new Map(); this.c = [200, 150]; this.z = 1;
    const $ = this.$ = id => document.getElementById(id); this.cv = $('petac'); this.g = this.cv.getContext('2d');
    this.ikon = {}; for (const k in TANDA) this.ikon[k] = gambar(k, 0, 128);
    // panah di jalan dan tiang cahaya di tujuan
    const s = new T.Shape(); for (const [k, [x, y]] of [[-1, -.55], [0, .35], [1, -.55], [1, .15], [0, 1.05], [-1, .15]].entries()) k ? s.lineTo(x, y) : s.moveTo(x, y);
    const g = new T.ShapeGeometry(s); g.rotateX(-Math.PI / 2); g.rotateY(Math.PI);
    this.panah = new T.InstancedMesh(g, new T.MeshBasicMaterial({ color: '#ffd21f', transparent: true, opacity: .92, depthWrite: false, side: T.DoubleSide, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), 14); this.panah.frustumCulled = false; this.panah.count = 0; S.scene.add(this.panah);
    // panah besar yang melayang di atas pemain
    const e = new T.ExtrudeGeometry(s, { depth: .22, bevelEnabled: true, bevelSize: .05, bevelThickness: .05, bevelSegments: 2 }); e.translate(0, -.15, -.11); e.rotateX(-Math.PI / 2); e.rotateY(Math.PI); this.atas = new T.Mesh(e, new T.MeshStandardMaterial({ color: '#ffcf1a', emissive: '#ffae00', emissiveIntensity: .55, roughness: .35 })); this.atas.visible = false; this.atas.castShadow = false; S.scene.add(this.atas); this.ay = 0;
    const c = document.createElement('canvas'); c.width = 4; c.height = 64; const q = c.getContext('2d'), w = q.createLinearGradient(0, 0, 0, 64); w.addColorStop(0, 'rgba(255,200,40,0)'); w.addColorStop(1, 'rgba(255,200,40,.85)'); q.fillStyle = w; q.fillRect(0, 0, 4, 64); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace;
    this.tiang = new T.Group(); const sinar = new T.Mesh(new T.CylinderGeometry(1.5, 1.5, 34, 20, 1, true).translate(0, 17, 0), new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, side: T.DoubleSide, fog: false, toneMapped: false })); this.tiang.add(sinar); this.pin = new T.Sprite(S.mat.tujuan); this.pin.center.set(.5, 0); this.tiang.add(this.pin); this.tiang.visible = false; S.scene.add(this.tiang);
    this.pasang();
  }
  // ---- tempat-tempat
  tempat() { const S = this.S, pl = S.pl, L = [['pantai', PANTAI * P + 20, (S.dj() + .5) * P, 'Pantai'], ['taman', 4.5 * P, 3.5 * P + 21, 'Taman Ceria'], ['bandara', -62, 98, 'Bandara'], ['pulau', pulau[0], pulau[1], 'Pulau Harta']]; const D = S.cari(pl.x, pl.z, 330); for (const [k, n] of [['pom', 'Pom Bensin'], ['mart', 'Minimarket'], ['rumah', 'Rumah'], ['gedung', 'Gedung']]) { const d = D.find(q => q.kind === k); if (d) L.push([k, d.x, d.z, n]); } const m = S.cars.filter(c => !c.S.top && c !== pl.car).sort((a, b) => Math.hypot(a.x - pl.x, a.z - pl.z) - Math.hypot(b.x - pl.x, b.z - pl.z))[0]; if (m) L.push([m.kind, m.x, m.z, 'Mobilku']); return L; }
  // ---- tujuan
  pilih(x, z, kind = 'tujuan', nama = 'Tanda') {
    if (kind === 'tujuan') { // jangan menaruh tanda di dalam gedung: geser ke trotoar terdekat
      const i = Math.floor(x / P), j = Math.floor(z / P), p = { x, z }; if (i <= PANTAI && !diLaut(x, z)) { this.S.city.collide(p, 1); if (Math.hypot(p.x - x, p.z - z) > .01) { const a = x - (i + .5) * P, b = z - (j + .5) * P; if (Math.abs(a) > Math.abs(b)) x = (i + .5) * P + Math.sign(a) * 33; else z = (j + .5) * P + Math.sign(b || 1) * 33; } } }
    this.tuju = { x, z, kind, nama }; this.pin.material = this.S.mat[kind]; this.tiang.position.set(x, diLaut(x, z) ? Math.max(AIR, alas(x, z)) : alas(x, z), z); this.hitung(); this.S.bunyi(); this.tulis(); this.segar(); this.S.ajak(this.perahu ? 'Tujuannya di seberang laut. Naik perahu di dermaga ya' : null); }
  hapus() { this.tuju = null; this.rute = []; this.panah.count = 0; this.tiang.visible = false; this.tulis(); this.segar(); }
  hitung() { const { pl } = this.S, t = this.tuju, a = [pl.x, pl.z], b = [t.x, t.z], c = pl.car, laut = diLaut(...b); this.perahu = false;
    if (c?.S.udara) this.rute = [a, b];
    else if (c?.S.air) this.rute = laut ? [a, b] : [a, ...cariJalan(dermaga, b)];
    else if (diLaut(...a)) this.rute = laut && jarak(a, b) < 60 ? [a, b] : laut ? [a, b] : [a, ...cariJalan(dermaga, b)];
    else if (laut) { this.rute = [...(a[0] > PANTAI * P + 8 ? [a, dermaga] : cariJalan(a, dermaga, c?.yaw)), b]; this.perahu = true; }
    else if (a[0] > PANTAI * P + 8 && b[0] > PANTAI * P + 8 && Math.abs(a[1] - b[1]) < 70) this.rute = [a, b];
    else this.rute = cariJalan(a, b, c?.yaw); this.ke = c; }
  sisa() { let l = 0; for (let i = 1; i < this.rute.length; i++) l += jarak(this.rute[i - 1], this.rute[i]); return l; }
  // memotong bagian rute yang sudah dilewati, atau mencari jalan baru bila pemain berbelok ke tempat lain
  tick() { const t = this.tuju; if (!t) return; const { pl } = this.S, a = [pl.x, pl.z], l = jarak(a, [t.x, t.z]), c = pl.mode === 'drive' ? pl.car : null;
    if (l < (c?.S.air && t.kind === 'pulau' ? 36 : c ? 12 : ['pantai', 'taman', 'bandara', 'pulau'].includes(t.kind) ? 11 : 4.5) && !(c?.S.udara && c.y > 14)) { this.hapus(); this.S.sampai(t); return; }
    if ((c || null) !== (this.ke || null) && pl.mode !== 'in' && pl.mode !== 'out') { this.hitung(); return; }
    let bd = Infinity, bi = 1, bp; for (let i = 1; i < Math.min(this.rute.length, 5); i++) { const p = this.rute[i - 1], q = this.rute[i], L = jarak(p, q) || 1, u = Math.max(0, Math.min(1, ((a[0] - p[0]) * (q[0] - p[0]) + (a[1] - p[1]) * (q[1] - p[1])) / L / L)), m = [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u], d = jarak(a, m); if (d < bd - .5) { bd = d; bi = i; bp = m; } }
    if (bd > 17) { this.hitung(); return; } this.rute.splice(0, bi, bp); if (this.rute.length > 1 && jarak(this.rute[0], this.rute[1]) < 1 && this.rute.length > 2) this.rute.shift(); }
  // titik sejauh d meter di depan pada rute, beserta arahnya
  titik(d) { const R = this.rute; for (let i = 1; i < R.length; i++) { const l = jarak(R[i - 1], R[i]); if (d <= l || i === R.length - 1) { const u = Math.min(1, d / (l || 1)); return [R[i - 1][0] + (R[i][0] - R[i - 1][0]) * u, R[i - 1][1] + (R[i][1] - R[i - 1][1]) * u, (R[i][0] - R[i - 1][0]) / (l || 1), (R[i][1] - R[i - 1][1]) / (l || 1)]; } d -= l; } return null; }
  // panah kuning di depan pemain, digambar setiap saat
  gambarJalan(t) { const on = !!this.tuju && this.rute.length > 1; this.tiang.visible = on; this.atas.visible = on && this.S.atas(); if (!on) { this.panah.count = 0; return; } const { pl, cam } = this.S, c = pl.mode === 'drive' ? pl.car : null, M = this.m ||= new T.Matrix4(), Q = this.q ||= new T.Quaternion(), V = this.v ||= new T.Vector3(), up = this.up ||= new T.Vector3(0, 1, 0), sc = this.sc ||= new T.Vector3(), L = this.sisa(), jr = c ? 8 : 3.4, a0 = c ? 8 : 2.6; let n = 0;
    for (let k = 0; k < 12; k++) { const d = a0 + k * jr; if (d > L - 2) break; const p = this.titik(d); if (!p) break; const jalan = c && !c.S.air && !c.S.udara && L - d > 12 && alas(p[0], p[1]) === 0 ? 3 : 0, x = p[0] + p[3] * jalan, z = p[1] - p[2] * jalan, y = c?.S.udara ? c.y - 1.4 : x > TEPI - 6 ? Math.max(AIR + .3, alas(x, z) + .1) : alas(x, z) + .07, s = (c ? 1.45 : .5) * (1 + .16 * Math.sin(t * 5 - k * .9)); this.panah.setMatrixAt(n++, M.compose(V.set(x, y, z), Q.setFromAxisAngle(up, Math.atan2(p[2], p[3])), sc.set(s, 1, s * 2))); }
    { const p = this.titik(c ? 20 : 7), A = this.atas; if (p) { let d = Math.atan2(p[0] - pl.x, p[1] - pl.z) - this.ay; d = Math.atan2(Math.sin(d), Math.cos(d)); this.ay += d * .14; } A.position.set(pl.x, (c ? c.y + (c.S.udara ? 3.7 : c.kind === 'bus' ? 3.9 : c.kind === 'truck' ? 3.6 : c.kind === 'super' || c.kind === 'muscle' ? 2 : 2.6) : pl.y + 1.95) + Math.sin(t * 3) * .06, pl.z); A.rotation.set(0, this.ay, 0); A.rotateX(-.85); A.scale.setScalar(c ? (c.kind === 'bus' ? 1.3 : .75) : .32); } this.panah.count = n; this.panah.instanceMatrix.needsUpdate = true; const l = Math.hypot(cam.position.x - this.tiang.position.x, cam.position.z - this.tiang.position.z), h = Math.max(1.6, Math.min(16, l * .1)); this.pin.scale.set(h * .75, h, 1); this.pin.position.y = 3.4 + Math.sin(t * 2.6) * .15; }
  // petunjuk kecil di layar: panah, gambar tujuan, dan jarak
  papan(yaw) { const e = this.$('arah'), t = this.tuju; e.classList.toggle('hide', !t); if (!t) return; const p = this.titik(this.S.pl.mode === 'drive' ? 24 : 9), { pl } = this.S; if (p) { const a = Math.atan2(p[0] - pl.x, p[1] - pl.z) - yaw; this.$('arahp').style.transform = `rotate(${-a}rad)`; } const s = TANDA[t.kind][0] + ' ' + meter(this.sisa()); if (s !== this.pt) { this.pt = s; this.$('arahj').textContent = s; } }
  // garis rute dan tanda di peta kecil; g sudah berpusat di pemain
  kecil(g, z) { if (!this.tuju) return; const { pl } = this.S; g.lineJoin = g.lineCap = 'round'; for (const [w, c] of [[12, '#fff'], [7, RUTE]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); this.rute.forEach((p, i) => { const x = (p[0] - pl.x) * z, y = (p[1] - pl.z) * z; i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke(); } }
  kecilTanda(g, z) { if (!this.tuju) return; const { pl } = this.S; let x = (this.tuju.x - pl.x) * z, y = (this.tuju.z - pl.z) * z; const l = Math.hypot(x, y); if (l > 96) { x *= 96 / l; y *= 96 / l; } g.drawImage(this.ikon[this.tuju.kind], x - 26, y - 26, 52, 52); g.strokeStyle = RUTE; g.lineWidth = 5; g.beginPath(); g.arc(x, y, 26, 0, 7); g.stroke(); }

  // ---- layar peta besar
  tampil(on) { if (on === this.buka_) return; this.buka_ = on; this.S.jeda(on); this.$('peta').classList.toggle('hide', !on); this.jari.clear(); if (on) { this.tombol(); this.tulis(); this.ukur(); this.pas(); this.lukis(); this.$('petax').focus({ preventScroll: true }); } }
  ukur() { const d = Math.min(2, devicePixelRatio || 1); this.w = innerWidth; this.h = innerHeight; this.d = d; this.cv.width = Math.round(this.w * d); this.cv.height = Math.round(this.h * d); }
  // tampilan awal: pemain beserta tempat-tempat besar bila tidak terlalu jauh
  pas() { const { pl } = this.S, t = this.tuju; let a = [-250, 0], b = [pulau[0] + 30, 370]; if (pl.x < -500 || pl.x > 900 || pl.z < -420 || pl.z > 800) { a = [pl.x - 220, pl.z - 160]; b = [pl.x + 220, pl.z + 160]; } for (const q of [[pl.x, pl.z], t && [t.x, t.z]]) if (q) { a = [Math.min(a[0], q[0] - 40), Math.min(a[1], q[1] - 40)]; b = [Math.max(b[0], q[0] + 40), Math.max(b[1], q[1] + 40)]; } const th = this.$('petab').offsetHeight + 20, H = this.h - 70 - th; this.z = Math.max(.32, Math.min(2.4, (this.w - 130) / (b[0] - a[0]), H / (b[1] - a[1]))); if (this.w < this.h) { if (t) { this.z = Math.max(.32, Math.min(1.6, (this.w - 110) / (Math.abs(t.x - pl.x) + 40), (H - 160) / (Math.abs(t.z - pl.z) + 40))); this.c = [(pl.x + t.x) / 2, (pl.z + t.z) / 2]; } else { this.z = Math.max(.62, this.z); this.c = [pl.x, pl.z]; } } else this.c = [(a[0] + b[0]) / 2 + 42 / this.z, (a[1] + b[1]) / 2 + (th - 70) / 2 / this.z]; }
  zum(k, x = this.w / 2, y = this.h / 2) { const z = Math.max(.3, Math.min(5, this.z * k)); const X = this.c[0] + (x - this.w / 2) / this.z, Y = this.c[1] + (y - this.h / 2) / this.z; this.z = z; this.c = [X - (x - this.w / 2) / z, Y - (y - this.h / 2) / z]; this.batas(); this.segar(); }
  batas() { const { pl } = this.S; this.c[0] = Math.max(Math.min(pl.x, -250) - 900, Math.min(Math.max(pl.x, 760) + 250, this.c[0])); this.c[1] = Math.max(Math.min(pl.z, 0) - 900, Math.min(Math.max(pl.z, 370) + 900, this.c[1])); }
  segar() { if (this.buka_ && !this.rq) this.rq = requestAnimationFrame(() => { this.rq = 0; if (this.buka_) this.lukis(); }); }
  // gambar satu jenis blok, dibuat sekali saja
  petak(i, j) { const id = blockId(i, j); if (this.ubin[id]) return this.ubin[id]; const B = this.S.city.block(i, j), k = blockKind(i, j), c = document.createElement('canvas'), R = 3; c.width = c.height = P * R; const g = c.getContext('2d'); g.scale(R, R); g.translate(P / 2, P / 2); const w = ATAP[k] || (k.startsWith('bandara') ? ATAP.bandara : '#b9a27c'); if (k === 'park' || k === 'field') { g.fillStyle = k === 'field' ? '#74b75a' : '#e9dcbc'; k === 'field' ? g.fillRect(-26, -17, 52, 34) : (g.fillRect(-31, -2, 62, 4), g.fillRect(-2, -31, 4, 62)); } if (!k.startsWith('pantai') && k !== 'laut' && k !== 'pulau') for (const [a, b, e, f, h] of B.rects) { if (h < 1.2 || (b - a) * (f - e) < 5) continue; g.fillStyle = 'rgba(40,50,60,.18)'; g.fillRect(a + 1.2, e + 1.2, b - a, f - e); g.fillStyle = w; g.fillRect(a, e, b - a, f - e); g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(a, e, b - a, (f - e) / 2); } for (const t of B.trees) { if (t[0] === 'bush') continue; g.fillStyle = 'rgba(66,148,70,.9)'; g.beginPath(); g.arc(t[1], t[2], 2.1 * t[3] + .6, 0, 7); g.fill(); } return this.ubin[id] = c; }
  lukis() { const { g, w, h, z, S } = this, { pl } = S; g.setTransform(this.d, 0, 0, this.d, 0, 0); g.fillStyle = ASPAL; g.fillRect(0, 0, w, h); const X = x => (x - this.c[0]) * z + w / 2, Y = y => (y - this.c[1]) * z + h / 2, i0 = Math.floor((this.c[0] - w / 2 / z) / P), i1 = Math.floor((this.c[0] + w / 2 / z) / P), j0 = Math.floor((this.c[1] - h / 2 / z) / P), j1 = Math.floor((this.c[1] + h / 2 / z) / P), rw = 7.5;
    const pantai = X(PANTAI * P); g.fillStyle = LAUT; if (pantai < w) g.fillRect(Math.max(0, pantai + 20 * z), 0, w, h);
    for (let i = i0; i <= Math.min(i1, PANTAI); i++) for (let j = j0; j <= j1; j++) { const k = blockKind(i, j), a = i * P + (menyatu(i - 1, j, i, j) ? 0 : rw), b = (i + 1) * P - (i === PANTAI ? 40 : menyatu(i, j, i + 1, j) ? 0 : rw), c = j * P + (menyatu(i, j - 1, i, j) ? 0 : rw), d = (j + 1) * P - (menyatu(i, j, i, j + 1) ? 0 : rw); g.fillStyle = WARNA[k] || (k.startsWith('bandara') ? '#a9cf98' : '#ddd'); g.fillRect(X(a), Y(c), (b - a) * z + .6, (d - c) * z + .6); if (i === PANTAI) { g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(X(b), Y(c), 4 * z, (d - c) * z + .6); } if (z > .45) g.drawImage(this.petak(i, j), X(i * P), Y(j * P), P * z, P * z); }
    // jalan: garis tepi dan garis tengah
    if (z > .8) { g.strokeStyle = '#c9cdd1'; g.lineWidth = Math.max(1, .4 * z); g.setLineDash([4 * z, 4 * z]); g.beginPath(); for (let i = i0; i <= Math.min(i1 + 1, PANTAI); i++) for (let j = j0; j <= j1 + 1; j++) { if (terbukaX(i, j)) { g.moveTo(X(i * P + rw), Y(j * P)); g.lineTo(X((i + 1) * P - rw), Y(j * P)); } if (terbukaZ(i, j)) { g.moveTo(X(i * P), Y(j * P + rw)); g.lineTo(X(i * P), Y((j + 1) * P - rw)); } } g.stroke(); g.setLineDash([]); }
    // landasan, dermaga, pulau
    const kotak = (a, b, c, d, f) => { g.fillStyle = f; g.fillRect(X(a), Y(c), (b - a) * z, (d - c) * z); }; kotak(-238, -14, 60, 113, '#c9ced3'); kotak(-238, -14, 21, 45, '#6b747c'); for (let x = -212; x < -40; x += 16) kotak(x, x + 8, 32.2, 33.8, '#fff'); kotak(PANTAI * P + 17, PANTAI * P + DM.x1, dermaga[1] - 2.4, dermaga[1] + 2.4, '#9a6b41'); for (const [r, f] of [[RP + 7, '#8fd3ea'], [RP, '#f0dcae'], [RP * .66, '#86c46c']]) { g.fillStyle = f; g.beginPath(); g.arc(X(pulau[0]), Y(pulau[1]), r * z, 0, 7); g.fill(); }
    if (this.rute.length > 1) { g.lineJoin = g.lineCap = 'round'; for (const [lw, c] of [[13, '#fff'], [8, RUTE]]) { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); this.rute.forEach((p, i) => i ? g.lineTo(X(p[0]), Y(p[1])) : g.moveTo(X(p[0]), Y(p[1]))); g.stroke(); } }
    // ikon: yang penting dulu, yang bertumpuk dilewati
    const t = this.tuju; this.L = []; const ik = (k, x, y, r, nama, teks) => { const a = X(x), b = Y(y); if (a < -r || b < -r || a > w + r || b > h + r) return; if (!teks && this.L.some(q => Math.hypot(q.a - a, q.b - b) < (q.r + r) * .5)) return; if (t && t.kind === k && Math.hypot(t.x - x, t.z - y) < 2) return; this.L.push({ k, x, z: y, a, b, r, nama, teks }); }, lukisIkon = ({ k, a, b, r, teks }) => { g.drawImage(this.ikon[k], a - r / 2, b - r / 2, r, r); if (teks) { g.font = '800 17px "Baloo 2",system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.strokeStyle = '#fff'; g.lineWidth = 5; g.strokeText(teks, a, b + r / 2 + 9); g.fillStyle = '#14212b'; g.fillText(teks, a, b + r / 2 + 9); } };
    for (const [k, x, y, n] of this.tempat()) if (['pantai', 'taman', 'bandara', 'pulau'].includes(k)) ik(k, x, y, 60, n, n);
    for (const c of S.cars) if (c !== pl.car && c.ada && (!c.S.top || z > .55)) ik(c.kind, c.x, c.z, c.S.top ? 36 : 44, c.S.top ? c.S.nama : 'Mobilku');
    if (z > .5) { const D = []; for (let i = Math.max(i0, this.c[0] / P - 14 | 0); i <= Math.min(i1, PANTAI, (this.c[0] / P | 0) + 14); i++) for (let j = j0; j <= j1; j++) { if (blockKind(i, j) === 'station') D.push(['pom', (i + .5) * P - 10, (j + .5) * P + 13, 'Pom Bensin']); for (const d of S.city.block(i, j).doors) D.push([d.kind, (i + .5) * P + d.x, (j + .5) * P + d.z, { mart: 'Minimarket', rumah: 'Rumah', gedung: 'Gedung' }[d.kind]]); } const u = { pom: 0, mart: 1, gedung: 2, rumah: 3 }; for (const [k, x, y, n] of D.sort((a, b) => u[a[0]] - u[b[0]])) if (z > [.5, 1.45, 1.45, 2][u[k]]) ik(k, x, y, 38, n); }
    for (const q of [...this.L].reverse()) lukisIkon(q); if (t) { const a = X(t.x), b = Y(t.z), r = 66; g.fillStyle = RUTE; g.beginPath(); g.moveTo(a - 24, b - r * .72); g.lineTo(a, b); g.lineTo(a + 24, b - r * .72); g.fill(); g.beginPath(); g.arc(a, b - r, 36, 0, 7); g.fill(); g.drawImage(this.ikon[t.kind], a - 31, b - r - 31, 62, 62); }
    // pemain
    const a = X(pl.x), b = Y(pl.z), v = pl.mode === 'drive' ? pl.car.yaw : pl.yaw; g.save(); g.translate(a, b); g.fillStyle = 'rgba(216,52,42,.2)'; g.beginPath(); g.arc(0, 0, 30, 0, 7); g.fill(); g.rotate(Math.PI - v); g.scale(1.25, 1.25); g.fillStyle = '#d8342a'; g.strokeStyle = '#fff'; g.lineWidth = 4; g.lineJoin = 'round'; g.beginPath(); g.moveTo(0, -17); g.lineTo(12, 13); g.lineTo(0, 6); g.lineTo(-12, 13); g.closePath(); g.stroke(); g.fill(); g.restore(); }
  // ---- tombol tempat di bawah peta
  tombol() { const e = this.$('petab'); e.textContent = ''; for (const [k, x, z, n] of this.tempat()) { const b = document.createElement('button'); b.dataset.k = k; b.innerHTML = `<i>${TANDA[k][0]}</i>`; b.append(n); b.addEventListener('click', () => { this.pilih(x, z, k, n); this.pas(); this.batas(); this.segar(); }); e.append(b); } }
  tulis() { const t = this.tuju, $ = this.$; $('petat').textContent = t ? `${TANDA[t.kind][0]} ${t.nama} · ${meter(this.sisa())}` : 'Mau ke mana? Pilih tempatnya'; $('petah').classList.toggle('hide', !t); $('petax').textContent = t ? 'Ayo jalan!' : 'Tutup'; $('petax').classList.toggle('siap', !!t); for (const b of $('petab').children) b.classList.toggle('sel', b.dataset.k === t?.kind); }
  ketuk(x, y) { let b = null, bd = 34; for (const q of this.L || []) { const d = Math.hypot(q.a - x, q.b - y); if (d < Math.max(bd, 0) && d < q.r * .5 + 8) { bd = d; b = q; } } const t = this.tuju; if (t) { const a = (t.x - this.c[0]) * this.z + this.w / 2, c = (t.z - this.c[1]) * this.z + this.h / 2 - 66; if (Math.hypot(a - x, c - y) < 36) { this.hapus(); return; } } if (b) this.pilih(b.x, b.z, b.k, b.nama); else this.pilih(this.c[0] + (x - this.w / 2) / this.z, this.c[1] + (y - this.h / 2) / this.z); }
  pasang() { const { cv, jari, $ } = this; let geser = 0, dua = false; const urut = () => [...jari.values()];
    cv.addEventListener('pointerdown', e => { try { cv.setPointerCapture(e.pointerId); } catch { /* abaikan */ } if (!jari.size) { geser = 0; dua = false; } jari.set(e.pointerId, [e.clientX, e.clientY]); if (jari.size > 1) dua = true; });
    cv.addEventListener('pointermove', e => { const p = jari.get(e.pointerId); if (!p) return; const n = [e.clientX, e.clientY]; if (jari.size === 1) { geser += jarak(p, n); if (geser > 9 || dua) { this.c[0] -= (n[0] - p[0]) / this.z; this.c[1] -= (n[1] - p[1]) / this.z; this.batas(); this.segar(); } jari.set(e.pointerId, n); } else { const [a, b] = urut(), m0 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], l0 = jarak(a, b); jari.set(e.pointerId, n); const [c, d] = urut(), m1 = [(c[0] + d[0]) / 2, (c[1] + d[1]) / 2]; this.c[0] -= (m1[0] - m0[0]) / this.z; this.c[1] -= (m1[1] - m0[1]) / this.z; this.zum(jarak(c, d) / Math.max(8, l0), ...m1); } });
    const lepas = e => { if (!jari.has(e.pointerId)) return; jari.delete(e.pointerId); if (e.type === 'pointerup' && !jari.size && !dua && geser < 10) this.ketuk(e.clientX, e.clientY); }; cv.addEventListener('pointerup', lepas); cv.addEventListener('pointercancel', lepas);
    cv.addEventListener('wheel', e => { e.preventDefault(); this.zum(Math.exp(-e.deltaY * .0016), e.clientX, e.clientY); }, { passive: false });
    $('petax').addEventListener('click', () => this.tampil(false)); $('petah').addEventListener('click', () => this.hapus()); $('petap').addEventListener('click', () => this.zum(1.5)); $('petam').addEventListener('click', () => this.zum(1 / 1.5)); $('petas').addEventListener('click', () => { this.c = [this.S.pl.x, this.S.pl.z]; this.z = Math.max(1.3, this.z); this.segar(); }); $('map').addEventListener('click', () => this.tampil(true)); $('arah').addEventListener('click', () => this.tampil(true)); addEventListener('resize', () => { if (this.buka_) { this.ukur(); this.segar(); } }); }
}
const meter = m => m < 995 ? Math.max(5, Math.round(m / 10) * 10) + ' m' : (m / 1000).toFixed(1).replace('.', ',') + ' km';
