// test_vehicle_return.mjs — Xe phải đưa bệnh nhân về đúng bệnh viện gốc.
// Chạy: node tests/test_vehicle_return.mjs
import assert from 'node:assert/strict';
import {
  ON_SCENE_DURATION_MIN,
  VEHICLE_STAGE,
  reverseRoute,
  tickSingleShotFrame,
} from '../web/js/core/dispatch.js';

const start = { x: 0, y: 0 };
const middle = { x: 50, y: 0 };
const end = { x: 100, y: 0 };
const route = {
  reachable: true,
  timeMin: 2,
  timeH: 2 / 60,
  lengthKm: 1,
  nodes: [10, 20, 30],
  edges: [100, 200],
  path: [start, middle, end],
  geometryPath: [start, middle, end],
  legs: [
    { edgeId: 100, timeMin: 1, cumulativeMin: 1, geometry: [start, middle], fromPos: start, toPos: middle },
    { edgeId: 200, timeMin: 1, cumulativeMin: 2, geometry: [middle, end], fromPos: middle, toPos: end },
  ],
};

const reversed = reverseRoute(route);
assert.deepEqual(reversed.nodes, [30, 20, 10]);
assert.deepEqual(reversed.edges, [200, 100]);
assert.deepEqual(reversed.geometryPath, [end, middle, start]);
assert.deepEqual(reversed.legs.map((leg) => leg.cumulativeMin), [1, 2]);
assert.deepEqual(reversed.legs[0].geometry, [end, middle]);

const incident = {
  totalPatients: 1,
  rescuedCount: 0,
  assignedCount: 1,
  waitingPatients: 0,
  remainingPatients: 1,
  status: 'ACTIVE',
};
const vehicle = {
  id: 'AMB-01',
  homeStationNodeId: 10,
  homeStationNumber: 2,
  homeStationCode: 'S2',
  currentStationNodeId: 10,
  currentStationNumber: 2,
  currentStationCode: 'S2',
  stage: VEHICLE_STAGE.EN_ROUTE,
  activeRoute: route,
  routeElapsedMin: 0,
  onSceneElapsedMin: 0,
  rescueApplied: false,
  missionComplete: false,
  carryingVictim: false,
  plannedRescue: 1,
  tripsCompleted: 0,
  targetAccidentNodeId: 30,
  targetAccidentLabel: 'Tai nạn A',
  targetIncident: incident,
  x: 0,
  y: 0,
  angle: 0,
};
const fleet = [vehicle];
const stations = [{ nodeId: 10, number: 2, available: 0, capacity: 1 }];
const accidents = [incident];
const sim = { timeMin: 0, totalRescued: 0, running: true, paused: false, completed: false, rescueFinishTimeMin: null };
const state = { fleet, accidents, stations, sim };

// 1) Xe đi từ bệnh viện gốc tới hiện trường.
let events = tickSingleShotFrame(2.1, state);
assert.equal(vehicle.stage, VEHICLE_STAGE.ON_SCENE);
assert.ok(events.some((event) => event.type === 'vehicle_arrived'));
assert.equal(incident.rescuedCount, 0, 'chưa được tính là đã cứu khi xe mới tới hiện trường');

// 2) Xe tiếp nhận bệnh nhân và bắt đầu quay lại đúng bệnh viện S2.
events = tickSingleShotFrame(ON_SCENE_DURATION_MIN + 0.01, state);
assert.equal(vehicle.stage, VEHICLE_STAGE.RETURNING);
assert.equal(vehicle.carryingVictim, true);
assert.equal(vehicle.activeRoute.path[0].x, end.x, 'tuyến về phải bắt đầu tại hiện trường');
assert.equal(vehicle.activeRoute.path.at(-1).x, start.x, 'tuyến về phải kết thúc tại bệnh viện gốc');
assert.equal(incident.rescuedCount, 0, 'chỉ tính đã đưa về bệnh viện sau khi xe về tới nơi');
assert.equal(incident.assignedCount, 1, 'nạn nhân vẫn được giữ chỗ trong lúc vận chuyển');
assert.ok(events.some((event) => event.type === 'patient_loaded'));

// 3) Xe về tới bệnh viện gốc, hoàn tất giao bệnh nhân và sẵn sàng cho lượt sau.
events = tickSingleShotFrame(2.1, state);
assert.equal(vehicle.stage, VEHICLE_STAGE.IDLE);
assert.equal(vehicle.currentStationNodeId, vehicle.homeStationNodeId);
assert.equal(vehicle.carryingVictim, false);
assert.equal(vehicle.activeRoute, null);
assert.equal(vehicle.tripsCompleted, 1);
assert.equal(incident.rescuedCount, 1);
assert.equal(incident.assignedCount, 0);
assert.equal(incident.status, 'RESOLVED');
assert.equal(sim.totalRescued, 1);
assert.equal(stations[0].available, 1, 'xe đã quay về thì phải được tính là xe sẵn sàng ở trạm gốc');
assert.ok(events.some((event) => event.type === 'rescue_complete'));
assert.ok(events.some((event) => event.type === 'mission_complete'));
assert.equal(sim.running, false);

console.log('VEHICLE RETURN TESTS: PASS');
