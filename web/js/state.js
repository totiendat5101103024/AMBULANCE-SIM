// state.js — Quản lý trạng thái toàn cục AMBULANCE-SIM, vòng đời sự cố ACTIVE/RESOLVED & lịch sử Undo (Ctrl+Z)

import { PX_PER_KM, MERGE_RADIUS, TJUNC_RADIUS, ROAD_TYPES, distance, closestPointOnPolyline, pointAtPolylineFraction } from './core/geometry.js';
import { PlanarGraph, addNodeWithSnap, insertRoadPlanar } from './core/planar_insert.js';
import { extractClosedFaces } from './core/planar_faces.js';
import { analyzeGraph } from './core/graph_stats.js';
import * as ambulanceCore from './adapters/ambulance_wasm.js';
import {
  MAX_VEHICLES_PER_STATION,
  MAX_ACTIVE_PATIENTS_PER_BATCH,
  INCIDENT_STATUS,
  VEHICLE_STAGE,
  createIncident,
  syncIncidentMetrics,
  buildFleetFromStations,
  applyDispatchPlan,
  recomputeStationAvailability,
} from './core/dispatch.js';

const MAX_UNDO = 50;

// Thông điệp dùng chung cho mọi đường thêm tai nạn khi Demo đang chạy.
export const ACCIDENT_EDIT_LOCK_MESSAGE =
  'Không thể thêm tai nạn khi Demo đang chạy. Vui lòng kết thúc hoặc Reset Demo để thiết lập lại danh sách tai nạn.';


function edgeGeometryFromUToV(graph, edge) {
  const nodeU = graph.node(edge.u);
  const nodeV = graph.node(edge.v);
  const points = Array.isArray(edge.geometry) && edge.geometry.length >= 2
    ? edge.geometry.map((point) => ({ x: point.x, y: point.y }))
    : [{ x: nodeU.x, y: nodeU.y }, { x: nodeV.x, y: nodeV.y }];

  if (distance(points[0], nodeU) > distance(points[points.length - 1], nodeU)) {
    points.reverse();
  }
  return points;
}

export class AppState {
  constructor() {
    this.graph = new PlanarGraph();
    this.mapData = null; // metadata + OSM boundary/building footprints for imported sample maps
    this.readOnlyGraph = false; // real OSM topology is read-only; stations/accidents remain editable
    this.stations = [];   // { nodeId, number, capacity, available }
    this.accidents = [];  // Tai nan co the o dinh hoac tai mot vi tri tren canh.
    this.dispatchGraph = null; // Do thi phu co dinh ao tai cac vi tri tai nan tren duong.
    this.nextIncidentId = 1;
    this.fleet = [];
    // Token phiên cho các thao tác tai nạn bất đồng bộ (ví dụ Random):
    // mỗi lần gọi lấy một số tăng dần, lần cũ hơn sẽ tự hủy sau await.
    this._accidentEditOpSeq = 0;

    this.tool = 'select';
    this.roadType = 'highway';
    this.customRoadLengthKm = 0;
    this.snapGrid = false;
    this.autoSplit = true;
    this.chainMode = false;

    this.selectedNodeIds = new Set();
    this.selectedEdgeId = -1;
    this.hoveredNodeId = -1;
    this.hoveredEdgeId = -1;
    this.cursorWorld = { x: 0, y: 0 };
    this.cursorInside = false;
    this.roadStartNodeId = -1;
    this.marquee = null;

    this.pathQuery = {
      sourceId: -1,
      targetId: -1,
      result: null,
    };

    this.placementResult = null;
    this.showVoronoi = true;

    this.dispatchStrategy = 'greedy';
    this.speedMultiplier = 1;


    this.sim = {
      running: false,
      paused: false,
      completed: false,
      timeMin: 0,
      rescueFinishTimeMin: null,
      totalRescued: 0,
    };

    this.coreError = null;
    this.reachabilityCache = null;

    // Lưu lịch sử tổng số lần bị thương theo từng điểm qua các đợt (sau khi xóa nhãn Đã cứu cũ khỏi map)
    this.archivedInjuryStats = new Map(); // nodeId -> { totalVictims, roundsCount }

    this.highlightRings = [];
    this.logs = [];
    this.undoStack = [];
    this.analysisCache = null;
    this.closedFacesCache = null;

    this.leftPanelCollapsed = false;
    this.theme = 'light';
  }

  invalidateAnalysis() {
    this.invalidateDispatchGraph();
    this.analysisCache = null;
    this.closedFacesCache = null;
    this.reachabilityCache = null;
    if (this.selectedEdgeId !== -1 && !this.graph.hasEdge(this.selectedEdgeId)) {
      this.selectedEdgeId = -1;
    }
    if (this.pathQuery.sourceId !== -1 && this.pathQuery.targetId !== -1) {
      if (this.graph.hasNode(this.pathQuery.sourceId) && this.graph.hasNode(this.pathQuery.targetId)) {
        this.queryShortestPath(this.pathQuery.sourceId, this.pathQuery.targetId).catch(() => {
          this.pathQuery.result = null;
        });
      } else {
        this.clearPathQuery();
      }
    }
  }

  // Gọi Dijkstra trong C++/WASM. Không fallback sang JavaScript.
  async queryShortestPath(sourceId, targetId) {
    const result = await ambulanceCore.shortestPath(this.graph, sourceId, targetId);
    this.pathQuery.result = result;
    return result;
  }

  // Ma trận khoảng cách do C++ tính, dùng cho kiểm tra vùng tiếp cận của UI.
  async refreshReachability() {
    const matrix = await ambulanceCore.distanceMatrix(this.graph);
    const stationIndices = this.stations
      .map((station) => matrix.indexOf.get(station.nodeId))
      .filter((index) => index !== undefined);
    const reachable = new Set();
    matrix.nodeIds.forEach((nodeId, nodeIndex) => {
      if (stationIndices.some((stationIndex) => Number.isFinite(matrix.timeMin[stationIndex][nodeIndex]))) {
        reachable.add(nodeId);
      }
    });
    this.reachabilityCache = reachable;
    return reachable;
  }

  invalidateDispatchGraph() {
    this.dispatchGraph = null;
  }

  // Tao ban sao do thi chi dung cho tinh duong dieu phoi.
  // Moi tai nan tren canh duoc chuyen thanh mot dinh ao bang cach chia canh thanh hai doan.
  // Dijkstra va cac thuat toan chinh khong can sua doi.
  getDispatchGraph() {
    if (this.dispatchGraph) return this.dispatchGraph;

    const routingGraph = new PlanarGraph();
    routingGraph.restore(this.graph.serialize());
    const edgeIncidents = this.accidents
      .filter((incident) => incident.locationType === 'edge')
      .sort((a, b) => a.edgeId - b.edgeId || a.edgeFraction - b.edgeFraction || a.id.localeCompare(b.id));

    const currentEdgeBySource = new Map();
    const previousFractionBySource = new Map();
    let waypointNumber = 1;

    for (const incident of edgeIncidents) {
      if (!routingGraph.hasEdge(currentEdgeBySource.get(incident.edgeId) ?? incident.edgeId)) {
        throw new Error(`Không thể tạo tuyến đến tai nạn trên cạnh ${incident.edgeId}.`);
      }
      const sourceEdgeId = incident.edgeId;
      const currentEdgeId = currentEdgeBySource.get(sourceEdgeId) ?? sourceEdgeId;
      const previousFraction = previousFractionBySource.get(sourceEdgeId) ?? 0;
      const remainingFraction = Math.max(0.02, 1 - previousFraction);
      const localFraction = Math.max(0.02, Math.min(0.98, (incident.edgeFraction - previousFraction) / remainingFraction));
      const split = routingGraph.splitEdgeAtFraction(
        currentEdgeId,
        localFraction,
        `ACC-${waypointNumber++}`
      );
      incident.routeNodeId = split.nodeId;
      incident.routePosition = { ...split.point };
      currentEdgeBySource.set(sourceEdgeId, split.rightEdgeId);
      previousFractionBySource.set(sourceEdgeId, incident.edgeFraction);
    }

    this.dispatchGraph = routingGraph;
    return this.dispatchGraph;
  }

  getAnalysis() {
    if (!this.analysisCache) {
      this.analysisCache = analyzeGraph(this.graph);
    }
    return this.analysisCache;
  }

  getClosedFaces() {
    if (!this.closedFacesCache) {
      this.closedFacesCache = extractClosedFaces(this.graph);
    }
    return this.closedFacesCache;
  }

  setEdgeNameInteractive(edgeId, name, applyToCorridor = false) {
    if (!this.graph.hasEdge(edgeId)) return 0;
    this.pushUndo();
    const cleanName = String(name || '').trim();
    const ids = applyToCorridor ? this.graph.getCorridorEdgeIds(edgeId) : [edgeId];
    for (const eid of ids) {
      this.graph.setEdgeName(eid, cleanName);
    }
    this.addLog(
      cleanName
        ? `🏷️ Đã đặt tên "${cleanName}" cho ${ids.length > 1 ? `cả tuyến (${ids.length} đoạn)` : 'đoạn đường'}.`
        : `🏷️ Đã xóa tên đường (${ids.length} đoạn).`,
      'info'
    );
    return ids.length;
  }

  setEdgeRoadTypeInteractive(edgeId, roadKey) {
    if (!this.graph.hasEdge(edgeId)) return false;
    this.pushUndo();
    this.graph.setEdgeRoadType(edgeId, roadKey);
    this.invalidateAnalysis();
    return true;
  }

  setEdgeLengthKmInteractive(edgeId, lengthKm) {
    if (!this.graph.hasEdge(edgeId)) return false;
    const km = Number(lengthKm);
    if (!Number.isFinite(km) || km <= 0) return false;
    this.pushUndo();
    const e = this.graph.edge(edgeId);
    const uLbl = this.graph.node(e.u)?.label || e.u;
    const vLbl = this.graph.node(e.v)?.label || e.v;
    this.graph.setEdgeLengthKm(edgeId, km);
    this.invalidateAnalysis();
    this.addLog(`📏 Cập nhật độ dài đoạn ${uLbl}–${vLbl}: ${e.lengthKm.toFixed(2)} km (${e.timeMin.toFixed(2)} phút).`, 'info');
    return true;
  }

  addHighlightRing(x, y, label = '', merged = false) {
    this.highlightRings.push({
      x,
      y,
      label,
      merged,
      bornAt: performance.now(),
      durationMs: 1650,
    });
  }

  addLog(message, category = 'info') {
    const stamp = `${this.sim.timeMin.toFixed(2)}p`;
    this.logs.unshift({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      simStamp: stamp,
      wallTime: new Date().toLocaleTimeString('vi-VN', { hour12: false }),
      category,
      message,
    });
    if (this.logs.length > 150) this.logs.length = 150;
  }

  pushUndo() {
    const snap = {
      graph: this.graph.serialize(),
      stations: this.stations.map((s) => ({ ...s })),
      accidents: this.accidents.map((a) => ({ ...a })),
      mapData: this.mapData,
      readOnlyGraph: this.readOnlyGraph,
      nextIncidentId: this.nextIncidentId,
    };
    this.undoStack.push(snap);
    if (this.undoStack.length > MAX_UNDO) this.undoStack.shift();
  }

  undo() {
    if (this.isGraphLocked() || this.undoStack.length === 0) return false;
    const snap = this.undoStack.pop();
    this.stopAndResetSimStateOnly(false);
    this.graph.restore(snap.graph);
    this.invalidateDispatchGraph();
    this.mapData = snap.mapData || null;
    this.readOnlyGraph = Boolean(snap.readOnlyGraph);
    this.stations = snap.stations.map((s) => ({ ...s, available: s.capacity }));
    this.nextIncidentId = snap.nextIncidentId ?? this.nextIncidentId;
    this.accidents = snap.accidents.map((a) =>
      syncIncidentMetrics({
        ...a,
        nodeId: a.nodeId,
        totalPatients: a.totalPatients,
        rescuedCount: a.rescuedCount || 0,
        assignedCount: 0,
      })
    );
    this.rebuildFleet();
    this.selectedNodeIds.clear();
    this.roadStartNodeId = -1;
    this.placementResult = null;
    this.invalidateAnalysis();
    this.addLog('Đã hoàn tác thao tác trước đó (Ctrl+Z).', 'info');
    return true;
  }

  rebuildFleet() {
    this.fleet = buildFleetFromStations(this.stations, this.graph);
    recomputeStationAvailability(this.stations, this.fleet);
  }

  // Khóa mọi thao tác chỉnh sửa đồ thị/trạm khi xe cứu thương đang chạy trên bản đồ
  isGraphLocked() {
    return this.sim.running || this.fleet.some((v) => v.stage !== VEHICLE_STAGE.IDLE);
  }

  // Danh sách tai nạn là dữ liệu vào cố định của một lượt mô phỏng.
  // Chỉ khóa khi mô phỏng RUNNING (bao gồm cả lúc tạm dừng). Khi tất cả xe đã về
  // trạm gốc và lượt kết thúc, sim.running = false nên người dùng được thiết lập lượt mới.
  isAccidentEditingLocked() {
    return this.sim.running;
  }

  assertAccidentEditingAllowed() {
    if (this.isAccidentEditingLocked()) {
      throw new Error(ACCIDENT_EDIT_LOCK_MESSAGE);
    }
  }

  stopAndResetSimStateOnly(resetIncidentsToInitial = true) {
    this.sim.running = false;
    this.sim.paused = false;
    this.sim.completed = false;
    this.sim.timeMin = 0;
    this.sim.rescueFinishTimeMin = null;
    this.sim.totalRescued = 0;
    if (resetIncidentsToInitial) {
      for (const a of this.accidents) {
        a.rescuedCount = 0;
        a.assignedCount = 0;
        syncIncidentMetrics(a);
      }
    }
    this.rebuildFleet();
  }

  // Nút "↺ Đặt lại": đưa toàn bộ xe về trạm IDLE và khôi phục lại số nạn nhân ban đầu (xóa trạng thái Đã cứu)
  resetSimulation(clearAccidentsToo = false) {
    if (clearAccidentsToo) {
      this.pushUndo();
      this.accidents = [];
      this.invalidateDispatchGraph();
    }
    this.stopAndResetSimStateOnly(true);
    this.addLog('↺ Đã đưa toàn bộ xe về trạm IDLE và khôi phục trạng thái nạn nhân ban đầu.', 'info');
  }

  // Nút "🧹 Xóa hết điểm bị thương": dọn sạch toàn bộ điểm bị thương & nhãn ✅ Đã cứu trên bản đồ
  clearAllAccidents() {
    if (this.isAccidentEditingLocked()) return false;
    if (this.accidents.length === 0) return false;
    this.pushUndo();
    this.accidents = [];
    this.invalidateDispatchGraph();
    this.stopAndResetSimStateOnly(false);
    this.addLog('🧹 Đã xóa toàn bộ điểm bị thương và nhãn ✅ Đã cứu trên bản đồ.', 'info');
    return true;
  }

  clearAllGraph(keepUndo = true) {
    if (keepUndo && this.graph.nodes.size > 0) this.pushUndo();
    this.stopAndResetSimStateOnly(false);
    this.graph.clear();
    this.invalidateDispatchGraph();
    this.mapData = null;
    this.readOnlyGraph = false;
    this.stations = [];
    this.accidents = [];
    this.archivedInjuryStats.clear();
    this.fleet = [];
    this.selectedNodeIds.clear();
    this.roadStartNodeId = -1;
    this.clearPathQuery();
    this.placementResult = null;
    this.invalidateAnalysis();
  }

  clearPathQuery() {
    this.pathQuery = { sourceId: -1, targetId: -1, result: null };
  }

  async loadDemoScenario(withPresetDispatchSetup = true) {
    if (this.graph.nodes.size > 0) this.pushUndo();
    this.clearAllGraph(false);

    const baseCoords = [
      [140, 110], [440, 90],  [740, 130],
      [110, 310], [420, 330], [760, 310],
      [150, 510], [440, 530], [740, 490],
      [940, 220], [930, 430],
    ];
    const ids = baseCoords.map(([x, y]) => this.graph.addNode(x, y));

    const demoRoads = [
      [0, 1, 'main', 'Đ. Lê Lợi'],         [1, 2, 'main', 'Đ. Lê Lợi'],         [2, 9, 'main', 'Đ. Phạm Văn Đồng'],
      [3, 4, 'local', 'Đ. Nguyễn Thị Pha'],[4, 5, 'main', 'ĐT 1-3'],            [5, 9, 'local', 'Đ. Phan Chu Trinh'],
      [6, 7, 'main', 'Đ. Võ Văn Kiệt'],    [7, 8, 'main', 'Đ. Võ Văn Kiệt'],    [8, 10, 'local', 'Đ. Hoàng Diệu'],
      [0, 3, 'local', 'Đ. Trần Phú'],      [3, 6, 'local', 'Đ. Trần Phú'],
      [1, 4, 'local', 'Đ. Hai Bà Trưng'],  [4, 7, 'local', 'Đ. Hai Bà Trưng'],
      [2, 5, 'highway', 'Cao tốc CT-01'],  [5, 8, 'highway', 'Cao tốc CT-01'],  [9, 10, 'highway', 'Vành đai Đông'],
      [0, 7, 'highway', 'Cao tốc Bắc–Nam'],
      [6, 2, 'highway', 'Đại lộ Xuyên Tâm'],
    ];

    const newIntersections = [];
    for (const [ia, ib, rType, rName] of demoRoads) {
      const res = insertRoadPlanar(this.graph, ids[ia], ids[ib], rType, {
        autoSplit: true,
        mergeRadius: MERGE_RADIUS,
        name: rName,
      });
      for (const hp of res.highlightPoints) newIntersections.push(hp);
    }

    for (const hp of newIntersections) {
      this.addHighlightRing(hp.x, hp.y, hp.label, hp.merged);
    }

    if (withPresetDispatchSetup) {
      await this.runAutoStationPlacement(2, 2);

      const accNodeId = !this.isStation(ids[0]) ? ids[0] : ids[6];
      this.setAccident(accNodeId, 5, false);
    }

    this.invalidateAnalysis();
    this.logs = [];
    this.addLog(
      `Đã nạp mạng lưới mẫu: |V|=${this.graph.nodes.size} đỉnh, |E|=${this.graph.edges.size} đoạn đường, 4 xe cứu thương sẵn sàng cứu hộ 5 nạn nhân.`,
      'success'
    );
  }

  loadOSMScenario(data) {
    if (!data || !Array.isArray(data.nodes) || !Array.isArray(data.edges)) {
      throw new Error('Dữ liệu OSM không đúng định dạng nodes/edges.');
    }
    if (data.nodes.length === 0 || data.edges.length === 0) {
      throw new Error('Dữ liệu OSM không có đỉnh hoặc cạnh đường.');
    }

    this.undoStack = [];
    this.clearAllGraph(false);
    this.tool = 'select';
    this.roadStartNodeId = -1;
    this.selectedNodeIds.clear();
    this.selectedEdgeId = -1;
    const sourceBuildings = Array.isArray(data.buildings) ? data.buildings : [];
    const sourceRoads = Array.isArray(data.basemapRoads) ? data.basemapRoads : [];
    const basemapRoads = sourceRoads.map((road) => {
      const geometry = (road.geometry || []).map((point) => ({
        x: Number(point[0]),
        y: Number(point[1]),
      }));
      const xs = geometry.map((point) => point.x);
      const ys = geometry.map((point) => point.y);
      return {
        ...road,
        geometry,
        bounds: geometry.length ? {
          minX: Math.min(...xs),
          minY: Math.min(...ys),
          maxX: Math.max(...xs),
          maxY: Math.max(...ys),
        } : null,
      };
    });
    const roadRank = { local: 1, main: 2, highway: 3 };
    basemapRoads.sort((a, b) =>
      (roadRank[a.roadType] || 0) - (roadRank[b.roadType] || 0) ||
      Number(b.lengthKm || 0) - Number(a.lengthKm || 0)
    );
    const basemapRoadLabels = [...basemapRoads].sort(
      (a, b) => Number(b.lengthKm || 0) - Number(a.lengthKm || 0)
    );
    this.mapData = {
      ...(data.metadata || {}),
      boundary: Array.isArray(data.boundary) ? data.boundary : [],
      basemapRoads,
      basemapRoadLabels,
      buildings: sourceBuildings.map((building) => {
        const points = (building.rings || []).flat();
        if (points.length === 0) return { ...building, bounds: null };
        const xs = points.map((point) => Number(point[0]));
        const ys = points.map((point) => Number(point[1]));
        return {
          ...building,
          bounds: {
            minX: Math.min(...xs),
            minY: Math.min(...ys),
            maxX: Math.max(...xs),
            maxY: Math.max(...ys),
          },
        };
      }),
    };
    this.readOnlyGraph = true;

    const nodeIdMap = new Map();
    for (const sourceNode of data.nodes) {
      const id = this.graph.addNode(
        Number(sourceNode.x),
        Number(sourceNode.y),
        sourceNode.label || null,
        Boolean(sourceNode.isIntersection)
      );
      const node = this.graph.node(id);
      node.hideLabel = sourceNode.hideLabel !== false;
      node.osmNodeId = sourceNode.osmNodeId || null;
      node.sourceDegree = Number(sourceNode.degree || 0);
      nodeIdMap.set(sourceNode.id, id);
    }

    for (const sourceEdge of data.edges) {
      const u = nodeIdMap.get(sourceEdge.u);
      const v = nodeIdMap.get(sourceEdge.v);
      if (u === undefined || v === undefined) continue;
      const edgeId = this.graph.addEdge(
        u,
        v,
        sourceEdge.roadType || 'local',
        Number(sourceEdge.lengthKm || 0),
        Number(sourceEdge.speedKmh || 0),
        sourceEdge.name || 'Đường không tên'
      );
      const edge = this.graph.edge(edgeId);
      edge.geometry = Array.isArray(sourceEdge.geometry)
        ? sourceEdge.geometry.map((point) => ({ x: Number(point[0]), y: Number(point[1]) }))
        : null;
      edge.routeSegments = Array.isArray(sourceEdge.routeSegments)
        ? sourceEdge.routeSegments.map((segment) => ({
            ...segment,
            geometry: Array.isArray(segment.geometry)
              ? segment.geometry.map((point) => ({ x: Number(point[0]), y: Number(point[1]) }))
              : [],
          }))
        : [];
      edge.osmWayId = sourceEdge.osmWayId || null;
      edge.osmHighway = sourceEdge.highway || null;
    }

    this.stations = [];
    this.accidents = [];
    this.fleet = [];
    this.placementResult = null;
    this.showVoronoi = true;
    this.pathQuery = { sourceId: -1, targetId: -1, result: null };
    this.rebuildFleet();
    this.invalidateAnalysis();
    this.logs = [];
    const title = this.mapData.title || 'Quanh HCMUE — OpenStreetMap';
    this.addLog(
      `Đã nạp ${title}: ${this.mapData.basemapRoads.length} đoạn đường nền, ${this.mapData.buildings.length} công trình; Graph có |V|=${this.graph.nodes.size}, |E|=${this.graph.edges.size}.`,
      'success'
    );
  }

  // ---- Thao tác Đỉnh & Cạnh ----
  createNodeInteractive(x, y) {
    if (this.readOnlyGraph) throw new Error('Mạng đường OSM đang ở chế độ chỉ xem.');
    this.pushUndo();
    const res = addNodeWithSnap(this.graph, x, y, {
      autoSplit: this.autoSplit,
      mergeRadius: MERGE_RADIUS,
      tJunctionRadius: TJUNC_RADIUS,
    });
    if (res.snappedToEdge) {
      const n = this.graph.node(res.nodeId);
      this.addHighlightRing(n.x, n.y, n.label, false);
      this.addLog(`✂️ Đã tự động tách cạnh tạo ngã ba tại đỉnh ${n.label} (${Math.round(n.x)}, ${Math.round(n.y)}).`, 'info');
    }
    this.invalidateAnalysis();
    return res;
  }

  connectNodesInteractive(aId, bId) {
    if (this.readOnlyGraph) return { ok: false, error: 'Mạng đường OSM đang ở chế độ chỉ xem.' };
    this.pushUndo();
    try {
      const res = insertRoadPlanar(this.graph, aId, bId, this.roadType, {
        autoSplit: this.autoSplit,
        mergeRadius: MERGE_RADIUS,
        lengthKm: this.customRoadLengthKm > 0 ? this.customRoadLengthKm : 0,
      });
      for (const hp of res.highlightPoints) {
        this.addHighlightRing(hp.x, hp.y, hp.label, hp.merged);
      }
      if (res.createdNodes.length > 0 || res.mergedNodes.length > 0) {
        const createdNames = res.createdNodes.map((id) => this.graph.node(id)?.label).join(', ');
        const mergedNames = res.mergedNodes.map((id) => this.graph.node(id)?.label).join(', ');
        const parts = [];
        if (createdNames) parts.push(`tạo giao lộ ${createdNames}`);
        if (mergedNames) parts.push(`gộp vào đỉnh ${mergedNames} (≤12px)`);
        this.addLog(`✂️ Chèn đường phẳng: ${parts.join(' · ')}.`, 'info');
      }
      this.invalidateAnalysis();
      return { ok: true, result: res };
    } catch (err) {
      this.undoStack.pop();
      return { ok: false, error: err.message };
    }
  }

  deleteNodeById(nodeId, recordUndo = true) {
    if (this.isGraphLocked() || this.readOnlyGraph || !this.graph.hasNode(nodeId)) return;
    if (recordUndo) this.pushUndo();
    this.stopAndResetSimStateOnly(true);
    const lbl = this.graph.node(nodeId)?.label || nodeId;
    const removedEdgeIds = new Set(this.graph.incidentEdges(nodeId));
    this.graph.removeNode(nodeId);
    this.stations = this.stations.filter((s) => s.nodeId !== nodeId);
    this.stations.forEach((s, idx) => { s.number = idx + 1; });
    this.accidents = this.accidents.filter((incident) => {
      if (incident.locationType === 'edge') return !removedEdgeIds.has(incident.edgeId);
      return incident.nodeId !== nodeId;
    });
    this.selectedNodeIds.delete(nodeId);
    if (this.roadStartNodeId === nodeId) this.roadStartNodeId = -1;
    this.rebuildFleet();
    this.placementResult = null;
    this.invalidateAnalysis();
    this.addLog(`Đã xóa đỉnh ${lbl} và các đoạn đường liên thuộc.`, 'info');
  }

  deleteSelectedNodes() {
    if (this.isGraphLocked() || this.readOnlyGraph || this.selectedNodeIds.size === 0) return 0;
    this.pushUndo();
    this.stopAndResetSimStateOnly(true);
    const ids = Array.from(this.selectedNodeIds);
    for (const id of ids) this.graph.removeNode(id);
    this.stations = this.stations.filter((s) => this.graph.hasNode(s.nodeId));
    this.stations.forEach((s, idx) => { s.number = idx + 1; });
    this.accidents = this.accidents.filter((incident) => {
      if (incident.locationType === 'edge') return this.graph.hasEdge(incident.edgeId);
      return this.graph.hasNode(incident.nodeId);
    });
    this.selectedNodeIds.clear();
    this.rebuildFleet();
    this.placementResult = null;
    this.invalidateAnalysis();
    this.addLog(`Đã xóa hàng loạt ${ids.length} đỉnh đã chọn.`, 'info');
    return ids.length;
  }

  deleteEdgeById(edgeId) {
    if (this.isGraphLocked() || this.readOnlyGraph || !this.graph.hasEdge(edgeId)) return;
    this.pushUndo();
    this.stopAndResetSimStateOnly(true);
    const e = this.graph.edge(edgeId);
    const uLbl = this.graph.node(e.u)?.label || e.u;
    const vLbl = this.graph.node(e.v)?.label || e.v;
    this.graph.removeEdge(edgeId);
    this.accidents = this.accidents.filter((incident) =>
      incident.locationType !== 'edge' || incident.edgeId !== edgeId
    );
    this.placementResult = null;
    this.invalidateAnalysis();
    this.addLog(`Đã xóa đoạn đường ${uLbl} – ${vLbl}.`, 'info');
  }

  // ---- Trạm cứu thương ----
  isStation(nodeId) {
    return this.stations.some((s) => s.nodeId === nodeId);
  }

  getStation(nodeId) {
    return this.stations.find((s) => s.nodeId === nodeId) || null;
  }

  toggleStation(nodeId, defaultVehicles = 2) {
    if (!this.graph.hasNode(nodeId)) return null;
    this.pushUndo();
    this.stopAndResetSimStateOnly(true);
    const idx = this.stations.findIndex((s) => s.nodeId === nodeId);
    const lbl = this.graph.node(nodeId).label;
    if (idx >= 0) {
      this.stations.splice(idx, 1);
      this.stations.forEach((s, i) => { s.number = i + 1; });
      this.rebuildFleet();
      this.placementResult = null;
      this.addLog(`Đã gỡ Trạm cứu thương khỏi đỉnh ${lbl}.`, 'info');
      return { added: false };
    }
    const number = this.stations.length + 1;
    const st = { nodeId, number, capacity: defaultVehicles, available: defaultVehicles };
    this.stations.push(st);
    this.rebuildFleet();
    this.addLog(`🏥 Đã đặt Trạm S${number} tại đỉnh ${lbl} (${defaultVehicles} xe).`, 'success');
    return { added: true, station: st };
  }

  setStationCapacity(nodeId, capacity) {
    const st = this.getStation(nodeId);
    if (!st) return false;
    const clamped = Math.max(1, Math.min(MAX_VEHICLES_PER_STATION, Math.round(capacity)));
    if (st.capacity === clamped) return true;
    this.pushUndo();
    this.stopAndResetSimStateOnly(true);
    st.capacity = clamped;
    st.available = clamped;
    this.rebuildFleet();
    this.addLog(`Cập nhật biên chế Trạm S${st.number}: ${clamped} xe cứu thương (tối đa ${MAX_VEHICLES_PER_STATION} xe/trạm).`, 'info');
    return true;
  }

  async runAutoStationPlacement(k, vehiclesPerStation = 2) {
    if (this.graph.nodes.size === 0) {
      throw new Error('Bản đồ chưa có đỉnh nào để đặt trạm');
    }
    if (!ambulanceCore.isCoreReady()) {
      throw new Error('Lõi WASM chưa sẵn sàng. Không thể đặt trạm.');
    }
    this.pushUndo();
    this.stopAndResetSimStateOnly(true);
    const res = await ambulanceCore.placeStationsExact(this.graph, k);
    this.placementResult = res;
    const cap = Math.max(1, Math.min(MAX_VEHICLES_PER_STATION, Math.round(vehiclesPerStation)));
    this.stations = res.stationNodeIds.map((nid, idx) => ({
      nodeId: nid,
      number: idx + 1,
      capacity: cap,
      available: cap,
    }));
    this.rebuildFleet();
    this.reachabilityCache = null;
    const labels = res.stationNodeIds.map((id, i) => `S${i + 1}(${this.graph.node(id)?.label})`).join(', ');
    this.addLog(
      `🏥 K-Center Exact (C++/WASM): ${res.k} trạm ${labels} · Thời gian xa nhất ${res.maxTimeMin.toFixed(2)} phút.`,
      'success'
    );
    return res;
  }

  // ---- Quản lý Điểm bị thương (tại đỉnh hoặc dọc theo cạnh) ----
  getAccident(nodeId) {
    return this.accidents.find((a) => a.nodeId === nodeId) || null;
  }

  getActivePatientsCount() {
    let sum = 0;
    for (const a of this.accidents) {
      syncIncidentMetrics(a);
      if (a.status === INCIDENT_STATUS.ACTIVE) sum += a.remainingPatients;
    }
    return sum;
  }

  getRemainingSelectionQuota() {
    return Math.max(0, MAX_ACTIVE_PATIENTS_PER_BATCH - this.getActivePatientsCount());
  }

  getWaitingPatientsCount() {
    let sum = 0;
    for (const a of this.accidents) {
      syncIncidentMetrics(a);
      if (a.status === INCIDENT_STATUS.ACTIVE) sum += a.waitingPatients;
    }
    return sum;
  }

  getAccidentById(incidentId) {
    return this.accidents.find((incident) => incident.id === incidentId) || null;
  }

  addAccidentOnEdge(edgeId, worldPoint, patients = 1, recordUndo = true) {
    this.assertAccidentEditingAllowed();
    const edge = this.graph.edge(edgeId);
    if (!edge) throw new Error('Không tìm thấy đoạn đường được chọn.');

    const nodeU = this.graph.node(edge.u);
    const nodeV = this.graph.node(edge.v);
    const points = edgeGeometryFromUToV(this.graph, edge);
    const projection = closestPointOnPolyline(points, worldPoint);
    if (!projection || projection.dist > 18) {
      throw new Error('Hãy chọn gần đường hơn để đặt vị trí tai nạn.');
    }
    if (projection.fraction < 0.04 || projection.fraction > 0.96) {
      throw new Error('Vị trí tai nạn cần nằm trên thân đường, không quá sát giao lộ.');
    }

    if (!this.sim.running) this.archiveAndClearResolvedAccidents();

    const existing = this.accidents.find((incident) =>
      incident.locationType === 'edge' && incident.edgeId === edgeId &&
      Math.abs(incident.edgeFraction - projection.fraction) * (edge.lengthKm || 0) < 0.03
    );
    const nextTotal = existing ? existing.totalPatients + Math.max(1, Math.round(patients)) : Math.max(1, Math.round(patients));
    if (this.getRemainingSelectionQuota() < (existing ? Math.max(1, Math.round(patients)) : nextTotal)) {
      throw new Error(`Mỗi lượt chỉ cho phép tối đa ${MAX_ACTIVE_PATIENTS_PER_BATCH} người bị nạn.`);
    }

    if (recordUndo) this.pushUndo();
    if (existing) {
      existing.totalPatients = Math.min(MAX_ACTIVE_PATIENTS_PER_BATCH, nextTotal);
      syncIncidentMetrics(existing);
      this.addLog(`Bổ sung nạn nhân tại ${existing.label}.`, 'warn');
      return existing;
    }

    const incident = createIncident(null, Math.min(MAX_ACTIVE_PATIENTS_PER_BATCH, nextTotal));
    const streetName = String(edge.name || '').trim();
    const roadText = streetName || `${nodeU?.label || edge.u} – ${nodeV?.label || edge.v}`;
    incident.id = `edge-${this.nextIncidentId++}`;
    incident.locationType = 'edge';
    incident.edgeId = edgeId;
    incident.edgeFraction = projection.fraction;
    incident.position = { ...projection.point };
    incident.label = `Trên ${roadText}`;
    incident.nodeId = null;
    incident.source = 'manual';
    this.accidents.push(incident);
    this.invalidateDispatchGraph();
    this.addLog(`Tạo hiện trường trên ${roadText}: ${incident.totalPatients} người bị nạn.`, 'warn');
    return incident;
  }

  setEdgeAccidentTotal(incidentId, newTotalPatients, recordUndo = true) {
    const incident = this.getAccidentById(incidentId);
    if (!incident || incident.locationType !== 'edge' || this.isAccidentEditingLocked()) return null;
    const otherActive = this.accidents.reduce((sum, item) => {
      if (item.id === incidentId) return sum;
      syncIncidentMetrics(item);
      return sum + (item.status === INCIDENT_STATUS.ACTIVE ? item.remainingPatients : 0);
    }, 0);
    const minAllowed = Math.max(1, incident.rescuedCount + incident.assignedCount);
    const maxAllowed = Math.max(minAllowed, MAX_ACTIVE_PATIENTS_PER_BATCH - otherActive + incident.rescuedCount);
    const nextTotal = Math.max(minAllowed, Math.min(maxAllowed, Math.round(Number(newTotalPatients) || 0)));
    if (nextTotal === incident.totalPatients) return incident;
    if (recordUndo) this.pushUndo();
    incident.totalPatients = nextTotal;
    syncIncidentMetrics(incident);
    return incident;
  }

  removeAccident(identifier, recordUndo = true) {
    if (this.isAccidentEditingLocked()) return false;
    const idx = this.accidents.findIndex((incident) => incident.id === identifier || incident.nodeId === identifier);
    if (idx < 0) return false;
    if (recordUndo) this.pushUndo();
    const incident = this.accidents[idx];
    const label = incident.label || this.graph.node(incident.nodeId)?.label || identifier;
    this.accidents.splice(idx, 1);
    if (incident.locationType === 'edge') this.invalidateDispatchGraph();
    this.addLog(`Đã gỡ hiện trường ${label}.`, 'info');
    return true;
  }

  // Lưu vào lịch sử thống kê và dọn sạch các điểm đã cứu (RESOLVED) của đợt trước khỏi bản đồ
  archiveAndClearResolvedAccidents() {
    if (this.sim.running) return 0;
    const resolvedList = this.accidents.filter((a) => {
      syncIncidentMetrics(a);
      return a.status === INCIDENT_STATUS.RESOLVED;
    });
    if (resolvedList.length === 0) return 0;

    for (const a of resolvedList) {
      if (a.locationType === 'edge') continue;
      const count = a.rescuedCount > 0 ? a.rescuedCount : a.totalPatients;
      if (count > 0) {
        const prev = this.archivedInjuryStats.get(a.nodeId) || { totalVictims: 0, roundsCount: 0 };
        prev.totalVictims += count;
        prev.roundsCount += 1;
        this.archivedInjuryStats.set(a.nodeId, prev);
      }
    }
    this.accidents = this.accidents.filter((a) => a.status !== INCIDENT_STATUS.RESOLVED);
    if (resolvedList.some((a) => a.locationType === 'edge')) this.invalidateDispatchGraph();
    return resolvedList.length;
  }

  // Tổng hợp các điểm và tổng số lần/người bị thương tích lũy qua mọi đợt
  getNodeInjuryStats() {
    const map = new Map();
    for (const [nodeId, rec] of this.archivedInjuryStats.entries()) {
      const n = this.graph.node(nodeId);
      if (!n) continue;
      map.set(nodeId, {
        nodeId,
        label: n.label,
        totalVictims: rec.totalVictims,
        roundsCount: rec.roundsCount,
      });
    }
    for (const a of this.accidents) {
      if (a.locationType === 'edge') continue;
      const n = this.graph.node(a.nodeId);
      if (!n) continue;
      const cur = map.get(a.nodeId) || {
        nodeId: a.nodeId,
        label: n.label,
        totalVictims: 0,
        roundsCount: 0,
      };
      cur.totalVictims += a.totalPatients;
      cur.roundsCount += 1;
      map.set(a.nodeId, cur);
    }
    return [...map.values()].sort(
      (x, y) => y.totalVictims - x.totalVictims || x.label.localeCompare(y.label)
    );
  }

  setAccident(nodeId, newTotalPatients, recordUndo = true) {
    this.assertAccidentEditingAllowed();
    if (!this.graph.hasNode(nodeId)) return null;

    // Khi bắt đầu chọn điểm bị thương cho đợt mới sau khi đợt trước đã cứu xong:
    // tự động lưu thống kê & ẩn các chữ "✅ Đã cứu" của đợt trước để bản đồ không bị rối mắt!
    if (newTotalPatients > 0 && !this.sim.running) {
      this.archiveAndClearResolvedAccidents();
    }

    const lbl = this.graph.node(nodeId).label;
    const idx = this.accidents.findIndex((a) => a.nodeId === nodeId);

    if (newTotalPatients <= 0) {
      if (idx >= 0) {
        if (recordUndo) this.pushUndo();
        const ex = this.accidents[idx];
        // Không giảm xuống dưới số đã cứu / đang đón
        if (ex.rescuedCount + ex.assignedCount > 0) {
          ex.totalPatients = ex.rescuedCount + ex.assignedCount;
          syncIncidentMetrics(ex);
          return ex;
        }
        this.accidents.splice(idx, 1);
        this.addLog(`Đã xóa điểm bị thương tại đỉnh ${lbl}.`, 'info');
      }
      return null;
    }

    // Tổng số nạn nhân ACTIVE ở các điểm KHÁC (giới hạn tối đa 5 người / mỗi lần chọn điều phối)
    let otherActive = 0;
    for (const a of this.accidents) {
      syncIncidentMetrics(a);
      if (a.nodeId !== nodeId && a.status === INCIDENT_STATUS.ACTIVE) {
        otherActive += a.remainingPatients;
      }
    }
    const maxActiveForThisNode = Math.max(0, MAX_ACTIVE_PATIENTS_PER_BATCH - otherActive);

    if (idx >= 0) {
      const ex = this.accidents[idx];
      syncIncidentMetrics(ex);
      const minAllowed = Math.max(1, ex.rescuedCount + ex.assignedCount);
      const maxTotalForThisNode = Math.max(minAllowed, ex.rescuedCount + maxActiveForThisNode);
      const clamped = Math.max(minAllowed, Math.min(maxTotalForThisNode, Math.round(newTotalPatients)));
      if (clamped === ex.totalPatients) {
        return ex;
      }
      if (recordUndo) this.pushUndo();
      const wasResolved = ex.status === INCIDENT_STATUS.RESOLVED;
      ex.totalPatients = clamped;
      syncIncidentMetrics(ex);

      if (recordUndo) {
        const totalActiveNow = this.getActivePatientsCount();
        if (wasResolved && ex.status === INCIDENT_STATUS.ACTIVE) {
          this.addLog(
            `🩹 Điểm ${lbl} phát sinh thêm ${ex.remainingPatients} nạn nhân mới (đợt chọn: ${totalActiveNow}/${MAX_ACTIVE_PATIENTS_PER_BATCH}) — kích hoạt lại ACTIVE.`,
            'warn'
          );
        } else {
          this.addLog(
            `🩹 Cập nhật hiện trường ${lbl}: cần cứu ${ex.remainingPatients} người (tổng đợt chọn: ${totalActiveNow}/${MAX_ACTIVE_PATIENTS_PER_BATCH}).`,
            'warn'
          );
        }
      }
      return ex;
    }

    if (maxActiveForThisNode <= 0) {
      return null;
    }

    if (recordUndo) this.pushUndo();
    const clampedNew = Math.max(1, Math.min(maxActiveForThisNode, Math.round(newTotalPatients)));
    const node = this.graph.node(nodeId);
    const inc = createIncident(nodeId, clampedNew);
    inc.id = `node-${nodeId}`;
    inc.locationType = 'node';
    inc.label = node?.label || `Đỉnh ${nodeId}`;
    inc.position = node ? { x: node.x, y: node.y } : null;
    this.accidents.push(inc);
    if (recordUndo) {
      const totalActiveNow = this.getActivePatientsCount();
      this.addLog(
        `🩹 Đánh dấu hiện trường mới tại đỉnh ${lbl}: ${inc.totalPatients} người (tổng đợt chọn: ${totalActiveNow}/${MAX_ACTIVE_PATIENTS_PER_BATCH}).`,
        'warn'
      );
    }
    return inc;
  }

  // Sinh tai nan ngau nhien tren than cac canh duong, khong chi tai giao lo.
  async randomizeAccidents(incidentCount, totalPatients, requiredStationCount) {
    const count = Math.round(Number(incidentCount));
    const victims = Math.round(Number(totalPatients));
    const requiredStations = Math.round(Number(requiredStationCount));

    this.assertAccidentEditingAllowed();
    if (!Number.isInteger(requiredStations) || requiredStations < 1 || requiredStations > 10) {
      throw new Error('Số trạm yêu cầu phải nằm trong khoảng 1–10.');
    }
    if (this.stations.length !== requiredStations) {
      throw new Error(`Cần đặt đúng ${requiredStations} trạm trước khi random tai nạn (hiện có ${this.stations.length}).`);
    }
    if (!Number.isInteger(count) || count < 1 || count > MAX_ACTIVE_PATIENTS_PER_BATCH) {
      throw new Error(`Số điểm tai nạn phải nằm trong khoảng 1–${MAX_ACTIVE_PATIENTS_PER_BATCH}.`);
    }
    if (!Number.isInteger(victims) || victims < count || victims > MAX_ACTIVE_PATIENTS_PER_BATCH) {
      throw new Error(`Tổng số người bị nạn phải từ số điểm tai nạn (${count}) đến ${MAX_ACTIVE_PATIENTS_PER_BATCH}. Mỗi điểm có ít nhất 1 người.`);
    }

    // Lấy token phiên trước khi await để phát hiện lần gọi mới hơn chồng lên.
    const opToken = ++this._accidentEditOpSeq;

    const reachableNodes = await this.refreshReachability();

    // Sau await, trạng thái có thể đã đổi: Demo chuyển RUNNING, hoặc một lần
    // Random mới hơn đã được gọi. Khi đó phải hủy thao tác này trước khi
    // chạm vào sim/fleet/danh sách tai nạn của phiên đang chạy.
    if (opToken !== this._accidentEditOpSeq) {
      throw new Error('Thao tác random tai nạn đã bị thay thế bởi một lần gọi mới hơn.');
    }
    this.assertAccidentEditingAllowed();

    const candidates = this.graph.edgeList().filter((edge) =>
      reachableNodes.has(edge.u) && reachableNodes.has(edge.v) &&
      Number(edge.lengthKm || 0) > 0.02
    );
    if (candidates.length < count) {
      throw new Error(`Chỉ còn ${candidates.length} đoạn đường có thể tiếp cận; không đủ ${count} vị trí tai nạn. Hãy giảm số điểm tai nạn.`);
    }

    const shuffled = [...candidates];
    for (let i = shuffled.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    const selectedEdges = shuffled.slice(0, count);

    const victimsPerIncident = Array(count).fill(1);
    for (let remaining = victims - count; remaining > 0; remaining -= 1) {
      victimsPerIncident[Math.floor(Math.random() * count)] += 1;
    }

    const unresolvedOldIncidents = this.accidents.some((accident) => {
      syncIncidentMetrics(accident);
      return accident.status === INCIDENT_STATUS.ACTIVE && accident.remainingPatients > 0;
    });
    if (unresolvedOldIncidents) {
      throw new Error('Vẫn còn tai nạn cũ chưa được giải quyết. Hãy xóa hoặc hoàn tất kịch bản cũ trước khi random lượt mới.');
    }

    this.pushUndo();
    this.stopAndResetSimStateOnly(false);
    this.archiveAndClearResolvedAccidents();
    this.accidents = [];
    this.invalidateDispatchGraph();

    const generated = selectedEdges.map((edge, index) => {
      const fraction = 0.15 + Math.random() * 0.70;
      const from = this.graph.node(edge.u);
      const to = this.graph.node(edge.v);
      const points = edgeGeometryFromUToV(this.graph, edge);
      const position = pointAtPolylineFraction(points, fraction);
      const streetName = String(edge.name || '').trim();
      const label = `Trên ${streetName || `${from?.label || edge.u} – ${to?.label || edge.v}`}`;
      const incident = createIncident(null, victimsPerIncident[index]);
      incident.id = `edge-${this.nextIncidentId++}`;
      incident.locationType = 'edge';
      incident.edgeId = edge.id;
      incident.edgeFraction = fraction;
      incident.position = position;
      incident.label = label;
      incident.nodeId = null;
      incident.source = 'random';
      incident.randomScenario = true;
      this.accidents.push(incident);
      this.addLog(`Tạo hiện trường ngẫu nhiên ${label}: ${incident.totalPatients} người bị nạn.`, 'warn');
      return { id: incident.id, edgeId: edge.id, label, position, victims: incident.totalPatients };
    });

    this.addLog(
      `Kịch bản ngẫu nhiên: ${generated.length} vị trí tai nạn dọc đường, tổng ${victims} người bị nạn.`,
      'info'
    );

    return {
      incidents: generated,
      incidentCount: generated.length,
      totalVictims: victims,
      candidateCount: candidates.length,
    };
  }

  // ---- Khởi chạy Điều phối một lượt: phân công do C++/WASM quyết định ----
  async startDispatchSimulation() {
    if (!ambulanceCore.isCoreReady()) {
      throw new Error('Lõi WASM chưa sẵn sàng. Không thể điều phối.');
    }
    if (this.stations.length === 0) {
      throw new Error('Chưa có trạm cứu thương nào! Hãy đặt trạm (phím S hoặc K-Center) trước.');
    }

    const activePatientsCount = this.getActivePatientsCount();
    if (this.accidents.length === 0 || activePatientsCount === 0) {
      return {
        blocked: true,
        reason: 'no_active_incidents',
        message: '⚠️ Chưa có điểm bị thương mới! Vui lòng chọn thêm điểm bị thương trên bản đồ (phím A) trước khi xuất kích.',
        dispatchedCount: 0,
        waitingCount: 0,
      };
    }

    const waitingBefore = this.getWaitingPatientsCount();
    if (waitingBefore === 0) {
      return {
        blocked: false,
        alreadyAssigned: true,
        message: 'Các nạn nhân hiện tại đều đã có xe cứu thương đang di chuyển tới đón.',
        dispatchedCount: 0,
        waitingCount: 0,
      };
    }

    const idleVehicles = this.fleet.filter((v) => v.stage === VEHICLE_STAGE.IDLE);
    if (idleVehicles.length === 0) {
      return {
        blocked: true,
        reason: 'no_idle_vehicle',
        message: '⚠️ Hiện không có xe sẵn sàng ở trạm. Hãy chờ các xe đang làm nhiệm vụ đưa bệnh nhân về bệnh viện gốc.',
        dispatchedCount: 0,
        waitingCount: waitingBefore,
      };
    }

    const dispatchGraph = this.getDispatchGraph();
    const activeItems = this.accidents
      .filter((incident) => {
        syncIncidentMetrics(incident);
        return incident.status === INCIDENT_STATUS.ACTIVE && incident.waitingPatients > 0;
      })
      .map((incident) => ({
        incident,
        routeNodeId: incident.locationType === 'edge' ? incident.routeNodeId : incident.nodeId,
        totalPatients: incident.totalPatients,
        rescuedCount: incident.rescuedCount,
        assignedCount: incident.assignedCount,
      }));

    if (activeItems.some((item) => !Number.isInteger(item.routeNodeId))) {
      throw new Error('Không xác định được đỉnh định tuyến cho tai nạn trên cạnh.');
    }

    const plan = await ambulanceCore.runGreedyDispatch(dispatchGraph, this.stations, activeItems);
    const startingFresh = this.fleet.every((v) => v.stage === VEHICLE_STAGE.IDLE);

    // Áp dụng availability đúng như C++ đã tính và commit.
    for (const update of plan.stationUpdates) {
      const station = this.getStation(update.nodeId);
      if (station) station.available = update.available;
    }
    for (const outcome of plan.accidents) {
      const incident = outcome.incident;
      if (incident) {
        incident.assignedCount = outcome.assignedTotal;
        syncIncidentMetrics(incident);
      }
    }

    const assignedVehicles = applyDispatchPlan({ fleet: this.fleet, routes: plan.routes });

    if (startingFresh) {
      this.sim.timeMin = 0;
      this.sim.rescueFinishTimeMin = null;
      this.sim.totalRescued = 0;
    }
    this.sim.running = assignedVehicles.length > 0;
    this.sim.paused = false;
    this.sim.completed = false;

    for (const warning of plan.warnings) {
      this.addLog(`⚠️ ${warning}`, 'error');
    }

    plan.routes.forEach((route, index) => {
      const vehicle = assignedVehicles[index];
      if (!vehicle) return;
      const station = this.getStation(route.stationNodeId);
      const labels = route.path.nodes
        .map((id) => dispatchGraph.node(id)?.label || `#${id}`)
        .join('→');
      this.addLog(
        `🚑 ${vehicle.id} xuất kích từ S${station?.number ?? '?'} → ${route.incident?.label || `đỉnh ${route.accidentNodeId}`} [${labels}] · ${route.path.lengthKm.toFixed(2)} km · ${route.path.timeMin.toFixed(2)} phút (Greedy, C++).`,
        'dispatch'
      );
    });

    const stillWaiting = this.getWaitingPatientsCount();
    if (stillWaiting > 0 && plan.totalDispatched > 0) {
      this.addLog(
        `⏳ Đã điều ${plan.totalDispatched} xe (1 xe = 1 người). Còn ${stillWaiting} người chưa có xe trong lượt này; bản rút gọn không tạo đợt tiếp theo.`,
        'warn'
      );
    }

    return {
      blocked: false,
      dispatchedCount: plan.totalDispatched,
      waitingCount: stillWaiting,
      shortage: plan.shortage,
      unreachableWarnings: plan.warnings,
    };
  }

  getKPIs() {
    const V = this.graph.nodes.size;
    const E = this.graph.edges.size;
    const stationCount = this.stations.length;
    let idleCount = 0;
    let rescuingCount = 0;
    let completedCount = 0;

    for (const v of this.fleet) {
      if (v.stage === VEHICLE_STAGE.IDLE) idleCount += 1;
      else rescuingCount += 1;
      if (v.missionComplete) completedCount += 1;
    }

    const activePatients = this.getActivePatientsCount();
    const waitingVictims = this.getWaitingPatientsCount();
    const totalVictims = this.accidents.reduce((s, a) => s + a.totalPatients, 0);

    return {
      V,
      E,
      stationCount,
      totalFleet: this.fleet.length,
      idleCount,
      rescuingCount,
      completedCount,
      activePatients,
      waitingVictims,
      totalVictims,
      rescuedVictims: this.sim.totalRescued,
      backend: ambulanceCore.backendLabel(),
      coreReady: ambulanceCore.isCoreReady(),
      coreError: this.coreError,
    };
  }

  exportStateJSON() {
    const euler = this.getAnalysis();
    return {
      ok: true,
      engine: 'AMBULANCE-SIM Planar Graph Engine',
      limits: {
        pxPerKm: PX_PER_KM,
        mergeRadiusPx: MERGE_RADIUS,
        tJunctionRadiusPx: TJUNC_RADIUS,
        minVehiclesPerStation: 1,
        maxVehiclesPerStation: MAX_VEHICLES_PER_STATION,
        maxActivePatientsPerBatch: MAX_ACTIVE_PATIENTS_PER_BATCH,
      },
      euler: {
        V: euler.vertices,
        E: euler.edges,
        C: euler.components,
        F: euler.faces,
        formula: `${euler.faces} = ${euler.edges} - ${euler.vertices} + ${euler.components} + 1`,
        isConnected: euler.isConnected,
        eulerStatus: euler.eulerStatusVi,
      },
      state: {
        nodes: this.graph.nodeList().map((n) => ({
          id: n.id,
          label: n.label,
          x: n.x,
          y: n.y,
          isIntersection: n.isIntersection,
          isStation: this.isStation(n.id),
          accidentRemaining: this.getAccident(n.id)?.remainingPatients || 0,
          degree: this.graph.degree(n.id),
        })),
        edges: this.graph.edgeList().map((e) => ({
          id: e.id,
          u: e.u,
          v: e.v,
          type: e.type,
          typeName: e.typeName,
          speedKmh: e.speedKmh,
          lengthKm: Number(e.lengthKm.toFixed(4)),
          minutes: Number(e.timeMin.toFixed(4)),
        })),
        stations: this.stations.map((s) => ({
          nodeId: s.nodeId,
          code: `S${s.number}`,
          label: this.graph.node(s.nodeId)?.label || '',
          capacity: s.capacity,
          available: s.available,
        })),
        accidents: this.accidents.map((a) => ({
          id: a.id,
          locationType: a.locationType || 'node',
          nodeId: a.locationType === 'edge' ? null : a.nodeId,
          edgeId: a.locationType === 'edge' ? a.edgeId : null,
          edgeFraction: a.locationType === 'edge' ? a.edgeFraction : null,
          position: a.position || null,
          label: a.label || this.graph.node(a.nodeId)?.label || '',
          totalPatients: a.totalPatients,
          rescuedCount: a.rescuedCount,
          assignedCount: a.assignedCount,
          remainingPatients: a.remainingPatients,
          waitingPatients: a.waitingPatients,
          status: a.status,
          source: a.source || 'manual',
          randomScenario: Boolean(a.randomScenario),
        })),
        fleet: this.fleet.map((v) => ({
          id: v.id,
          stage: v.stage,
          wave: v.wave,
          homeStation: v.homeStationCode,
          currentStation: v.currentStationCode,
          returnStation: v.returnStationCode || null,
          carryingVictim: v.carryingVictim,
          x: Number(v.x.toFixed(1)),
          y: Number(v.y.toFixed(1)),
        })),
      },
      roadTypes: Object.values(ROAD_TYPES).map((r) => ({
        code: r.code,
        name: r.key,
        labelVi: r.labelVi,
        speedKmh: r.speedKmh,
      })),
    };
  }
}
