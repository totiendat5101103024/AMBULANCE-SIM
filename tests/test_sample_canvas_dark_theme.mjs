import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CanvasRenderer } from '../web/js/canvas/renderer.js';

const renderer = readFileSync(new URL('../web/js/canvas/renderer.js', import.meta.url), 'utf8');
const main = readFileSync(new URL('../web/js/main.js', import.meta.url), 'utf8');

assert.match(renderer, /ctx\.fillStyle = darkTheme \? '#101827' : '#f3f5f7'/,
  'đồ thị mẫu phải dùng nền canvas tối khi theme là dark');
assert.match(renderer, /\['#142136', '#17263b', '#19283d', '#15243a'\]/,
  'các mặt phẳng của đồ thị mẫu phải dùng màu tối');
assert.match(renderer, /const roofs = darkTheme\s*\?\s*\[\s*'#26364b'/s,
  'footprint công trình của đồ thị mẫu phải đổi sang palette tối');
assert.match(renderer, /darkTheme \? '#26364c' : '#ffffff'/,
  'đỉnh giao lộ phải tương phản với nền tối');
assert.match(renderer, /themeAwareLabelColors\(textColor, bgColor, borderColor\)/,
  'nhãn và tooltip cần dùng màu tương thích với theme');
assert.match(renderer, /backgroundColor: 'rgba\(23, 35, 56, 0\.97\)'/,
  'nhãn sáng phải chuyển thành bề mặt tối khi dark mode');
assert.match(main, /renderer\.js\?v=20261212schematic-houses-no-toast/,
  'renderer cần cache-buster mới để Vercel/browser tải bản đã sửa');

// Exercise the shared canvas-label palette rather than only checking source text.
const recordedFillStyles = [];
const fakeContext = {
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
rendererInstance._drawBadgeAt(fakeContext, 0, 0, 'NODE A', '#344054', 'rgba(255,255,255,0.96)', '#cbd5e1');
assert.ok(recordedFillStyles.includes('rgba(23, 35, 56, 0.97)'),
  'badge trên nền sáng phải được đổi sang nền tối khi dark mode');
assert.ok(recordedFillStyles.includes('#e6edf7'),
  'chữ badge phải chuyển sang màu sáng khi dark mode');

recordedFillStyles.length = 0;
globalThis.document.documentElement.dataset.theme = 'light';
rendererInstance._drawBadgeAt(fakeContext, 0, 0, 'NODE A', '#344054', 'rgba(255,255,255,0.96)', '#cbd5e1');
assert.ok(recordedFillStyles.includes('rgba(255,255,255,0.96)'),
  'light mode phải giữ nguyên nền badge sáng');
assert.ok(recordedFillStyles.includes('#344054'),
  'light mode phải giữ nguyên màu chữ ban đầu');

// Exercise the shared simple-map render branch used by both sample graphs.
function makeRenderContext() {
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

function renderSampleGraph(theme) {
  globalThis.document.documentElement.dataset.theme = theme;
  const context = makeRenderContext();
  const sampleRenderer = Object.create(CanvasRenderer.prototype);
  sampleRenderer.canvas = { width: 800, height: 600 };
  sampleRenderer.ctx = context;
  sampleRenderer.camera = {
    dpr: 1,
    scale: 1,
    offsetX: 0,
    offsetY: 0,
    viewportWidth: 800,
    viewportHeight: 600,
  };
  sampleRenderer.bgManager = null;
  for (const method of [
    '_drawFullViewportGrid', '_drawClosedFaces', '_drawRoadsideBuildings', '_drawVoronoiHalos', '_drawEdges',
    '_drawShortestPathHighlight', '_drawActiveVehicleRoutes', '_drawInteractivePreview',
    '_drawNodes', '_drawEdgeIncidents', '_drawHighlightRings', '_drawFleet',
    '_drawScreenEdgeRulers',
  ]) sampleRenderer[method] = () => {};
  sampleRenderer.render({
    mapData: null,
    showVoronoi: false,
    placementResult: null,
    stations: [],
    graph: { edges: new Map() },
    selectedEdgeId: -1,
    hoveredEdgeId: -1,
    pathQuery: { result: null },
    tool: 'select',
    cursorInside: false,
    highlightRings: [],
    fleet: [],
    marquee: null,
  }, 0);
  return context.fillStyles;
}

assert.ok(renderSampleGraph('dark').includes('#101827'),
  'render branch của đồ thị mẫu phải thật sự tô nền tối');
assert.ok(renderSampleGraph('light').includes('#f3f5f7'),
  'render branch của đồ thị mẫu phải giữ nền sáng ở light mode');


// HCMUE must use houses along roads and must not draw straight polygon chords.
let roadsideCalls = 0;
let faceCalls = 0;
const schematicRenderer = Object.create(CanvasRenderer.prototype);
schematicRenderer.canvas = { width: 800, height: 600 };
schematicRenderer.ctx = makeRenderContext();
schematicRenderer.camera = {
  dpr: 1,
  scale: 1,
  offsetX: 0,
  offsetY: 0,
  viewportWidth: 800,
  viewportHeight: 600,
};
schematicRenderer.bgManager = null;
for (const method of [
  '_drawFullViewportGrid', '_drawDatasetCenter', '_drawVoronoiHalos', '_drawEdges',
  '_drawShortestPathHighlight', '_drawActiveVehicleRoutes', '_drawInteractivePreview',
  '_drawNodes', '_drawEdgeIncidents', '_drawHighlightRings', '_drawFleet',
  '_drawScreenEdgeRulers',
]) schematicRenderer[method] = () => {};
schematicRenderer._drawRoadsideBuildings = () => { roadsideCalls += 1; };
schematicRenderer._drawClosedFaces = () => { faceCalls += 1; };
schematicRenderer.render({
  mapData: { mapType: 'schematic' },
  showVoronoi: false,
  placementResult: null,
  stations: [],
  graph: { edges: new Map(), nodes: new Map() },
  selectedEdgeId: -1,
  hoveredEdgeId: -1,
  pathQuery: { result: null },
  tool: 'select',
  cursorInside: false,
  highlightRings: [],
  fleet: [],
  marquee: null,
}, 0);
assert.equal(roadsideCalls, 1, 'HCMUE must draw roadside buildings');
assert.equal(faceCalls, 0, 'HCMUE must not draw straight face diagonals');

// The roadside placement method must actually create building footprints for a route.
const drawOperations = { fills: 0 };
const buildingContext = {
  save() {}, restore() {}, translate() {}, rotate() {}, beginPath() {}, moveTo() {},
  lineTo() {}, closePath() {}, stroke() {},
  fill() { drawOperations.fills += 1; },
  set fillStyle(value) {}, set strokeStyle(value) {}, set lineWidth(value) {},
};
const roadsideGraph = {
  nodes: new Map([
    [0, { id: 0, x: 25, y: 300 }],
    [1, { id: 1, x: 575, y: 300 }],
  ]),
  edges: new Map([
    [0, { id: 0, u: 0, v: 1, geometry: [{ x: 25, y: 300 }, { x: 575, y: 300 }] }],
  ]),
  node(id) { return this.nodes.get(id); },
};
rendererInstance._drawRoadsideBuildings(buildingContext, {
  graph: roadsideGraph,
  mapData: { mapBounds: { minX: 0, minY: 0, maxX: 600, maxY: 600 } },
});
assert.ok(drawOperations.fills > 0, 'roadside placement must draw building shapes');

globalThis.document = undefined;
console.log('SAMPLE CANVAS DARK THEME TESTS: PASS');
