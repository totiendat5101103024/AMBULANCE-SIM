// test_randomize_accidents_race.mjs — Tái hiện race condition trong randomizeAccidents().
// Chạy: node tests/test_randomize_accidents_race.mjs
//
// Kịch bản: randomizeAccidents() đang chờ refreshReachability() thì Demo chuyển
// sang RUNNING. Hàm phải từ chối, không được reset sim, không được đổi fleet và
// không được xóa/thay danh sách tai nạn.
import assert from 'node:assert/strict';
import { AppState, ACCIDENT_EDIT_LOCK_MESSAGE } from '../web/js/state.js';
import { initAmbulanceCore } from '../web/js/adapters/ambulance_wasm.js';
import { INCIDENT_STATUS, syncIncidentMetrics } from '../web/js/core/dispatch.js';

await initAmbulanceCore();

const LOCK_RE = /Không thể thêm tai nạn khi Demo đang chạy/;
const SUPERSEDED_RE = /bị thay thế/;

function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function makeState(nodeCount = 6) {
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

async function makePreparedState(nodeCount = 6) {
  const state = makeState(nodeCount);
  await state.runAutoStationPlacement(2, 2);
  const freeNode = state.graph.nodeList().find((node) => !state.isStation(node.id));
  assert.ok(freeNode, 'cần một đỉnh không phải trạm để kiểm thử');
  return { state, freeNode };
}

const accidentSnapshot = (state) => JSON.stringify(
  state.accidents.map((a) => [a.id, a.totalPatients, a.rescuedCount, a.assignedCount, a.status])
);
const fleetSnapshot = (state) => JSON.stringify(
  state.fleet.map((v) => [v.id, v.stage, v.routeElapsedMin, v.missionComplete])
);
const simSnapshot = (state) => JSON.stringify({
  running: state.sim.running,
  paused: state.sim.paused,
  completed: state.sim.completed,
  timeMin: state.sim.timeMin,
  totalRescued: state.sim.totalRescued,
});
// Trạng thái "đang chờ" kiểm tra bằng một microtask: nếu Promise đã settle
// thì randomizeAccidents() đã chạy tiếp trước khi ta giải phóng cổng.
async function assertStillPending(promise, message) {
  let settled = false;
  promise.then(() => { settled = true; }, () => { settled = true; });
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(settled, false, message);
}

// ---------------------------------------------------------------------------
// Race 1 (bắt buộc): Demo chuyển RUNNING trong lúc refreshReachability() chờ.
// ---------------------------------------------------------------------------
{
  const { state, freeNode } = await makePreparedState();

  // Một tai nạn đã RESOLVED để phát hiện việc danh sách bị xóa/ghi đè.
  const resolved = state.setAccident(freeNode.id, 1, false);
  resolved.rescuedCount = 1;
  resolved.assignedCount = 0;
  syncIncidentMetrics(resolved);
  assert.equal(resolved.status, INCIDENT_STATUS.RESOLVED, 'chuẩn bị: tai nạn phải ở trạng thái RESOLVED');

  // Tính reachable thật trước, sau đó thay bằng Promise trì hoãn.
  const reachable = await state.refreshReachability();
  assert.ok(reachable.size > 0, 'chuẩn bị: phải có đỉnh tiếp cận được');
  const gate = deferred();
  state.refreshReachability = () => gate.promise;

  const pending = state.randomizeAccidents(1, 1, 2);
  await assertStillPending(
    pending,
    'randomizeAccidents() phải còn đang chờ refreshReachability() trước khi giải phóng Promise'
  );

  // Trong lúc chờ: phiên Demo chuyển sang RUNNING với xe đang di chuyển.
  const vehicle = state.fleet[0];
  state.sim.running = true;
  state.sim.paused = false;
  state.sim.completed = false;
  state.sim.timeMin = 1.25;
  state.sim.totalRescued = 2;
  vehicle.stage = 'EN_ROUTE';
  vehicle.routeElapsedMin = 0.5;
  vehicle.missionComplete = false;

  const accidentsBefore = accidentSnapshot(state);
  const fleetBefore = fleetSnapshot(state);
  const simBefore = simSnapshot(state);
  const nextIncidentIdBefore = state.nextIncidentId;
  const activeBefore = state.getActivePatientsCount();

  gate.resolve(reachable);

  await assert.rejects(
    pending,
    (error) => {
      assert.equal(error.message, ACCIDENT_EDIT_LOCK_MESSAGE, 'Random phải báo đúng ACCIDENT_EDIT_LOCK_MESSAGE');
      return LOCK_RE.test(error.message);
    },
    'Random phải bị từ chối khi Demo chuyển RUNNING trong lúc await'
  );

  assert.equal(state.sim.running, true, 'sim.running phải giữ nguyên true');
  assert.equal(simSnapshot(state), simBefore, 'toàn bộ trạng thái mô phỏng phải giữ nguyên');
  assert.equal(state.sim.paused, false, 'sim.paused không được bị reset');
  assert.equal(state.sim.completed, false, 'sim.completed không được bị reset');
  assert.equal(state.sim.timeMin, 1.25, 'sim.timeMin của phiên đang chạy không được bị reset');
  assert.equal(state.sim.totalRescued, 2, 'sim.totalRescued của phiên đang chạy không được bị reset');
  assert.equal(state.fleet[0], vehicle, 'fleet không được bị rebuild/reset');
  assert.equal(vehicle.stage, 'EN_ROUTE', 'xe phải giữ nguyên trạng thái EN_ROUTE');
  assert.equal(fleetSnapshot(state), fleetBefore, 'toàn bộ fleet phải giữ nguyên');
  assert.equal(accidentSnapshot(state), accidentsBefore, 'danh sách tai nạn phải giữ nguyên');
  assert.equal(state.accidents.length, 1);
  assert.equal(state.accidents[0].status, INCIDENT_STATUS.RESOLVED);
  assert.equal(state.accidents.some((a) => a.source === 'random' || a.randomScenario), false,
    'không được ghi dữ liệu Random mới vào phiên Demo đang chạy');
  assert.equal(state.nextIncidentId, nextIncidentIdBefore,
    'không được cấp id cho dữ liệu Random mới');
  assert.equal(state.getActivePatientsCount(), activeBefore,
    'tổng số nạn nhân của phiên Demo không được thay đổi');
}

// ---------------------------------------------------------------------------
// Race 2: hai lần Random chồng nhau — chỉ thao tác mới nhất được commit.
// ---------------------------------------------------------------------------
{
  const { state } = await makePreparedState();
  const reachable = await state.refreshReachability();

  const gates = [deferred(), deferred()];
  let callIndex = 0;
  state.refreshReachability = () => gates[callIndex++].promise;

  const first = state.randomizeAccidents(1, 1, 2);
  const second = state.randomizeAccidents(1, 1, 2);
  assert.equal(callIndex, 2, 'chuẩn bị: cả hai lần gọi phải đang chờ refreshReachability');
  await assertStillPending(first, 'lần gọi cũ phải còn đang chờ');
  await assertStillPending(second, 'lần gọi mới phải còn đang chờ');

  const simBefore = simSnapshot(state);
  const nextIncidentIdBefore = state.nextIncidentId;

  // Lần gọi cũ hoàn tất trước nhưng đã bị lần mới hơn thay thế.
  gates[0].resolve(reachable);
  await assert.rejects(first, SUPERSEDED_RE, 'lần gọi cũ phải bị hủy khi có lần gọi mới hơn');
  assert.equal(state.accidents.length, 0, 'lần gọi cũ không được commit danh sách tai nạn');
  assert.equal(state.nextIncidentId, nextIncidentIdBefore,
    'lần gọi cũ không được cấp id cho dữ liệu Random');
  assert.equal(state.accidents.some((a) => a.source === 'random' || a.randomScenario), false,
    'lần gọi cũ không được ghi dữ liệu Random');
  assert.equal(simSnapshot(state), simBefore, 'lần gọi cũ không được reset trạng thái mô phỏng');
  await assertStillPending(second, 'lần gọi mới vẫn phải chờ cổng của nó');

  gates[1].resolve(reachable);
  const secondResult = await second;
  assert.equal(state.accidents.length, 1, 'lần gọi mới nhất phải commit đúng 1 hiện trường');
  assert.deepEqual(
    state.accidents.map((a) => a.id),
    secondResult.incidents.map((i) => i.id),
    'danh sách cuối cùng phải thuộc lần gọi mới nhất'
  );
}

console.log('RANDOMIZE ACCIDENTS RACE TESTS: PASS');
console.log('Demo chuyển RUNNING trong lúc await bị từ chối; hai lần Random chồng nhau chỉ commit lần mới nhất.');
