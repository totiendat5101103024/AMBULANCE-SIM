// ambulance_wasm.js — Adapter duy nhất giữa Web và lõi C++ biên dịch WebAssembly.
//
// Quy tắc của bản rút gọn:
//   - Mọi kết quả Dijkstra / K-Center Exact / Greedy Dispatch đều đến từ C++.
//   - JavaScript không có fallback thuật toán. WASM lỗi thì ném Error và UI báo rõ.
//   - Adapter chỉ chuyển JSON của C++ thành cấu trúc render được (legs/geometry)
//     dựa trên edge ID do C++ trả về.

let modulePromise = null;
let core = null;
let loadedSignature = '';
let lastMatrix = null;
let lastMatrixSignature = '';

function requireCore() {
  if (!core) {
    throw new Error('Lõi WASM chưa sẵn sàng. Hãy chờ quá trình nạp hoàn tất.');
  }
  return core;
}

function parseResponse(raw, method) {
  let data;
  try {
    data = JSON.parse(raw);
  } catch (_) {
    throw new Error(`WASM trả về JSON không hợp lệ ở ${method}().`);
  }
  if (!data || data.ok !== true) {
    throw new Error(data?.error || `WASM báo lỗi không xác định ở ${method}().`);
  }
  return data;
}

// Nạp module Emscripten đúng một lần. Promise được cache để tránh nạp lặp.
export function initAmbulanceCore() {
  if (!modulePromise) {
    modulePromise = (async () => {
      const imported = await import('../../wasm/ambulance.js');
      const factory = imported.default || imported.createAmbulanceModule;
      if (typeof factory !== 'function') {
        throw new Error('Không tìm thấy hàm khởi tạo module WASM.');
      }
      const module = await factory();
      if (typeof module.CoreApi !== 'function') {
        throw new Error('Module WASM thiếu lớp CoreApi. Hãy build lại web/wasm/ambulance.js.');
      }
      core = new module.CoreApi();
      return core;
    })().catch((error) => {
      modulePromise = null;
      core = null;
      throw error;
    });
  }
  return modulePromise;
}

export function isCoreReady() {
  return core !== null;
}

export function backendLabel() {
  return core ? 'wasm-cpp' : 'wasm-loading';
}

function nodePayload(graph) {
  return graph.nodeList().map((node) => ({
    id: node.id,
    x: node.x,
    y: node.y,
    label: node.label || `N${node.id}`,
    isIntersection: Boolean(node.isIntersection),
  }));
}

function edgePayload(graph) {
  return graph.edgeList().map((edge) => ({
    id: edge.id,
    u: edge.u,
    v: edge.v,
    lengthKm: Number(edge.lengthKm),
    timeMin: Number(edge.timeMin),
    roadType: edge.typeName || 'local',
  }));
}

function graphSignature(graph) {
  const nodes = graph.nodeList().map((n) => `${n.id}:${n.x.toFixed(6)}:${n.y.toFixed(6)}`).join(',');
  const edges = graph.edgeList()
    .map((e) => `${e.id}:${e.u}:${e.v}:${Number(e.timeMin).toFixed(9)}:${Number(e.lengthKm).toFixed(9)}`)
    .join(',');
  return `${nodes}|${edges}`;
}

// Đồng bộ đồ thị hiện tại sang C++. Nếu đồ thị đổi (vẽ, xoá, tách cạnh tai nạn),
// lần gọi kế tiếp sẽ nạp lại để tránh kết quả cũ.
export function ensureGraphLoaded(graph) {
  const api = requireCore();
  const signature = graphSignature(graph);
  if (signature === loadedSignature) return api;
  const payload = JSON.stringify({ nodes: nodePayload(graph), edges: edgePayload(graph) });
  parseResponse(api.loadGraph(payload), 'loadGraph');
  loadedSignature = signature;
  lastMatrix = null;
  lastMatrixSignature = '';
  return api;
}

function edgeGeometry(graph, edge, fromNodeId) {
  const fromNode = graph.node(fromNodeId);
  const toNodeId = edge.u === fromNodeId ? edge.v : edge.u;
  const toNode = graph.node(toNodeId);
  if (!fromNode || !toNode) return null;

  let points = Array.isArray(edge.geometry) && edge.geometry.length >= 2
    ? edge.geometry.map((point) => ({ x: Number(point.x), y: Number(point.y) }))
    : [{ x: fromNode.x, y: fromNode.y }, { x: toNode.x, y: toNode.y }];

  const first = points[0];
  const last = points[points.length - 1];
  const distToFromFirst = Math.hypot(first.x - fromNode.x, first.y - fromNode.y);
  const distToFromLast = Math.hypot(last.x - fromNode.x, last.y - fromNode.y);
  if (distToFromLast < distToFromFirst) points = points.slice().reverse();
  return points;
}

// Chuyển kết quả C++ (nodes/edges/timeMin) thành cấu trúc renderer đang dùng.
export function buildRenderablePath(graph, payload) {
  if (!payload.reachable) {
    return { reachable: false, timeMin: null, timeH: null, lengthKm: 0, nodes: [], edges: [], path: [], legs: [], geometryPath: [] };
  }

  const nodeIds = Array.isArray(payload.nodes) ? payload.nodes : [];
  const edgeIds = Array.isArray(payload.edges) ? payload.edges : [];
  const legs = [];
  const geometryPath = [];
  let cumulativeMin = 0;
  let lengthKm = 0;

  for (let i = 0; i < edgeIds.length; i += 1) {
    const edgeId = edgeIds[i];
    const edge = graph.edge(edgeId);
    const fromNodeId = nodeIds[i];
    const toNodeId = nodeIds[i + 1];
    if (!edge || fromNodeId === undefined || toNodeId === undefined) continue;

    const points = edgeGeometry(graph, edge, fromNodeId);
    if (!points) continue;
    const legTime = Number(edge.timeMin);
    cumulativeMin += legTime;
    lengthKm += Number(edge.lengthKm);
    legs.push({
      edgeId,
      timeMin: legTime,
      cumulativeMin,
      geometry: points,
      fromPos: points[0],
      toPos: points[points.length - 1],
    });
    for (let p = 0; p < points.length; p += 1) {
      if (geometryPath.length > 0 && p === 0) continue;
      geometryPath.push(points[p]);
    }
  }

  const path = nodeIds
    .map((id) => graph.node(id))
    .filter(Boolean)
    .map((node) => ({ x: node.x, y: node.y }));

  const timeMin = Number(payload.timeMin);
  return {
    reachable: true,
    timeMin,
    timeH: timeMin / 60,
    lengthKm: Number(payload.lengthKm ?? lengthKm),
    nodes: nodeIds,
    edges: edgeIds,
    path,
    legs,
    geometryPath,
  };
}

export async function shortestPath(graph, sourceId, targetId) {
  const api = ensureGraphLoaded(graph);
  const response = parseResponse(api.shortestPath(sourceId, targetId), 'shortestPath');
  return buildRenderablePath(graph, response);
}

export async function distanceMatrix(graph) {
  const api = ensureGraphLoaded(graph);
  const signature = graphSignature(graph);
  if (lastMatrix && lastMatrixSignature === signature) return lastMatrix;

  const response = parseResponse(api.distanceMatrix(), 'distanceMatrix');
  const indexOf = new Map();
  response.nodeIds.forEach((id, index) => indexOf.set(id, index));
  lastMatrix = {
    nodeIds: response.nodeIds,
    indexOf,
    timeMin: response.timeMin,
    signature,
  };
  lastMatrixSignature = signature;
  return lastMatrix;
}

export async function placeStationsExact(graph, k) {
  const api = ensureGraphLoaded(graph);
  const response = parseResponse(api.placeStationsExact(k), 'placeStationsExact');
  const assignment = new Map(
    response.assignments.map((item) => [item.nodeId, { stationNodeId: item.stationNodeId, timeMin: item.timeMin }])
  );
  return {
    exact: true,
    objective: 'k-center',
    k: response.k,
    stationNodeIds: response.stationNodeIds,
    maxTimeMin: response.maxTimeMin,
    assignments: response.assignments,
    assignment,
  };
}

// payload accidents: [{ incident, routeNodeId, totalPatients, rescuedCount, assignedCount }]
export async function runGreedyDispatch(dispatchGraph, stations, accidents) {
  const api = ensureGraphLoaded(dispatchGraph);

  const stationPayload = stations.map((station) => ({
    nodeId: station.nodeId,
    number: station.number,
    capacity: station.capacity,
    available: station.available,
  }));

  const accidentPayload = accidents.map((item) => ({
    nodeId: item.routeNodeId,
    totalPatients: item.totalPatients,
    rescuedCount: item.rescuedCount,
    assignedCount: item.assignedCount,
  }));

  const response = parseResponse(
    api.runGreedyDispatch(JSON.stringify({ stations: stationPayload, accidents: accidentPayload })),
    'runGreedyDispatch'
  );

  const routes = response.routes.map((route) => {
    const input = accidents.find((item) => item.routeNodeId === route.accidentNodeId);
    return {
      vehicleId: route.vehicleId,
      stationNodeId: route.stationNodeId,
      accidentNodeId: route.accidentNodeId,
      incident: input?.incident || null,
      path: buildRenderablePath(dispatchGraph, route),
    };
  });

  const accidentsOut = response.accidents.map((outcome, index) => ({
    ...outcome,
    incident: accidents[index]?.incident || null,
    routeNodeId: accidents[index]?.routeNodeId ?? outcome.nodeId,
  }));

  return {
    routes,
    accidents: accidentsOut,
    stationUpdates: response.stationUpdates,
    shortage: Boolean(response.shortage),
    totalVictims: response.totalVictims,
    totalDispatched: response.totalDispatched,
    totalTimeMin: response.totalTimeMin,
    maxTimeMin: response.maxTimeMin,
    warnings: response.warnings || [],
  };
}
