import assert from 'node:assert/strict';

class PhanTuGiaLap {
  constructor() {
    this.listeners = new Map();
    this.attributes = new Map();
    this.classList = {
      add() {},
      remove() {},
      toggle() {},
    };
    this.dataset = {};
    this.value = '';
    this.textContent = '';
    this.title = '';
    this.disabled = false;
  }

  addEventListener(type, hamPhanHoi) {
    const list = this.listeners.get(type) || [];
    list.push(hamPhanHoi);
    this.listeners.set(type, list);
  }

  setAttribute(name, value) {
    this.attributes.set(name, value);
  }

  async trigger(type, event = {}) {
    for (const hamPhanHoi of this.listeners.get(type) || []) {
      await hamPhanHoi(event);
    }
  }
}

const elements = new Map();
const getElement = (id) => {
  if (!elements.has(id)) elements.set(id, new PhanTuGiaLap());
  return elements.get(id);
};

globalThis.document = {
  documentElement: { dataset: { theme: 'light' } },
  getElementById: getElement,
  querySelectorAll: () => [],
};

const cacGiaTriDaLuu = new Map([['ambulance-sim-theme', 'dark']]);
globalThis.localStorage = {
  getItem(key) { return cacGiaTriDaLuu.get(key) ?? null; },
  setItem(key, value) { cacGiaTriDaLuu.set(key, value); },
};

const { BangDieuKhien } = await import('../web/js/ui/panels.js');
const trangThai = { theme: 'light' };
let hamTaoDaHoanTat = false;
let refreshCount = 0;
let resizeCount = 0;
const gocNhin = { dongBoKichThuocKhungVe() { resizeCount += 1; } };
const hamPhanHoi = {
  khiTrangThaiThayDoi() {
    assert.equal(hamTaoDaHoanTat, true, 'không được capNhatGiaoDien khi BangDieuKhien còn đang khởi tạo');
    refreshCount += 1;
  },
  hienThongBao() {},
  canKhungTheoCacDinh() {},
  datCongCu() {},
};

// Trong main.js, callback refreshUI truy cập this.panels. Vì vậy không được gọi
// callback này từ bên trong constructor của BangDieuKhien.
const bangDieuKhien = new BangDieuKhien(trangThai, gocNhin, hamPhanHoi);
hamTaoDaHoanTat = true;
assert.ok(bangDieuKhien);
assert.equal(trangThai.giaoDien, 'dark', 'theme đã lưu phải được áp dụng khi khởi động');
assert.equal(document.documentElement.dataset.theme, 'dark');
assert.equal(getElement('themeToggleGlyph').textContent, '☀');
assert.equal(refreshCount, 0, 'khởi tạo theme không được gọi refreshUI sớm');
assert.equal(resizeCount, 0, 'khởi tạo theme không cần resize canvas lần nữa');

await getElement('btnThemeToggle').trigger('click');
assert.equal(trangThai.giaoDien, 'light', 'click phải chuyển dark sang light');
assert.equal(document.documentElement.dataset.theme, 'light');
assert.equal(getElement('themeToggleGlyph').textContent, '☾');
assert.equal(cacGiaTriDaLuu.get('ambulance-sim-theme'), 'light', 'theme mới phải được lưu');
assert.equal(refreshCount, 1, 'click theme phải refresh giao diện đúng một lần');
assert.equal(resizeCount, 1, 'click theme phải đồng bộ kích thước canvas');

await getElement('btnThemeToggle').trigger('click');
assert.equal(trangThai.giaoDien, 'dark', 'click lần nữa phải bật lại dark mode');
assert.equal(document.documentElement.dataset.theme, 'dark');
assert.equal(cacGiaTriDaLuu.get('ambulance-sim-theme'), 'dark');
assert.equal(refreshCount, 2);
assert.equal(resizeCount, 2);

console.log('THEME STARTUP TESTS: PASS');
