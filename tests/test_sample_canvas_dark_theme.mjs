import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CanvasRenderer } from '../web/js/canvas/renderer.js';

const boVe = readFileSync(new URL('../web/js/canvas/renderer.js', import.meta.url), 'utf8');
const main = readFileSync(new URL('../web/js/main.js', import.meta.url), 'utf8');
const html = readFileSync(new URL('../web/index.html', import.meta.url), 'utf8');

assert.match(boVe, /nguCanhVe\.restore\(\)/,
  'CanvasRenderer phải gọi API Canvas chuẩn restore()');
assert.doesNotMatch(boVe, /nguCanhVe\.khoiPhucDuLieu\(\)/,
  'không được Việt hóa nhầm API CanvasRenderingContext2D.restore()');
assert.match(main, /querySelectorAll\('\[data-sample-map\]'\)/,
  'bộ chọn bản đồ phải truy vấn đúng data-sample-map trong HTML');
assert.match(main, /querySelector\('\[data-close-samples\]'\)/,
  'nút đóng phải truy vấn đúng data-close-samples trong HTML');
assert.match(main, /nut\.dataset\.sampleMap/,
  'dataset phải dùng đúng thuộc tính camelCase sampleMap');
assert.match(html, /data-sample-map=\"hcmue\"/,
  'HTML phải khai báo tùy chọn dữ liệu HCMUE');

assert.match(boVe, /nguCanhVe\.fillStyle = giaoDienToi \? '#101827' : '#f3f5f7'/,
  'đồ thị mẫu phải dùng nền canvas tối khi theme là dark');
assert.match(boVe, /\['#142136', '#17263b', '#19283d', '#15243a'\]/,
  'các mặt phẳng của đồ thị mẫu phải dùng màu tối');
assert.match(boVe, /const roofs = giaoDienToi\s*\?\s*\[\s*'#26364b'/s,
  'footprint công trình của đồ thị mẫu phải đổi sang palette tối');
assert.match(boVe, /giaoDienToi \? '#26364c' : '#ffffff'/,
  'đỉnh giao lộ phải tương phản với nền tối');
assert.match(boVe, /layMauNhanTheoGiaoDien\(mauChu, mauNen, mauVien\)/,
  'nhãn và tooltip cần dùng màu tương thích với theme');
assert.match(boVe, /mauNen: 'rgba\(23, 35, 56, 0\.97\)'/,
  'nhãn sáng phải chuyển thành bề mặt tối khi dark mode');
assert.match(main, /renderer\.js\?v=20261214canvasrestorefix1/,
  'renderer cần cache-buster mới để Vercel/browser tải bản đã sửa');

// Exercise the shared canvas-label palette rather than only checking source text.
const recordedFillStyles = [];
const nguCanhGiaLap = {
  font: '',
  textAlign: '',
  textBaseline: '',
  shadowColor: '',
  shadowBlur: 0,
  shadowOffsetY: 0,
  lineWidth: 0,
  measureText: () => ({ width: 42 }),
  save() {},
  restore() {},
  beginPath() {},
  moveTo() {},
  arcTo() {},
  closePath() {},
  fill() {},
  stroke() {},
  fillText() {},
  set fillStyle(value) { recordedFillStyles.push(value); },
  set strokeStyle(value) {},
};
const rendererInstance = Object.create(CanvasRenderer.prototype);
globalThis.document = { documentElement: { dataset: { theme: 'dark' } } };
rendererInstance.veNhanTaiViTri(nguCanhGiaLap, 0, 0, 'NODE A', '#344054', 'rgba(255,255,255,0.96)', '#cbd5e1');
assert.ok(recordedFillStyles.includes('rgba(23, 35, 56, 0.97)'),
  'badge trên nền sáng phải được đổi sang nền tối khi dark mode');
assert.ok(recordedFillStyles.includes('#e6edf7'),
  'chữ badge phải chuyển sang màu sáng khi dark mode');

recordedFillStyles.length = 0;
globalThis.document.documentElement.dataset.theme = 'light';
rendererInstance.veNhanTaiViTri(nguCanhGiaLap, 0, 0, 'NODE A', '#344054', 'rgba(255,255,255,0.96)', '#cbd5e1');
assert.ok(recordedFillStyles.includes('rgba(255,255,255,0.96)'),
  'light mode phải giữ nguyên nền badge sáng');
assert.ok(recordedFillStyles.includes('#344054'),
  'light mode phải giữ nguyên màu chữ ban đầu');

// Exercise the shared simple-map render branch used by both sample graphs.
function taoNguCanhVe() {
  const fillStyles = [];
  return {
    fillStyles,
    save() {},
    restore() {},
    setTransform() {},
    fillRect() {},
    translate() {},
    scale() {},
    set fillStyle(value) { fillStyles.push(value); },
  };
}

function veDoThiMau(theme) {
  globalThis.document.documentElement.dataset.theme = theme;
  const context = taoNguCanhVe();
  const boVeBanDoMau = Object.create(CanvasRenderer.prototype);
  boVeBanDoMau.khungVe = { width: 800, height: 600 };
  boVeBanDoMau.nguCanhVe = context;
  boVeBanDoMau.gocNhin = {
    dpr: 1,
    scale: 1,
    offsetX: 0,
    offsetY: 0,
    chieuRongVungHienThi: 800,
    chieuCaoVungHienThi: 600,
  };
  for (const method of [
    'veLuoiToanKhung', 'veCacMatKhep', 'veToaNhaVenDuong', 'veVungVoronoi', 'veCacCanh',
    'veNoiBatDuongDiNganNhat', 'veLoTrinhXeDangHoatDong', 'veXemTruocTuongTac',
    'veCacDinh', 'veTaiNanTrenCanh', 'veCacVongNoiBat', 'veDoiXe',
    'veVungChon', 'veThuocCanhManHinh', 'veThongTinCanhDangTro',
  ]) boVeBanDoMau[method] = () => {};
  boVeBanDoMau.veKhungHinh({
    duLieuBanDo: null,
    hienVungVoronoi: false,
    ketQuaDatTram: null,
    danhSachTram: [],
    doThi: { edges: new Map() },
    maCanhDangChon: -1,
    maCanhDangTro: -1,
    truyVanDuongDi: { result: null },
    tool: 'select',
    conTroTrongKhungVe: false,
    cacVongNoiBat: [],
    doiXe: [],
    vungChonKeo: null,
  }, 0);
  return context.fillStyles;
}

assert.ok(veDoThiMau('dark').includes('#101827'),
  'render branch của đồ thị mẫu phải thật sự tô nền tối');
assert.ok(veDoThiMau('light').includes('#f3f5f7'),
  'render branch của đồ thị mẫu phải giữ nền sáng ở light mode');


// HCMUE must use houses along roads and must not draw straight polygon chords.
let roadsideCalls = 0;
let soLanVeMatKhep = 0;
const boVeSoDo = Object.create(CanvasRenderer.prototype);
boVeSoDo.khungVe = { width: 800, height: 600 };
boVeSoDo.nguCanhVe = taoNguCanhVe();
boVeSoDo.gocNhin = {
  dpr: 1,
  scale: 1,
  offsetX: 0,
  offsetY: 0,
  chieuRongVungHienThi: 800,
  chieuCaoVungHienThi: 600,
};
for (const method of [
  'veLuoiToanKhung', 'veTamDuLieu', 'veVungVoronoi', 'veCacCanh',
  'veNoiBatDuongDiNganNhat', 'veLoTrinhXeDangHoatDong', 'veXemTruocTuongTac',
  'veCacDinh', 'veTaiNanTrenCanh', 'veCacVongNoiBat', 'veDoiXe', 'veVungChon',
  'veThuocCanhManHinh', 'veThongTinCanhDangTro',
]) boVeSoDo[method] = () => {};
boVeSoDo.veToaNhaVenDuong = () => { roadsideCalls += 1; };
boVeSoDo.veCacMatKhep = () => { soLanVeMatKhep += 1; };
boVeSoDo.veKhungHinh({
  duLieuBanDo: { mapType: 'schematic' },
  hienVungVoronoi: false,
  ketQuaDatTram: null,
  danhSachTram: [],
  doThi: { cacCanh: new Map(), cacDinh: new Map() },
  maCanhDangChon: -1,
  maCanhDangTro: -1,
  truyVanDuongDi: { result: null },
  tool: 'select',
  conTroTrongKhungVe: false,
  cacVongNoiBat: [],
  doiXe: [],
  vungChonKeo: null,
}, 0);
assert.equal(roadsideCalls, 1, 'HCMUE must draw roadside buildings');
assert.equal(soLanVeMatKhep, 0, 'HCMUE must not draw straight face diagonals');

// The roadside placement method must actually create building footprints for a route.
const cacThaoTacVe = { fills: 0 };
const nguCanhCongTrinh = {
  save() {}, restore() {}, translate() {}, rotate() {}, beginPath() {}, moveTo() {},
  lineTo() {}, closePath() {}, stroke() {},
  fill() { cacThaoTacVe.fills += 1; },
  set fillStyle(value) {}, set strokeStyle(value) {}, set lineWidth(value) {},
};
const doThiVenDuong = {
  cacDinh: new Map([
    [0, { id: 0, x: 25, y: 300 }],
    [1, { id: 1, x: 575, y: 300 }],
  ]),
  cacCanh: new Map([
    [0, { id: 0, u: 0, v: 1, geometry: [{ x: 25, y: 300 }, { x: 575, y: 300 }] }],
  ]),
  dinh(id) { return this.cacDinh.get(id); },
};
rendererInstance.veToaNhaVenDuong(nguCanhCongTrinh, {
  doThi: doThiVenDuong,
  duLieuBanDo: { mapBounds: { minX: 0, minY: 0, maxX: 600, maxY: 600 } },
});
assert.ok(cacThaoTacVe.fills > 0, 'roadside placement must draw building shapes');

// The HCMUE render sequence draws its campus marker before the roads.
// A native Canvas restore() must succeed here so rendering can continue to draw edges.
let soLanKhoiPhucTrangThaiVe = 0;
const nguCanhTamDuLieu = {
  save() {},
  restore() { soLanKhoiPhucTrangThaiVe += 1; },
  translate() {},
  beginPath() {},
  arc() {},
  fill() {},
  stroke() {},
  strokeText() {},
  fillText() {},
  set fillStyle(value) {},
  set lineWidth(value) {},
  set strokeStyle(value) {},
};
rendererInstance.veTamDuLieu(nguCanhTamDuLieu, {
  duLieuBanDo: { centerWorld: { x: 300, y: 295 } },
});
assert.equal(soLanKhoiPhucTrangThaiVe, 1, 'campus marker must call the native Canvas restore() API');

globalThis.document = undefined;
console.log('SAMPLE CANVAS DARK THEME TESTS: PASS');
