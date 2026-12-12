import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { AppState } from '../web/js/state.js';
import { initAmbulanceCore, shortestPath } from '../web/js/adapters/ambulance_wasm.js';
import { pointAtPolylineFraction } from '../web/js/core/geometry.js';
import { PlanarGraph } from '../web/js/core/planar_insert.js';

await initAmbulanceCore();

const closeEnough = (actual, expected, tolerance = 1e-5) => Math.abs(actual - expected) <= tolerance;

function makeConnectedState(nodeCount = 10) {
  const state = new AppState();
  const ids = [];
  for (let i = 0; i < nodeCount; i += 1) {
    const angle = (Math.PI * 2 * i) / nodeCount;
    ids.push(state.graph.addNode(
      300 + Math.cos(angle) * 180,
      300 + Math.sin(angle) * 180,
      `N${i + 1}`,
      true
    ));
  }
  for (let i = 0; i < nodeCount; i += 1) {
    state.graph.addEdge(ids[i], ids[(i + 1) % nodeCount], 'main', 0.2, 50, 'Đường vòng');
  }
  return state;
}

const state = makeConnectedState(10);
await state.runAutoStationPlacement(2, 2);
assert.equal(state.stations.length, 2, 'phải đặt đúng 2 trạm trước random');

const originalNodeCount = state.graph.nodes.size;
const originalEdgeCount = state.graph.edges.size;
assert.equal(state.getPatientLimit(), 4, '2 stations × 2 vehicles must produce a limit of 4 patients');
await assert.rejects(() => state.randomizeAccidents(3, 5, 2), /đến 4, bằng số xe/, 'must reject more patients than current vehicles');
const scenario = await state.randomizeAccidents(3, 4, 2);
assert.equal(scenario.incidentCount, 3);
assert.equal(scenario.totalVictims, 4);
assert.equal(state.accidents.length, 3, 'phải sinh đúng 3 hiện trường');
assert.equal(state.getActivePatientsCount(), 4, 'tổng bệnh nhân không được vượt số xe hiện có');
assert.equal(new Set(state.accidents.map((accident) => accident.edgeId)).size, 3, 'không được chọn trùng đoạn đường');
assert.ok(state.accidents.every((accident) => accident.locationType === 'edge'), 'tai nạn ngẫu nhiên phải nằm trên đoạn đường');
assert.ok(state.accidents.every((accident) => Number.isFinite(accident.position?.x) && Number.isFinite(accident.position?.y)), 'mỗi hiện trường phải có tọa độ');
assert.ok(state.accidents.every((accident) => accident.edgeFraction > 0.1 && accident.edgeFraction < 0.9), 'tai nạn phải nằm trên thân đường, không sát giao lộ');
assert.ok(state.accidents.every((accident) => accident.source === 'random'), 'phải đánh dấu hiện trường sinh ngẫu nhiên');

// Tai nạn trên cạnh được đưa vào một bản sao đồ thị bằng các đỉnh ảo.
// Đồ thị gốc HCMUE/đồ thị người dùng không bị thay đổi.
const routingGraph = state.getDispatchGraph();
assert.equal(state.graph.nodes.size, originalNodeCount, 'không được thêm đỉnh ảo vào đồ thị gốc');
assert.equal(state.graph.edges.size, originalEdgeCount, 'không được chia cạnh trong đồ thị gốc');
assert.equal(routingGraph.nodes.size, originalNodeCount + 3, 'bản sao định tuyến có thêm 3 đỉnh tai nạn ảo');
assert.equal(routingGraph.edges.size, originalEdgeCount + 3, 'mỗi vị trí tai nạn chia một cạnh thành hai cạnh');
assert.ok(state.accidents.every((accident) => accident.nodeId === null), 'đỉnh ảo không được ghi đè nodeId của đồ thị gốc');
assert.ok(state.accidents.every((accident) => routingGraph.hasNode(accident.routeNodeId)), 'mỗi tai nạn phải có đỉnh định tuyến');
for (const station of state.stations) {
  for (const accident of state.accidents) {
    const route = await shortestPath(routingGraph, station.nodeId, accident.routeNodeId);
    assert.ok(route.reachable, 'Dijkstra phải đi được từ trạm đến vị trí tai nạn trên đường');
  }
}

const dispatch = await state.startDispatchSimulation();
assert.ok(dispatch.dispatchedCount > 0, 'phải có xe được điều đi');
assert.equal(dispatch.waitingCount, 0, 'the patient limit must prevent people waiting for another dispatch round');
assert.equal(dispatch.shortage, false, 'the current fleet must be sufficient for the demo batch');
assert.equal(state.sim.running, true, 'mô phỏng phải bắt đầu');
assert.ok(state.fleet.some((vehicle) => vehicle.stage !== 'IDLE'), 'ít nhất một xe phải rời trạm');
assert.ok(state.fleet.some((vehicle) => vehicle.activeRoute?.geometryPath?.length > 1), 'xe phải nhận được tuyến đường hình học để animation');

// Một sự cố thủ công có thể đặt chính xác trên cạnh, không cần chọn đỉnh.
const manual = makeConnectedState(6);
await manual.runAutoStationPlacement(1, 2);
const manualEdge = manual.graph.edgeList()[0];
const manualFrom = manual.graph.node(manualEdge.u);
const manualTo = manual.graph.node(manualEdge.v);
const manualPoint = pointAtPolylineFraction([manualFrom, manualTo], 0.35);
const manualIncident = manual.addAccidentOnEdge(manualEdge.id, manualPoint, 1, false);
assert.equal(manualIncident.locationType, 'edge');
assert.equal(manualIncident.edgeId, manualEdge.id);
assert.ok(Math.abs(manualIncident.edgeFraction - 0.35) < 1e-6);
const manualRoutingGraph = manual.getDispatchGraph();
assert.equal(manual.graph.nodes.size, 6);
assert.equal(manual.graph.edges.size, 6);
assert.equal(manualRoutingGraph.nodes.size, 7);
assert.ok((await shortestPath(manualRoutingGraph, manual.stations[0].nodeId, manualIncident.routeNodeId)).reachable);

// Nếu geometry của cạnh được lưu ngược hướng u -> v, fraction vẫn phải tính từ u.
const reversedGeometry = makeConnectedState(4);
await reversedGeometry.runAutoStationPlacement(1, 1);
const reversedEdge = reversedGeometry.graph.edgeList()[0];
const reversedU = reversedGeometry.graph.node(reversedEdge.u);
const reversedV = reversedGeometry.graph.node(reversedEdge.v);
reversedEdge.geometry = [{ ...reversedV }, { ...reversedU }];
const expectedFromU = pointAtPolylineFraction([reversedU, reversedV], 0.32);
const reversedIncident = reversedGeometry.addAccidentOnEdge(reversedEdge.id, expectedFromU, 1, false);
assert.ok(Math.abs(reversedIncident.edgeFraction - 0.32) < 1e-6, 'fraction phải được chuẩn hóa theo hướng u -> v');
assert.ok(Math.hypot(reversedIncident.position.x - expectedFromU.x, reversedIncident.position.y - expectedFromU.y) < 1e-6);

// Hai tai nạn trên cùng một cạnh phải tạo hai đỉnh ảo đúng vị trí, không làm mất phần cạnh còn lại.
const sameEdge = makeConnectedState(5);
await sameEdge.runAutoStationPlacement(1, 2);
const sharedEdge = sameEdge.graph.edgeList()[0];
const sharedFrom = sameEdge.graph.node(sharedEdge.u);
const sharedTo = sameEdge.graph.node(sharedEdge.v);
for (const fraction of [0.28, 0.72]) {
  const point = pointAtPolylineFraction([sharedFrom, sharedTo], fraction);
  sameEdge.addAccidentOnEdge(sharedEdge.id, point, 1, false);
}
const sharedRoutingGraph = sameEdge.getDispatchGraph();
assert.equal(sharedEdge.id, sameEdge.accidents[0].edgeId);
assert.equal(sameEdge.accidents[0].edgeId, sameEdge.accidents[1].edgeId);
assert.equal(sharedRoutingGraph.nodes.size, sameEdge.graph.nodes.size + 2);
assert.equal(sharedRoutingGraph.edges.size, sameEdge.graph.edges.size + 2);
assert.notEqual(sameEdge.accidents[0].routeNodeId, sameEdge.accidents[1].routeNodeId);
assert.ok((await Promise.all(sameEdge.accidents.map((accident) =>
  shortestPath(sharedRoutingGraph, sameEdge.stations[0].nodeId, accident.routeNodeId)
))).every((route) => route.reachable));
const [firstVirtual, secondVirtual] = sameEdge.accidents.map((accident) => accident.routeNodeId);
const partFromU = sharedRoutingGraph.edgeList().find((edge) =>
  (edge.u === sharedEdge.u && edge.v === firstVirtual) || (edge.v === sharedEdge.u && edge.u === firstVirtual)
);
const partBetween = sharedRoutingGraph.edgeList().find((edge) =>
  (edge.u === firstVirtual && edge.v === secondVirtual) || (edge.v === firstVirtual && edge.u === secondVirtual)
);
const partToV = sharedRoutingGraph.edgeList().find((edge) =>
  (edge.u === secondVirtual && edge.v === sharedEdge.v) || (edge.v === secondVirtual && edge.u === sharedEdge.v)
);
assert.ok(partFromU && partBetween && partToV, 'hai vị trí tai nạn phải chia cạnh thành ba đoạn liên tiếp');
assert.ok(closeEnough(partFromU.lengthKm + partBetween.lengthKm + partToV.lengthKm, sharedEdge.lengthKm), 'nhiều điểm trên cùng cạnh vẫn phải bảo toàn tổng chiều dài');
assert.ok(closeEnough(partFromU.timeMin + partBetween.timeMin + partToV.timeMin, sharedEdge.timeMin), 'nhiều điểm trên cùng cạnh vẫn phải bảo toàn tổng thời gian');

// Số trạm thực tế phải đúng với K người dùng yêu cầu.
const mismatch = makeConnectedState(6);
await mismatch.runAutoStationPlacement(2, 1);
await assert.rejects(
  () => mismatch.randomizeAccidents(1, 1, 3),
  /Cần đặt đúng 3 trạm/,
  'phải từ chối nếu số trạm thực tế không bằng K đã yêu cầu'
);

// Bốn cạnh chỉ đủ bốn vị trí tai nạn ngẫu nhiên khác nhau.
const fourRoads = makeConnectedState(4);
await fourRoads.runAutoStationPlacement(3, 2);
await assert.rejects(
  () => fourRoads.randomizeAccidents(5, 5, 3),
  /Chỉ còn 4 đoạn đường/,
  'phải từ chối số vị trí tai nạn vượt số đoạn đường có thể tiếp cận'
);

await assert.rejects(
  () => mismatch.randomizeAccidents(2, 1, 2),
  /Tổng số người bị nạn phải từ 2 đến 2/,
  'tổng nạn nhân không được ít hơn số điểm tai nạn'
);

// Manual node/road incidents must share the same live-fleet patient limit.
const manualLimit = makeConnectedState(6);
await manualLimit.runAutoStationPlacement(1, 2);
const manualFreeNode = manualLimit.graph.nodeList().find((node) => !manualLimit.isStation(node.id));
const cappedNodeIncident = manualLimit.setAccident(manualFreeNode.id, 5, false);
assert.equal(cappedNodeIncident.totalPatients, 2, 'manual node incident must be clamped to the 2 available vehicles');
assert.equal(manualLimit.getActivePatientsCount(), 2);
const manualLimitEdge = manualLimit.graph.edgeList()[0];
const manualLimitPoint = pointAtPolylineFraction([manualLimit.graph.node(manualLimitEdge.u), manualLimit.graph.node(manualLimitEdge.v)], 0.5);
assert.throws(
  () => manualLimit.addAccidentOnEdge(manualLimitEdge.id, manualLimitPoint, 1, false),
  /2 xe cứu thương hiện có/,
  'manual roadside incidents must not exceed the total fleet size'
);
assert.equal(manualLimit.getActivePatientsCount(), 2);

// Do not allow removing a vehicle if that would leave fewer vehicles than active patients.
const fleetGuard = makeConnectedState(6);
await fleetGuard.runAutoStationPlacement(2, 2);
const guardNodes = fleetGuard.graph.nodeList().filter((node) => !fleetGuard.isStation(node.id));
fleetGuard.setAccident(guardNodes[0].id, 4, false);
const removedStation = fleetGuard.toggleStation(fleetGuard.stations[0].nodeId);
assert.equal(removedStation.blocked, true, 'station removal must be blocked if the fleet would be smaller than the patient batch');
assert.equal(fleetGuard.getPatientLimit(), 4);

const unresolved = makeConnectedState(6);
await unresolved.runAutoStationPlacement(2, 1);
const firstIncidentNode = unresolved.graph.nodeList().find((node) => !unresolved.isStation(node.id));
unresolved.setAccident(firstIncidentNode.id, 1, false);
await assert.rejects(
  () => unresolved.randomizeAccidents(1, 1, 2),
  /Vẫn còn tai nạn cũ chưa được giải quyết/,
  'không được âm thầm xóa tai nạn đang chờ cứu'
);

console.log('RANDOM ACCIDENT TESTS: PASS');
console.log(`Generated ${scenario.incidentCount} road incidents / ${scenario.totalVictims} victims; dispatched ${dispatch.dispatchedCount} vehicles.`);

// Smoke test với sơ đồ HCMUE giản lược theo bố cục đường thực tế.
const fs = await import('node:fs');
const samplePath = new URL('../web/data/hcmue_schematic_connected_network.json', import.meta.url);
const sampleData = JSON.parse(fs.readFileSync(samplePath, 'utf8'));
const hcmue = new AppState();
hcmue.loadRoadNetworkScenario(sampleData);
assert.equal(hcmue.readOnlyGraph, true, 'Sơ đồ HCMUE vẫn ở chế độ chỉ đọc; không mở công cụ sửa đỉnh/cạnh');
const hcmuePlacement = await hcmue.runAutoStationPlacement(2, 2);

// Chia một tuyến polyline tại điểm giữa đường phải bảo toàn tổng chiều dài và thời gian.
const splitSourceEdge = hcmue.graph.edgeList().find((edge) => edge.geometry?.length > 2);
assert.ok(splitSourceEdge, 'HCMUE phải có cạnh polyline được giản lược');
const splitGraph = new PlanarGraph();
splitGraph.restore(hcmue.graph.serialize());
const splitResult = splitGraph.splitEdgeAtFraction(splitSourceEdge.id, 0.43, 'TEST-ACC');
const splitLeft = splitGraph.edge(splitResult.leftEdgeId);
const splitRight = splitGraph.edge(splitResult.rightEdgeId);
assert.ok(closeEnough(splitLeft.lengthKm + splitRight.lengthKm, splitSourceEdge.lengthKm), 'tổng chiều dài sau tách phải bằng cạnh gốc');
assert.ok(closeEnough(splitLeft.timeMin + splitRight.timeMin, splitSourceEdge.timeMin), 'tổng thời gian sau tách phải bằng cạnh gốc');
assert.equal(Object.hasOwn(splitLeft, 'routeSegments'), false, 'cạnh sau tách chỉ dùng geometry riêng, không cần routeSegments');
assert.equal(Object.hasOwn(splitRight, 'routeSegments'), false, 'cạnh sau tách chỉ dùng geometry riêng, không cần routeSegments');
assert.ok(splitLeft.geometry.length >= 2 && splitRight.geometry.length >= 2, 'hai cạnh sau tách đều có polyline');
assert.ok(Math.hypot(splitLeft.geometry.at(-1).x - splitRight.geometry[0].x, splitLeft.geometry.at(-1).y - splitRight.geometry[0].y) < 1e-6, 'hai phần hình học phải gặp nhau đúng tại điểm tai nạn');

const hcmueBaseNodeCount = hcmue.graph.nodes.size;
const hcmueBaseEdgeCount = hcmue.graph.edges.size;
assert.equal(hcmue.graph.nodes.size, 26);
assert.equal(hcmue.graph.edges.size, 31);
assert.equal(hcmue.getPatientLimit(), 4);
// Every undirected road must be traversable in both directions.
for (const edge of hcmue.graph.edgeList()) {
  const forward = await shortestPath(hcmue.graph, edge.u, edge.v);
  const backward = await shortestPath(hcmue.graph, edge.v, edge.u);
  assert.ok(forward.reachable && backward.reachable, `road ${edge.id} must be two-way`);
}
const hcmueScenario = await hcmue.randomizeAccidents(3, 4, 2);
const hcmueDispatchGraph = hcmue.getDispatchGraph();
assert.equal(hcmue.graph.nodes.size, 26);
assert.equal(hcmue.graph.edges.size, 31);
assert.equal(hcmueScenario.incidentCount, 3);
assert.equal(hcmueScenario.totalVictims, 4);
assert.ok(hcmueScenario.incidents.every((incident) => Number.isFinite(incident.position.x) && Number.isFinite(incident.position.y)));
assert.equal(hcmueDispatchGraph.nodes.size, hcmueBaseNodeCount + 3);
assert.equal(hcmueDispatchGraph.edges.size, hcmueBaseEdgeCount + 3);
assert.ok(hcmue.accidents.every((incident) => hcmueDispatchGraph.hasNode(incident.routeNodeId)));
assert.equal(hcmue.graph.nodes.size, hcmueBaseNodeCount, 'đồ thị HCMUE không bị thay đổi khi thêm đỉnh tai nạn tạm');
assert.equal(hcmue.graph.edges.size, hcmueBaseEdgeCount, 'đồ thị HCMUE không bị chia cạnh gốc khi thêm tai nạn');
assert.equal(hcmue.readOnlyGraph, true, 'sinh tai nạn không được mở khóa chỉnh sửa đồ thị HCMUE');
const hcmueDispatch = await hcmue.startDispatchSimulation();
assert.ok(hcmueDispatch.dispatchedCount > 0);
assert.equal(hcmueDispatch.shortage, false, '4 xe phải đủ phục vụ tối đa 4 bệnh nhân trong một lượt');
assert.equal(hcmueDispatch.waitingCount, 0, 'không còn bệnh nhân chờ lượt điều phối tiếp theo');
assert.equal(hcmueDispatch.dispatchedCount, 4, 'mỗi bệnh nhân phải có một xe được phân công');
assert.equal(hcmue.fleet.filter((vehicle) => vehicle.stage === 'EN_ROUTE').length, hcmueDispatch.dispatchedCount);
console.log(`HCMUE connected network PASS: ${hcmue.graph.nodes.size} nodes, ${hcmue.graph.edges.size} roads, ${hcmuePlacement.k} stations, ${hcmueScenario.incidentCount} roadside incidents, ${hcmueDispatch.dispatchedCount} vehicles dispatched, no waiting patients.`);
