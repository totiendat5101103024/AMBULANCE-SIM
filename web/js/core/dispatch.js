// dispatch.js — Mô hình trình bày (presentation-only) cho Greedy Dispatch một lượt.
//
// Tệp này KHÔNG tính toán thuật toán. Phân công trạm → tai nạn, số xe và tuyến
// đường đều do C++/WASM trả về. JavaScript chỉ:
//   - giữ danh sách xe để vẽ,
//   - nội suy vị trí xe trên tuyến C++ đã trả,
//   - cập nhật số nạn nhân được cứu khi xe đưa bệnh nhân về đúng bệnh viện gốc.
//
// Mỗi xe đi từ bệnh viện gốc -> hiện trường -> trở về chính bệnh viện đó.

export const MAX_VEHICLES_PER_STATION = 2;
export const MAX_ACTIVE_PATIENTS_PER_BATCH = 5;
export const MAX_PATIENTS_PER_INCIDENT = MAX_ACTIVE_PATIENTS_PER_BATCH; // Alias tương thích ngược

export const INCIDENT_STATUS = {
  ACTIVE: 'ACTIVE',
  RESOLVED: 'RESOLVED',
};

export const VEHICLE_STAGE = {
  IDLE: 'IDLE',
  EN_ROUTE: 'EN_ROUTE',
  ON_SCENE: 'ON_SCENE',
  RETURNING: 'RETURNING',
};

export const ON_SCENE_DURATION_MIN = 0.35;

export function createIncident(nodeId, totalPatients = 1) {
  const total = Math.max(1, Math.round(totalPatients));
  return syncIncidentMetrics({
    nodeId,
    totalPatients: total,
    rescuedCount: 0,
    assignedCount: 0,
    remainingPatients: total,
    waitingPatients: total,
    status: INCIDENT_STATUS.ACTIVE,
  });
}

export function syncIncidentMetrics(inc) {
  inc.totalPatients = Math.max(1, Math.round(inc.totalPatients || 1));
  inc.rescuedCount = Math.max(0, Math.min(inc.totalPatients, Math.round(inc.rescuedCount || 0)));
  inc.assignedCount = Math.max(
    0,
    Math.min(inc.totalPatients - inc.rescuedCount, Math.round(inc.assignedCount || 0))
  );
  inc.remainingPatients = Math.max(0, inc.totalPatients - inc.rescuedCount);
  inc.waitingPatients = Math.max(0, inc.totalPatients - inc.rescuedCount - inc.assignedCount);
  inc.status = inc.remainingPatients === 0 ? INCIDENT_STATUS.RESOLVED : INCIDENT_STATUS.ACTIVE;
  return inc;
}

export function formatVehicleId(seq) {
  return `AMB-${String(seq).padStart(2, '0')}`;
}

export function stageLabelVi(stage, missionComplete = false) {
  switch (stage) {
    case VEHICLE_STAGE.IDLE:
      return 'Sẵn sàng';
    case VEHICLE_STAGE.EN_ROUTE:
      return 'Đang đến hiện trường';
    case VEHICLE_STAGE.ON_SCENE:
      return 'Đang tiếp nhận bệnh nhân';
    case VEHICLE_STAGE.RETURNING:
      return 'Đang đưa bệnh nhân về bệnh viện';
    default:
      return 'Sẵn sàng';
  }
}

export function recomputeStationAvailability(stations, fleet) {
  for (const station of stations) {
    station.available = fleet.filter(
      (vehicle) => vehicle.homeStationNodeId === station.nodeId && vehicle.stage === VEHICLE_STAGE.IDLE
    ).length;
  }
}

export function buildFleetFromStations(stations, graph) {
  const sorted = [...stations].sort((a, b) => a.number - b.number);
  const fleet = [];
  let seq = 1;

  for (const st of sorted) {
    const node = graph.node(st.nodeId);
    const pos = node ? { x: node.x, y: node.y } : { x: 0, y: 0 };
    const cap = Math.max(1, Math.min(MAX_VEHICLES_PER_STATION, st.capacity));
    for (let slot = 1; slot <= cap; slot += 1) {
      fleet.push({
        id: formatVehicleId(seq++),
        homeStationNodeId: st.nodeId,
        homeStationNumber: st.number,
        homeStationCode: `S${st.number}`,
        currentStationNodeId: st.nodeId,
        currentStationNumber: st.number,
        currentStationCode: `S${st.number}`,
        slotIndex: slot,
        stage: VEHICLE_STAGE.IDLE,
        wave: 0,
        tripsCompleted: 0,
        carryingVictim: false,
        readyForRTB: false,
        targetAccidentNodeId: null,
        targetAccidentLabel: '',
        targetIncident: null,
        activeRoute: null,
        routeStartSimMin: 0,
        routeElapsedMin: 0,
        onSceneElapsedMin: 0,
        rescueApplied: false,
        missionComplete: false,
        x: pos.x,
        y: pos.y,
        angle: 0,
      });
    }
  }
  return fleet;
}

// Áp dụng kế hoạch C++ trả về lên đội xe để hiển thị. Không đổi phân công,
// không đổi station availability (phần đó lấy từ stationUpdates của C++).
export function applyDispatchPlan({ fleet, routes }) {
  const assigned = [];

  for (const route of routes) {
    const vehicle = fleet.find((item) =>
      item.stage === VEHICLE_STAGE.IDLE && item.homeStationNodeId === route.stationNodeId
    );
    if (!vehicle) continue;

    vehicle.stage = VEHICLE_STAGE.EN_ROUTE;
    vehicle.wave = 1;
    vehicle.activeRoute = route.path;
    vehicle.routeElapsedMin = 0;
    vehicle.onSceneElapsedMin = 0;
    vehicle.rescueApplied = false;
    vehicle.missionComplete = false;
    vehicle.readyForRTB = false;
    vehicle.targetAccidentNodeId = route.accidentNodeId;
    vehicle.targetAccidentLabel = route.incident?.label || `Đỉnh ${route.accidentNodeId}`;
    vehicle.targetIncident = route.incident || null;
    vehicle.plannedRescue = 1;
    assigned.push(vehicle);
  }

  return assigned;
}

export function sampleRoutePosition(route, elapsedMin) {
  if (!route || !route.path || route.path.length === 0) return null;
  if (!route.legs || route.legs.length === 0) {
    const pt = route.path[route.path.length - 1];
    return { x: pt.x, y: pt.y, angle: 0, finished: true, legIndex: 0 };
  }

  const samplePolyline = (points, ratio) => {
    if (!points || points.length < 2) return null;
    const lengths = [];
    let total = 0;
    for (let i = 1; i < points.length; i += 1) {
      const length = Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
      lengths.push(length);
      total += length;
    }
    if (total <= 1e-9) {
      return { x: points[0].x, y: points[0].y, angle: 0 };
    }
    let target = total * Math.max(0, Math.min(1, ratio));
    for (let i = 0; i < lengths.length; i += 1) {
      const length = lengths[i];
      if (target <= length || i === lengths.length - 1) {
        const t = length > 1e-9 ? Math.max(0, Math.min(1, target / length)) : 1;
        const a = points[i];
        const b = points[i + 1];
        return {
          x: a.x + (b.x - a.x) * t,
          y: a.y + (b.y - a.y) * t,
          angle: Math.atan2(b.y - a.y, b.x - a.x),
        };
      }
      target -= length;
    }
    return null;
  };

  for (let i = 0; i < route.legs.length; i += 1) {
    const leg = route.legs[i];
    const startMin = leg.cumulativeMin - leg.timeMin;
    if (elapsedMin <= leg.cumulativeMin) {
      const ratio = leg.timeMin > 1e-9
        ? Math.max(0, Math.min(1, (elapsedMin - startMin) / leg.timeMin))
        : 1;
      const points = leg.geometry || [leg.fromPos, leg.toPos];
      const sample = samplePolyline(points, ratio);
      if (sample) return { ...sample, finished: false, legIndex: i };
    }
  }

  const lastLeg = route.legs[route.legs.length - 1];
  const points = lastLeg.geometry || [lastLeg.fromPos, lastLeg.toPos];
  const end = points[points.length - 1];
  const before = points[Math.max(0, points.length - 2)];
  return {
    x: end.x,
    y: end.y,
    angle: Math.atan2(end.y - before.y, end.x - before.x),
    finished: true,
    legIndex: route.legs.length - 1,
  };
}

// Đồ thị hiện tại là vô hướng, nên đường về bệnh viện dùng lại đúng tuyến đã đi
// nhưng đảo ngược thứ tự các điểm và các đoạn đường.
export function reverseRoute(route) {
  if (!route) return null;

  const reversedLegs = [];
  let cumulativeMin = 0;
  const legs = route.legs || [];

  for (let index = legs.length - 1; index >= 0; index -= 1) {
    const leg = legs[index];
    const originalGeometry = leg.geometry || [leg.fromPos, leg.toPos];
    const geometry = [...originalGeometry].reverse();
    cumulativeMin += leg.timeMin;
    reversedLegs.push({
      ...leg,
      cumulativeMin,
      geometry,
      fromPos: geometry[0],
      toPos: geometry[geometry.length - 1],
    });
  }

  return {
    ...route,
    nodes: [...(route.nodes || [])].reverse(),
    edges: [...(route.edges || [])].reverse(),
    path: [...(route.path || [])].reverse(),
    legs: reversedLegs,
    geometryPath: [...(route.geometryPath || [])].reverse(),
  };
}

function routeDurationMin(route) {
  if (!route || !route.legs || route.legs.length === 0) return 0;
  return route.legs[route.legs.length - 1].cumulativeMin;
}

// Vòng lặp animation thuần trình bày. Không gọi Dijkstra, không phân công lại.
export function tickSingleShotFrame(dtSimMin, { fleet, accidents, stations, sim }) {
  sim.timeMin += dtSimMin;
  const events = [];

  for (const vehicle of fleet) {
    if ((vehicle.stage === VEHICLE_STAGE.EN_ROUTE ||
         vehicle.stage === VEHICLE_STAGE.RETURNING) && vehicle.activeRoute) {
      vehicle.routeElapsedMin += dtSimMin;
      const totalMin = routeDurationMin(vehicle.activeRoute);
      const sample = sampleRoutePosition(vehicle.activeRoute, vehicle.routeElapsedMin);
      if (sample) {
        vehicle.x = sample.x;
        vehicle.y = sample.y;
        vehicle.angle = sample.angle;
      }

      if (vehicle.routeElapsedMin >= totalMin) {
        vehicle.x = sample?.x ?? vehicle.x;
        vehicle.y = sample?.y ?? vehicle.y;

        if (vehicle.stage === VEHICLE_STAGE.EN_ROUTE) {
          vehicle.stage = VEHICLE_STAGE.ON_SCENE;
          vehicle.onSceneElapsedMin = 0;
          events.push({
            type: 'vehicle_arrived',
            message: `🚑 ${vehicle.id} đã tới ${vehicle.targetAccidentLabel || 'hiện trường'}.`,
          });
        } else {
          const patientCount = vehicle.plannedRescue || 1;
          const incident = vehicle.targetIncident;
          if (incident) {
            incident.rescuedCount = Math.min(
              incident.totalPatients,
              incident.rescuedCount + patientCount
            );
            incident.assignedCount = Math.max(0, incident.assignedCount - patientCount);
            syncIncidentMetrics(incident);
          }

          sim.totalRescued += patientCount;
          vehicle.tripsCompleted += 1;
          vehicle.currentStationNodeId = vehicle.homeStationNodeId;
          vehicle.currentStationNumber = vehicle.homeStationNumber;
          vehicle.currentStationCode = vehicle.homeStationCode;
          vehicle.carryingVictim = false;
          vehicle.readyForRTB = false;
          vehicle.missionComplete = true;
          vehicle.stage = VEHICLE_STAGE.IDLE;
          vehicle.activeRoute = null;
          vehicle.routeElapsedMin = 0;
          vehicle.onSceneElapsedMin = 0;
          vehicle.targetAccidentNodeId = null;
          vehicle.targetAccidentLabel = '';
          vehicle.targetIncident = null;

          if (stations) recomputeStationAvailability(stations, fleet);
          events.push({
            type: 'rescue_complete',
            message: `✅ ${vehicle.id} đã đưa ${patientCount} bệnh nhân về bệnh viện gốc S${vehicle.homeStationNumber} và trở lại sẵn sàng.`,
          });
        }
      }
      continue;
    }

    if (vehicle.stage === VEHICLE_STAGE.ON_SCENE && !vehicle.rescueApplied) {
      vehicle.onSceneElapsedMin += dtSimMin;
      if (vehicle.onSceneElapsedMin >= ON_SCENE_DURATION_MIN) {
        vehicle.rescueApplied = true;
        vehicle.carryingVictim = true;
        vehicle.missionComplete = false;
        vehicle.activeRoute = reverseRoute(vehicle.activeRoute);
        vehicle.routeElapsedMin = 0;
        vehicle.stage = VEHICLE_STAGE.RETURNING;
        events.push({
          type: 'patient_loaded',
          message: `🩺 ${vehicle.id} đã tiếp nhận ${vehicle.plannedRescue || 1} bệnh nhân; đang đưa về bệnh viện gốc S${vehicle.homeStationNumber}.`,
        });
      }
    }
  }

  const anyActiveVehicle = fleet.some((vehicle) => vehicle.stage !== VEHICLE_STAGE.IDLE);
  if (!sim.completed && !anyActiveVehicle) {
    sim.completed = true;
    sim.running = false;
    sim.rescueFinishTimeMin = sim.timeMin;
    const waitingPatients = accidents.reduce((total, incident) => {
      syncIncidentMetrics(incident);
      return total + incident.waitingPatients;
    }, 0);
    const waitingMessage = waitingPatients > 0
      ? ` Còn ${waitingPatients} bệnh nhân chưa được xe tiếp nhận.`
      : '';
    events.push({
      type: 'mission_complete',
      message: `🏁 Các xe đã trở về bệnh viện gốc sau ${sim.timeMin.toFixed(2)} phút mô phỏng.${waitingMessage}`,
    });
  }

  return events;
}
