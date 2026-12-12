// test_demo_accident_lock.mjs — Demo RUNNING phải khóa mọi đường thêm/đổi danh sách tai nạn.
// Chạy: node tests/test_demo_accident_lock.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { AppState, ACCIDENT_EDIT_LOCK_MESSAGE } from '../web/js/state.js';
import { initAmbulanceCore } from '../web/js/adapters/ambulance_wasm.js';
import { pointAtPolylineFraction } from '../web/js/core/geometry.js';
import { tickSingleShotFrame } from '../web/js/core/dispatch.js';

await initAmbulanceCore();

const LOCK_RE = /Không thể thêm tai nạn khi Demo đang chạy/;
const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');

assert.equal(
  ACCIDENT_EDIT_LOCK_MESSAGE,
  'Không thể thêm tai nạn khi Demo đang chạy. Vui lòng kết thúc hoặc Reset Demo để thiết lập lại danh sách tai nạn.',
  'thông điệp khóa phải thống nhất giữa data layer và UI'
);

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
  const freeNodes = state.graph.nodeList().filter((node) => !state.isStation(node.id));
  assert.ok(freeNodes.length >= 2, 'cần ít nhất 2 đỉnh không phải trạm để kiểm thử');
  return { state, freeNodes };
}

const accidentSnapshot = (state) => JSON.stringify(
  state.accidents.map((a) => [
    a.id,
    a.locationType,
    a.totalPatients,
    a.rescuedCount,
    a.assignedCount,
    a.status,
  ])
);

// ---------------------------------------------------------------------------
// T01 / T02 — trước khi Start Demo vẫn được thêm và xóa tai nạn.
// ---------------------------------------------------------------------------
{
  const { state, freeNodes } = await makePreparedState();
  const incident = state.setAccident(freeNodes[0].id, 2, false);
  assert.equal(incident?.totalPatients, 2, 'T01: thêm tai nạn trước khi Start phải thành công');
  assert.equal(state.accidents.length, 1);
  assert.equal(state.removeAccident(incident.id, false), true, 'T02: xóa tai nạn trước khi Start phải thành công');
  assert.equal(state.accidents.length, 0);
}

// ---------------------------------------------------------------------------
// T03 — Random accidents chạy bình thường; sau khi RUNNING thì random bị từ chối.
// ---------------------------------------------------------------------------
{
  const { state } = await makePreparedState();
  const scenario = await state.randomizeAccidents(2, 3, 2);
  assert.equal(scenario.incidentCount, 2, 'T03: random phải tạo đúng 2 hiện trường');
  assert.equal(scenario.totalVictims, 3);
  const dispatch = await state.startDispatchSimulation();
  assert.ok(dispatch.dispatchedCount > 0, 'T03: random accidents phải xuất kích được');
  assert.equal(state.sim.running, true, 'Demo phải chuyển sang RUNNING');
  await assert.rejects(() => state.randomizeAccidents(1, 1, 2), LOCK_RE, 'T03/T07: random khi RUNNING phải bị từ chối');
  state.resetSimulation(false);
  assert.equal(state.sim.running, false);
}

// ---------------------------------------------------------------------------
// T04–T10 — tai nạn chỉ định, khóa khi RUNNING, Reset và chạy lại.
// ---------------------------------------------------------------------------
{
  const { state, freeNodes } = await makePreparedState();
  const edge = state.graph.edgeList()[0];
  const from = state.graph.node(edge.u);
  const to = state.graph.node(edge.v);
  const edgePoint = pointAtPolylineFraction([from, to], 0.5);

  const edgeIncident = state.addAccidentOnEdge(edge.id, edgePoint, 1, false);
  const nodeIncident = state.setAccident(freeNodes[0].id, 2, false);
  assert.ok(edgeIncident && nodeIncident, 'T04: phải tạo được cả tai nạn trên cạnh và tại đỉnh');

  const dispatch1 = await state.startDispatchSimulation();
  assert.ok(dispatch1.dispatchedCount > 0, 'T04: tai nạn chỉ định phải xuất kích được');
  assert.equal(state.sim.running, true);
  const snapshotBefore = accidentSnapshot(state);

  // T05 + T07: gọi thẳng hàm thêm tai nạn tại đỉnh.
  assert.throws(
    () => state.setAccident(freeNodes[1].id, 1, false),
    LOCK_RE,
    'T05/T07: setAccident khi RUNNING phải bị từ chối'
  );

  // T06 + T07: mô phỏng click bản đồ lên thân đường -> addAccidentOnEdge.
  assert.throws(
    () => state.addAccidentOnEdge(edge.id, pointAtPolylineFraction([from, to], 0.7), 1, false),
    LOCK_RE,
    'T06/T07: addAccidentOnEdge khi RUNNING phải bị từ chối'
  );

  // Các đường chỉnh/xóa danh sách khác cũng phải bị chặn.
  assert.equal(state.setEdgeAccidentTotal(edgeIncident.id, 5, false), null, 'T07: setEdgeAccidentTotal phải bị chặn');
  assert.equal(state.removeAccident(edgeIncident.id, false), false, 'T07: removeAccident phải bị chặn');
  assert.equal(state.clearAllAccidents(), false, 'T07: clearAllAccidents phải bị chặn');
  assert.equal(state.undo(), false, 'T07: Undo không được đổi danh sách tai nạn khi RUNNING');
  const graphSizeBefore = `${state.graph.nodes.size}|${state.graph.edges.size}`;
  state.deleteNodeById(freeNodes[1].id, false);
  state.deleteSelectedNodes();
  state.deleteEdgeById(edge.id);
  assert.equal(
    `${state.graph.nodes.size}|${state.graph.edges.size}`,
    graphSizeBefore,
    'T07: xóa đỉnh/cạnh không được làm thay đổi gián tiếp danh sách tai nạn khi RUNNING'
  );

  // T12 (dự án không có Stop riêng): tạm dừng vẫn thuộc phiên RUNNING nên vẫn khóa.
  state.sim.paused = true;
  assert.throws(() => state.setAccident(freeNodes[1].id, 1, false), LOCK_RE, 'T12: Pause vẫn phải khóa thêm tai nạn');
  state.sim.paused = false;

  assert.equal(accidentSnapshot(state), snapshotBefore, 'T08: danh sách tai nạn phải giữ nguyên trong lúc RUNNING');

  // T09: Reset mở khóa thiết lập tai nạn.
  state.resetSimulation(false);
  assert.equal(state.sim.running, false);
  assert.equal(state.isAccidentEditingLocked(), false, 'T09: Reset phải mở khóa thiết lập tai nạn');
  const afterReset = state.setAccident(freeNodes[1].id, 1, false);
  assert.ok(afterReset, 'T09: phải thêm được tai nạn sau Reset');

  // T10: chạy Demo lần thứ hai với dữ liệu mới.
  const dispatch2 = await state.startDispatchSimulation();
  assert.ok(dispatch2.dispatchedCount > 0, 'T10: Demo lần hai phải chạy bình thường');
  assert.equal(state.sim.running, true);
  state.resetSimulation(false);
}

// ---------------------------------------------------------------------------
// T11 — Demo hoàn thành tự nhiên cũng phải mở khóa thiết lập tai nạn.
// ---------------------------------------------------------------------------
{
  const { state, freeNodes } = await makePreparedState();
  state.setAccident(freeNodes[0].id, 1, false);
  const dispatch = await state.startDispatchSimulation();
  assert.ok(dispatch.dispatchedCount > 0);

  for (let i = 0; i < 2000 && !state.sim.completed; i += 1) {
    tickSingleShotFrame(0.5, state);
  }
  assert.equal(state.sim.completed, true, 'T11: Demo phải hoàn thành tự nhiên');
  assert.equal(state.sim.running, false);
  assert.equal(state.isAccidentEditingLocked(), false, 'T11: COMPLETED phải mở khóa thiết lập tai nạn');
  assert.ok(state.fleet.every((v) => v.stage === 'IDLE'), 'T11: tất cả xe phải trở về trạng thái sẵn sàng tại bệnh viện gốc');
  assert.ok(state.fleet.every((v) => v.currentStationNodeId === v.homeStationNodeId), 'T11: mỗi xe phải về đúng trạm xuất phát của nó');
  assert.equal(state.isGraphLocked(), false, 'T11: đồ thị được mở khóa khi toàn bộ xe đã về trạm');

  const newNodeIncident = state.setAccident(freeNodes[1].id, 1, false);
  assert.equal(newNodeIncident?.status, 'ACTIVE', 'T11: phải thêm được tai nạn tại đỉnh sau khi hoàn tất');

  const edge = state.graph.edgeList()[0];
  const from = state.graph.node(edge.u);
  const to = state.graph.node(edge.v);
  const edgeIncident = state.addAccidentOnEdge(edge.id, pointAtPolylineFraction([from, to], 0.45), 1, false);
  assert.ok(edgeIncident, 'T11: phải thêm được tai nạn trên cạnh sau khi hoàn tất');
  state.resetSimulation(false);
}

// ---------------------------------------------------------------------------
// UI wiring: canvas, toolbar và panel đều phải tham chiếu cùng nguồn khóa.
// ---------------------------------------------------------------------------
const mainSource = read('../web/js/main.js');
const toolbarSource = read('../web/js/ui/toolbar.js');
const panelsSource = read('../web/js/ui/panels.js');
const stateSource = read('../web/js/state.js');

assert.match(mainSource, /if \(st\.isAccidentEditingLocked\(\)\)/, 'T06: canvas phải chặn click đặt tai nạn khi RUNNING');
assert.match(toolbarSource, /const simLocked = isAccident \? accidentLocked : locked;/, 'toolbar phải khóa nút Tai nạn khi RUNNING');
assert.match(toolbarSource, /btnInspVicPlus/, 'toolbar phải có khóa stepper nạn nhân');
assert.match(panelsSource, /const accidentLocked = this\.state\.isAccidentEditingLocked\(\);/, 'panel phải khóa danh sách tai nạn khi RUNNING');
assert.match(panelsSource, /'inputRandomAccidentCount', 'inputRandomVictims', 'btnClearAllAccidents'/, 'panel phải khóa các điều khiển thiết lập/xóa tai nạn');
assert.match(stateSource, /isAccidentEditingLocked\(\) \{\s*return this\.sim\.running;\s*\}/, 'nguồn khóa phải là trạng thái RUNNING hiện có');

console.log('DEMO ACCIDENT LOCK TESTS: PASS');
console.log('T01–T12: thêm/xóa trước Start, Random, chỉ định, RUNNING khóa, Reset và COMPLETED mở khóa.');
