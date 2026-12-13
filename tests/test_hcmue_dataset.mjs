import { CAC_LOAI_DUONG, layThongSoLoaiDuong } from '../web/js/core/geometry.js';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const duongDanDuLieu = fileURLToPath(new URL('../web/data/hcmue_schematic_connected_network.json', import.meta.url));
const duLieu = JSON.parse(readFileSync(duongDanDuLieu, 'utf8'));

assert.equal(duLieu.schemaVersion, 2, 'HCMUE connected schematic dataset must use schema v2');
assert.equal(duLieu.metadata.mapType, 'schematic', 'HCMUE must use the simple schematic map style');
assert.equal(duLieu.nodes.length, 26, 'the connected graph must contain 26 network nodes');
assert.equal(duLieu.edges.length, 31, 'the connected graph must contain 31 collapsed road corridors');
assert.equal(duLieu.metadata.intersectionCount, 16, 'the connected graph must expose 16 physical intersections');
assert.equal(duLieu.metadata.directionModel, 'Đồ thị vô hướng. Tất cả đường hai chiều; xe cứu thương được phép rẽ tại mọi giao lộ; không xét đường một chiều, dải phân cách, cấm rẽ hay quay đầu riêng; không cộng thời gian phạt rẽ.');
assert.ok(!Object.hasOwn(duLieu, 'basemapRoads'), 'schematic data must not include the full street basemap');
assert.ok(!Object.hasOwn(duLieu, 'buildings'), 'schematic data must not include building footprints');
assert.equal(duLieu.metadata.sourceUrl, 'https://www.openstreetmap.org/copyright', 'derived geometry must keep source attribution');
assert.match(duLieu.metadata.source, /OpenStreetMap contributors/, 'source attribution must be visible in metadata');
assert.equal(duLieu.metadata.license, 'Open Database License (ODbL) 1.0');

const dinhTheoMa = new Map(duLieu.nodes.map((dinh) => [dinh.id, dinh]));
const danhSachKe = new Map(duLieu.nodes.map((dinh) => [dinh.id, []]));
let tongSoDiemDuongGhep = 0;
for (const dinh of duLieu.nodes) {
  assert.ok(Number.isFinite(Number(dinh.x)) && Number.isFinite(Number(dinh.y)), `node ${dinh.id} must have finite coordinates`);
}
for (const canh of duLieu.edges) {
  assert.ok(danhSachKe.has(canh.u) && danhSachKe.has(canh.v), `edge ${canh.id} endpoints must exist`);
  assert.ok(Array.isArray(canh.geometry) && canh.geometry.length >= 2, `edge ${canh.id} must have route geometry`);
  assert.equal(Object.hasOwn(canh, 'routeSegments'), false, `edge ${canh.id} must not duplicate its geometry in routeSegments`);
  const first = canh.geometry[0];
  const last = canh.geometry.at(-1);
  const from = dinhTheoMa.get(canh.u);
  const to = dinhTheoMa.get(canh.v);
  assert.ok(Math.hypot(first[0] - from.x, first[1] - from.y) < 0.002, `edge ${canh.id} geometry must start at node u`);
  assert.ok(Math.hypot(last[0] - to.x, last[1] - to.y) < 0.002, `edge ${canh.id} geometry must end at node v`);
  danhSachKe.get(canh.u).push(canh.v);
  danhSachKe.get(canh.v).push(canh.u);
  tongSoDiemDuongGhep += canh.geometry.length;
}

const dinhDaTham = new Set([duLieu.nodes[0].id]);
const hangDoi = [duLieu.nodes[0].id];
for (let head = 0; head < hangDoi.length; head += 1) {
  for (const next of danhSachKe.get(hangDoi[head])) {
    if (!dinhDaTham.has(next)) {
      dinhDaTham.add(next);
      hangDoi.push(next);
    }
  }
}
assert.equal(dinhDaTham.size, duLieu.nodes.length, 'all HCMUE network nodes must belong to one connected component');

const danhSachGiaoLoThucTe = duLieu.nodes.filter((dinh) => danhSachKe.get(dinh.id).length >= 3);
assert.equal(danhSachGiaoLoThucTe.length, 16, 'all turn-capable junctions must be explicit graph nodes');
assert.ok(danhSachGiaoLoThucTe.every((dinh) => dinh.isIntersection), 'true road junctions must be marked as intersections');
assert.ok(duLieu.nodes.filter((dinh) => danhSachKe.get(dinh.id).length < 3).every((dinh) => !dinh.isIntersection), 'endpoints and through-points must not be mislabeled as intersections');
assert.equal(duLieu.nodes.filter((dinh) => /^HCMUE-J\d{2}$/.test(dinh.label)).length, 16, 'added junction nodes must have stable hidden labels');
assert.equal(duLieu.nodes.filter((dinh) => /^HCMUE-\d{2}$/.test(dinh.label)).length, 10, 'the ten original HCMUE reference points must remain');
assert.ok(tongSoDiemDuongGhep > 200, 'the connected map must preserve the detailed road geometry');
assert.equal(layThongSoLoaiDuong('local'), CAC_LOAI_DUONG.local);
assert.equal(layThongSoLoaiDuong('main'), CAC_LOAI_DUONG.main);
assert.equal(layThongSoLoaiDuong('highway'), CAC_LOAI_DUONG.highway);
assert.equal(layThongSoLoaiDuong('unknown-road'), CAC_LOAI_DUONG.local, 'unknown road keys use the local fallback');
assert.equal('minKmh' in CAC_LOAI_DUONG.main, false);
assert.equal('maxKmh' in CAC_LOAI_DUONG.main, false);

console.log(`HCMUE connected schematic PASS: ${duLieu.nodes.length} nodes, ${duLieu.edges.length} routes, ${danhSachGiaoLoThucTe.length} turn-capable intersections, ${tongSoDiemDuongGhep} polyline points.`);
