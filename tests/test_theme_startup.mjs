import assert from 'node:assert/strict';

class FakeElement {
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

  addEventListener(type, callback) {
    const list = this.listeners.get(type) || [];
    list.push(callback);
    this.listeners.set(type, list);
  }

  setAttribute(name, value) {
    this.attributes.set(name, value);
  }

  async trigger(type, event = {}) {
    for (const callback of this.listeners.get(type) || []) {
      await callback(event);
    }
  }
}

const elements = new Map();
const getElement = (id) => {
  if (!elements.has(id)) elements.set(id, new FakeElement());
  return elements.get(id);
};

globalThis.document = {
  documentElement: { dataset: { theme: 'light' } },
  getElementById: getElement,
  querySelectorAll: () => [],
};

const storedValues = new Map([['ambulance-sim-theme', 'dark']]);
globalThis.localStorage = {
  getItem(key) { return storedValues.get(key) ?? null; },
  setItem(key, value) { storedValues.set(key, value); },
};

const { PanelsUI } = await import('../web/js/ui/panels.js');
const state = { theme: 'light' };
let constructorFinished = false;
let refreshCount = 0;
let resizeCount = 0;
const camera = { syncCanvasSize() { resizeCount += 1; } };
const callbacks = {
  onStateChanged() {
    assert.equal(constructorFinished, true, 'không được refreshUI khi PanelsUI còn đang khởi tạo');
    refreshCount += 1;
  },
  showToast() {},
  fitView() {},
  setTool() {},
};

// Trong main.js, callback refreshUI truy cập this.panels. Vì vậy không được gọi
// callback này từ bên trong constructor của PanelsUI.
const panels = new PanelsUI(state, camera, { hasImage: false }, callbacks);
constructorFinished = true;
assert.ok(panels);
assert.equal(state.theme, 'dark', 'theme đã lưu phải được áp dụng khi khởi động');
assert.equal(document.documentElement.dataset.theme, 'dark');
assert.equal(getElement('themeToggleGlyph').textContent, '☀');
assert.equal(refreshCount, 0, 'khởi tạo theme không được gọi refreshUI sớm');
assert.equal(resizeCount, 0, 'khởi tạo theme không cần resize canvas lần nữa');

await getElement('btnThemeToggle').trigger('click');
assert.equal(state.theme, 'light', 'click phải chuyển dark sang light');
assert.equal(document.documentElement.dataset.theme, 'light');
assert.equal(getElement('themeToggleGlyph').textContent, '☾');
assert.equal(storedValues.get('ambulance-sim-theme'), 'light', 'theme mới phải được lưu');
assert.equal(refreshCount, 1, 'click theme phải refresh giao diện đúng một lần');
assert.equal(resizeCount, 1, 'click theme phải đồng bộ kích thước canvas');

await getElement('btnThemeToggle').trigger('click');
assert.equal(state.theme, 'dark', 'click lần nữa phải bật lại dark mode');
assert.equal(document.documentElement.dataset.theme, 'dark');
assert.equal(storedValues.get('ambulance-sim-theme'), 'dark');
assert.equal(refreshCount, 2);
assert.equal(resizeCount, 2);

console.log('THEME STARTUP TESTS: PASS');
