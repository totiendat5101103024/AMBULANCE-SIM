import { ROAD_TYPES, getRoadSpec } from '../web/js/core/geometry.js';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const datasetPath = fileURLToPath(new URL('../web/data/hcmue_schematic_connected_network.json', import.meta.url));
const data = JSON.parse(readFileSync(datasetPath, 'utf8'));

assert.equal(data.schemaVersion, 2, 'HCMUE connected schematic dataset must use schema v2');
assert.equal(data.metadata.mapType, 'schematic', 'HCMUE must use the simple schematic map style');
assert.equal(data.nodes.length, 26, 'the connected graph must contain 26 network nodes');
assert.equal(data.edges.length, 31, 'the connected graph must contain 31 collapsed road corridors');
assert.equal(data.metadata.intersectionCount, 16, 'the connected graph must expose 16 physical intersections');
assert.equal(data.metadata.directionModel, 'Đồ thị vô hướng. Tất cả đường hai chiều; xe cứu thương được phép rẽ tại mọi giao lộ; không xét đường một chiều, dải phân cách, cấm rẽ hay quay đầu riêng; không cộng thời gian phạt rẽ.');
assert.ok(!Object.hasOwn(data, 'basemapRoads'), 'schematic data must not include the full street basemap');
assert.ok(!Object.hasOwn(data, 'buildings'), 'schematic data must not include building footprints');
assert.equal(data.metadata.sourceUrl, 'https://www.openstreetmap.org/copyright', 'derived geometry must keep source attribution');
assert.match(data.metadata.source, /OpenStreetMap contributors/, 'source attribution must be visible in metadata');
assert.equal(data.metadata.license, 'Open Database License (ODbL) 1.0');

const nodesById = new Map(data.nodes.map((node) => [node.id, node]));
const adjacency = new Map(data.nodes.map((node) => [node.id, []]));
let totalPolylinePoints = 0;
for (const node of data.nodes) {
  assert.ok(Number.isFinite(Number(node.x)) && Number.isFinite(Number(node.y)), `node ${node.id} must have finite coordinates`);
}
for (const edge of data.edges) {
  assert.ok(adjacency.has(edge.u) && adjacency.has(edge.v), `edge ${edge.id} endpoints must exist`);
  assert.ok(Array.isArray(edge.geometry) && edge.geometry.length >= 2, `edge ${edge.id} must have route geometry`);
  assert.equal(Object.hasOwn(edge, 'routeSegments'), false, `edge ${edge.id} must not duplicate its geometry in routeSegments`);
  const first = edge.geometry[0];
  const last = edge.geometry.at(-1);
  const from = nodesById.get(edge.u);
  const to = nodesById.get(edge.v);
  assert.ok(Math.hypot(first[0] - from.x, first[1] - from.y) < 0.002, `edge ${edge.id} geometry must start at node u`);
  assert.ok(Math.hypot(last[0] - to.x, last[1] - to.y) < 0.002, `edge ${edge.id} geometry must end at node v`);
  adjacency.get(edge.u).push(edge.v);
  adjacency.get(edge.v).push(edge.u);
  totalPolylinePoints += edge.geometry.length;
}

const visited = new Set([data.nodes[0].id]);
const queue = [data.nodes[0].id];
for (let head = 0; head < queue.length; head += 1) {
  for (const next of adjacency.get(queue[head])) {
    if (!visited.has(next)) {
      visited.add(next);
      queue.push(next);
    }
  }
}
assert.equal(visited.size, data.nodes.length, 'all HCMUE network nodes must belong to one connected component');

const physicalJunctions = data.nodes.filter((node) => adjacency.get(node.id).length >= 3);
assert.equal(physicalJunctions.length, 16, 'all turn-capable junctions must be explicit graph nodes');
assert.ok(physicalJunctions.every((node) => node.isIntersection), 'true road junctions must be marked as intersections');
assert.ok(data.nodes.filter((node) => adjacency.get(node.id).length < 3).every((node) => !node.isIntersection), 'endpoints and through-points must not be mislabeled as intersections');
assert.equal(data.nodes.filter((node) => /^HCMUE-J\d{2}$/.test(node.label)).length, 16, 'added junction nodes must have stable hidden labels');
assert.equal(data.nodes.filter((node) => /^HCMUE-\d{2}$/.test(node.label)).length, 10, 'the ten original HCMUE reference points must remain');
assert.ok(totalPolylinePoints > 200, 'the connected map must preserve the detailed road geometry');
assert.equal(getRoadSpec('local'), ROAD_TYPES.local);
assert.equal(getRoadSpec('main'), ROAD_TYPES.main);
assert.equal(getRoadSpec('highway'), ROAD_TYPES.highway);
assert.equal(getRoadSpec('unknown-road'), ROAD_TYPES.local, 'unknown road keys use the local fallback');
assert.equal('minKmh' in ROAD_TYPES.main, false);
assert.equal('maxKmh' in ROAD_TYPES.main, false);

console.log(`HCMUE connected schematic PASS: ${data.nodes.length} nodes, ${data.edges.length} routes, ${physicalJunctions.length} turn-capable intersections, ${totalPolylinePoints} polyline points.`);
