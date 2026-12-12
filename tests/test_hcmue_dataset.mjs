import { ROAD_TYPES, getRoadSpec } from '../web/js/core/geometry.js';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const datasetPath = fileURLToPath(new URL('../web/data/hcmue_schematic_10nodes.json', import.meta.url));
const data = JSON.parse(readFileSync(datasetPath, 'utf8'));

assert.equal(data.schemaVersion, 1, 'HCMUE schematic dataset must use schema v1');
assert.equal(data.metadata.mapType, 'schematic', 'HCMUE must use the simple schematic map style');
assert.equal(data.nodes.length, 10, 'the algorithm graph must contain 10 junctions');
assert.equal(data.edges.length, 18, 'the HCMUE graph must contain 18 routes');
assert.ok(!Object.hasOwn(data, 'basemapRoads'), 'schematic data must not include the full street basemap');
assert.ok(!Object.hasOwn(data, 'buildings'), 'schematic data must not include building footprints');
assert.equal(data.metadata.sourceUrl, 'https://www.openstreetmap.org/copyright', 'derived geometry must keep source attribution');
assert.match(data.metadata.source, /OpenStreetMap contributors/, 'source attribution must be visible in metadata');
assert.equal(data.metadata.license, 'Open Database License (ODbL) 1.0');

let totalPolylinePoints = 0;
for (const node of data.nodes) {
  assert.ok(Number.isFinite(Number(node.x)) && Number.isFinite(Number(node.y)), `node ${node.id} must have finite coordinates`);
}
for (const edge of data.edges) {
  assert.ok(Array.isArray(edge.geometry) && edge.geometry.length >= 2, `edge ${edge.id} must have route geometry`);
  assert.equal(Object.hasOwn(edge, 'routeSegments'), false, `edge ${edge.id} must not duplicate its geometry in routeSegments`);
  totalPolylinePoints += edge.geometry.length;
}
assert.ok(totalPolylinePoints < 140, 'simplified map should contain far fewer polyline points than the source map');
assert.equal(getRoadSpec('local'), ROAD_TYPES.local);
assert.equal(getRoadSpec('main'), ROAD_TYPES.main);
assert.equal(getRoadSpec('highway'), ROAD_TYPES.highway);
assert.equal(getRoadSpec('unknown-road'), ROAD_TYPES.local, 'unknown road keys use the local fallback');
assert.equal('minKmh' in ROAD_TYPES.main, false);
assert.equal('maxKmh' in ROAD_TYPES.main, false);

console.log(`HCMUE schematic PASS: ${data.nodes.length} nodes, ${data.edges.length} routes, ${totalPolylinePoints} polyline points, no full basemap.`);
