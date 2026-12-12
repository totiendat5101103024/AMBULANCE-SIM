import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const datasetPath = fileURLToPath(new URL('../web/data/hcmue_500m_10nodes.json', import.meta.url));
const data = JSON.parse(readFileSync(datasetPath, 'utf8'));

assert.ok(Number(data.schemaVersion) >= 4, 'HCMUE dataset must use schema v4 or newer');
assert.equal(data.nodes.length, 10, 'the algorithm graph must contain 10 selected junctions');
assert.equal(data.edges.length, 18, 'the HCMUE algorithm graph must contain 18 super-edges');
assert.ok(data.basemapRoads.length >= 1000, 'the street basemap should retain the full local road network');
assert.ok(data.buildings.length > 0, 'the basemap should retain building footprints');
const namedRoadCount = data.basemapRoads.filter((road) => String(road.name || '').trim()).length;
assert.ok(namedRoadCount > 0, 'street names must be available for map labels');

for (const node of data.nodes) {
  assert.ok(Number.isFinite(Number(node.x)) && Number.isFinite(Number(node.y)), `node ${node.id} must have finite coordinates`);
}
for (const edge of data.edges) {
  assert.ok(Array.isArray(edge.geometry) && edge.geometry.length >= 2, `edge ${edge.id} must have route geometry`);
  assert.ok(Array.isArray(edge.routeSegments) && edge.routeSegments.length > 0, `edge ${edge.id} must retain OSM route segments`);
}

console.log(`HCMUE dataset PASS: ${data.nodes.length} nodes, ${data.edges.length} edges, ${data.basemapRoads.length} basemap roads, ${namedRoadCount} with names.`);
