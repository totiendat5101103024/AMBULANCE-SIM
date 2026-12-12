// renderer.js — Bộ dựng hình Canvas 2D: Lưới tọa độ 100%, ảnh nền, đồ thị phẳng, lộ trình RTB & hoạt ảnh xe cứu thương

import {
  GRID_MINOR,
  GRID_MAJOR,
  MERGE_RADIUS,
  TJUNC_RADIUS,
  getRoadSpec,
  snapPointToGrid,
} from '../core/geometry.js';
import { findEdgeSnap, previewRoadPlanar } from '../core/planar_insert.js';
import { VEHICLE_STAGE, INCIDENT_STATUS } from '../core/dispatch.js';

const STATION_PALETTE = [
  '#2563eb',
  '#0891b2',
  '#7c3aed',
  '#d97706',
  '#64748b',
];

function edgePoints(edge, graph) {
  if (Array.isArray(edge.geometry) && edge.geometry.length >= 2) return edge.geometry;
  const a = graph.node(edge.u);
  const b = graph.node(edge.v);
  return a && b ? [a, b] : [];
}

function routeSegmentsForEdge(edge, graph) {
  if (Array.isArray(edge.routeSegments) && edge.routeSegments.length > 0) {
    return edge.routeSegments
      .filter((segment) => Array.isArray(segment.geometry) && segment.geometry.length >= 2)
      .map((segment) => ({
        name: String(segment.name || '').trim(),
        roadType: segment.roadType || edge.typeName || 'local',
        lengthKm: Number(segment.lengthKm || 0),
        timeMin: Number(segment.timeMin || 0),
        geometry: segment.geometry,
      }));
  }

  // Backward compatibility for older local/demo graphs. The HCMUE OSM
  // dataset is regenerated with routeSegments, so its roads are not drawn
  // as a single synthetic straight connector.
  const geometry = edgePoints(edge, graph);
  return geometry.length >= 2 ? [{
    name: String(edge.name || '').trim(),
    roadType: edge.typeName || edge.type || 'local',
    lengthKm: Number(edge.lengthKm || 0),
    timeMin: Number(edge.timeMin || 0),
    geometry,
  }] : [];
}

function mergeConsecutiveStreetSegments(segments) {
  const groups = [];
  for (const segment of segments) {
    const points = segment.geometry;
    if (!Array.isArray(points) || points.length < 2) continue;
    const previous = groups[groups.length - 1];
    const first = points[0];
    const last = previous?.geometry?.[previous.geometry.length - 1];
    const contiguous = last && Math.hypot(last.x - first.x, last.y - first.y) <= 1.2;
    if (previous && contiguous && previous.name === segment.name && previous.roadType === segment.roadType) {
      previous.geometry.push(...points.slice(1));
      previous.lengthKm += segment.lengthKm;
      previous.timeMin += segment.timeMin;
    } else {
      groups.push({
        name: segment.name,
        roadType: segment.roadType,
        lengthKm: segment.lengthKm,
        timeMin: segment.timeMin,
        geometry: points.map((point) => ({ x: point.x, y: point.y })),
      });
    }
  }
  return groups;
}

function polylineMidpoint(points) {
  if (!points || points.length < 2) return null;
  const lengths = [];
  let total = 0;
  for (let i = 1; i < points.length; i++) {
    const length = Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
    lengths.push(length);
    total += length;
  }
  if (total <= 1e-9) return { ...points[0], angle: 0 };
  let target = total * 0.5;
  for (let i = 0; i < lengths.length; i++) {
    const length = lengths[i];
    if (target <= length || i === lengths.length - 1) {
      const t = length > 1e-9 ? target / length : 0;
      const a = points[i];
      const b = points[i + 1];
      let angle = Math.atan2(b.y - a.y, b.x - a.x);
      if (angle > Math.PI * 0.5 || angle < -Math.PI * 0.5) angle += Math.PI;
      return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, angle };
    }
    target -= length;
  }
  return null;
}

function tracePolyline(ctx, points) {
  if (!points || points.length < 2) return false;
  ctx.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i].x, points[i].y);
  return true;
}

function themeAwareLabelColors(textColor, backgroundColor, borderColor) {
  const darkTheme = document.documentElement.dataset.theme === 'dark';
  const normalizedBackground = String(backgroundColor || '').replace(/\s+/g, '').toLowerCase();
  const isLightBackground = normalizedBackground === '#fff' ||
    normalizedBackground === '#ffffff' ||
    normalizedBackground.startsWith('rgba(255,255,255,');

  if (!darkTheme || !isLightBackground) {
    return { textColor, backgroundColor, borderColor };
  }

  return {
    textColor: '#e6edf7',
    backgroundColor: 'rgba(23, 35, 56, 0.97)',
    borderColor: 'rgba(91, 116, 146, 0.88)',
  };
}

export class CanvasRenderer {
  constructor(canvas, camera, bgManager) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.camera = camera;
    this.bgManager = bgManager;
    this.osmBaseCanvas = document.createElement('canvas');
    this.osmBaseCacheKey = null;
  }

  _drawCachedOSMBase(ctx, state, cam, dpr) {
    const width = this.canvas.width;
    const height = this.canvas.height;
    const darkTheme = document.documentElement.dataset.theme === 'dark';
    const cacheKey = {
      mapData: state.mapData,
      theme: darkTheme ? 'dark' : 'light',
      scale: cam.scale,
      offsetX: cam.offsetX,
      offsetY: cam.offsetY,
      viewportWidth: cam.viewportWidth,
      viewportHeight: cam.viewportHeight,
      dpr,
      backgroundImage: this.bgManager?.image || null,
    };
    const previous = this.osmBaseCacheKey;
    const changed = !previous ||
      previous.mapData !== cacheKey.mapData ||
      previous.theme !== cacheKey.theme ||
      previous.scale !== cacheKey.scale ||
      previous.offsetX !== cacheKey.offsetX ||
      previous.offsetY !== cacheKey.offsetY ||
      previous.viewportWidth !== cacheKey.viewportWidth ||
      previous.viewportHeight !== cacheKey.viewportHeight ||
      previous.dpr !== cacheKey.dpr ||
      previous.backgroundImage !== cacheKey.backgroundImage ||
      this.osmBaseCanvas.width !== width ||
      this.osmBaseCanvas.height !== height;

    if (changed) {
      this.osmBaseCanvas.width = width;
      this.osmBaseCanvas.height = height;
      const baseCtx = this.osmBaseCanvas.getContext('2d');
      baseCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      baseCtx.fillStyle = darkTheme ? '#101827' : '#f4f7fc';
      baseCtx.fillRect(0, 0, cam.viewportWidth, cam.viewportHeight);
      baseCtx.save();
      baseCtx.translate(cam.offsetX, cam.offsetY);
      baseCtx.scale(cam.scale, cam.scale);
      if (this.bgManager && this.bgManager.hasImage) {
        this.bgManager.draw(baseCtx, cam);
      }
      this._drawImportedOSMBase(baseCtx, state, cam);
      this._drawDatasetCenter(baseCtx, state);
      baseCtx.restore();
      this.osmBaseCacheKey = cacheKey;
    }

    ctx.drawImage(
      this.osmBaseCanvas,
      0, 0, this.osmBaseCanvas.width, this.osmBaseCanvas.height,
      0, 0, cam.viewportWidth, cam.viewportHeight,
    );
  }

  render(state, nowMs = performance.now()) {
    const ctx = this.ctx;
    const cam = this.camera;
    const dpr = cam.dpr;

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const isOSMMap = state.mapData?.mapType === 'osm';
    if (isOSMMap) {
      // The full 500 m OSM backdrop can contain tens of thousands of polygons.
      // Cache it in screen space and redraw only when map data/camera changes;
      // moving ambulances and route animations then remain inexpensive.
      this._drawCachedOSMBase(ctx, state, cam, dpr);
    } else {
      const darkTheme = document.documentElement.dataset.theme === 'dark';
      ctx.fillStyle = darkTheme ? '#101827' : '#f3f5f7';
      ctx.fillRect(0, 0, cam.viewportWidth, cam.viewportHeight);
    }

    // Áp ma trận Camera cho các lớp tương tác/thuật toán.
    ctx.save();
    ctx.translate(cam.offsetX, cam.offsetY);
    ctx.scale(cam.scale, cam.scale);

    if (!isOSMMap) {
      if (this.bgManager && this.bgManager.hasImage) {
        this.bgManager.draw(ctx, cam);
      }
      this._drawFullViewportGrid(ctx, cam);
      this._drawClosedFaces(ctx, state);
    }

    // 4b) Vùng phục vụ của các trạm (nếu bật, dùng màu xanh dương/tím rất nhạt)
    if (state.showVoronoi && state.placementResult && state.stations.length > 0) {
      this._drawVoronoiHalos(ctx, state);
    }

    // 5) Các cạnh đồ thị theo ba cấp đường, kèm nhãn tên và thời gian di chuyển
    this._drawEdges(ctx, cam, state);

    // 6) Đường đi ngắn nhất A -> B (Dijkstra)
    if (state.pathQuery.result && state.pathQuery.result.reachable) {
      this._drawShortestPathHighlight(ctx, cam, state.pathQuery.result, nowMs);
    }

    // 7) Tuyến điều phối và tuyến xe quay về trạm (nét đứt có hướng)
    this._drawActiveVehicleRoutes(ctx, cam, state, nowMs);

    // 8) Xem trước thao tác chuột (Tách ngã ba <= 10px, Nối đường + Điểm cắt dự kiến)
    this._drawInteractivePreview(ctx, cam, state, nowMs);

    // 9) Đỉnh giao lộ, Trạm cứu thương & Điểm bị thương
    this._drawNodes(ctx, cam, state, nowMs);
    this._drawEdgeIncidents(ctx, cam, state, nowMs);

    // 10) Hiệu ứng vòng sáng vàng thông báo tự tách / gộp giao điểm phẳng
    this._drawHighlightRings(ctx, cam, state, nowMs);

    // 11) Đội xe cứu thương chuyển động thời gian thực
    this._drawFleet(ctx, cam, state, nowMs);

    // 12) Khung quét chọn nhiều điểm (Shift + Kéo chuột)
    if (state.marquee) {
      this._drawMarquee(ctx, cam, state.marquee);
    }

    ctx.restore();

    // 13) Thanh thước tọa độ gọn nhẹ sát mép trên & trái khung nhìn + Tooltip cạnh
    this._drawScreenEdgeRulers(ctx, cam);
    if (state.hoveredEdgeId !== -1 && state.tool !== 'add_road') {
      this._drawHoveredEdgeTooltip(ctx, cam, state);
    }

    ctx.restore();
  }

  _drawFullViewportGrid(ctx, cam) {
    const b = cam.getWorldBounds();
    const inv = 1 / cam.scale;

    // Lưới phụ 25px (ẩn tự động nếu zoom quá nhỏ < 0.38 để không rối mắt)
    if (cam.scale >= 0.38) {
      const startMinorX = Math.floor(b.worldLeft / GRID_MINOR) * GRID_MINOR;
      const endMinorX = Math.ceil(b.worldRight / GRID_MINOR) * GRID_MINOR;
      const startMinorY = Math.floor(b.worldTop / GRID_MINOR) * GRID_MINOR;
      const endMinorY = Math.ceil(b.worldBottom / GRID_MINOR) * GRID_MINOR;

      const alphaMinor = Math.min(0.20, (cam.scale - 0.32) * 0.28);
      ctx.beginPath();
      ctx.strokeStyle = document.documentElement.dataset.theme === 'dark'
        ? `rgba(148, 163, 184, ${(alphaMinor * 0.85).toFixed(3)})`
        : `rgba(148, 163, 184, ${alphaMinor.toFixed(3)})`;
      ctx.lineWidth = inv;

      for (let x = startMinorX; x <= endMinorX; x += GRID_MINOR) {
        if (x % GRID_MAJOR === 0) continue;
        ctx.moveTo(x, b.worldTop);
        ctx.lineTo(x, b.worldBottom);
      }
      for (let y = startMinorY; y <= endMinorY; y += GRID_MINOR) {
        if (y % GRID_MAJOR === 0) continue;
        ctx.moveTo(b.worldLeft, y);
        ctx.lineTo(b.worldRight, y);
      }
      ctx.stroke();
    }

    // Lưới chính 100px luôn phủ kín 100% ở mọi mức zoom
    const majorStep = cam.scale < 0.3 ? GRID_MAJOR * 2 : GRID_MAJOR;
    const startMajorX = Math.floor(b.worldLeft / majorStep) * majorStep;
    const endMajorX = Math.ceil(b.worldRight / majorStep) * majorStep;
    const startMajorY = Math.floor(b.worldTop / majorStep) * majorStep;
    const endMajorY = Math.ceil(b.worldBottom / majorStep) * majorStep;

    ctx.beginPath();
    ctx.strokeStyle = document.documentElement.dataset.theme === 'dark'
      ? 'rgba(148, 163, 184, 0.13)'
      : 'rgba(148, 163, 184, 0.22)';
    ctx.lineWidth = 1.15 * inv;
    for (let x = startMajorX; x <= endMajorX; x += majorStep) {
      ctx.moveTo(x, b.worldTop);
      ctx.lineTo(x, b.worldBottom);
    }
    for (let y = startMajorY; y <= endMajorY; y += majorStep) {
      ctx.moveTo(b.worldLeft, y);
      ctx.lineTo(b.worldRight, y);
    }
    ctx.stroke();

    // Trục gốc (0, 0) nhẹ nhàng để định hướng không gian
    if (b.worldLeft <= 0 && b.worldRight >= 0) {
      ctx.beginPath();
      ctx.strokeStyle = document.documentElement.dataset.theme === 'dark'
        ? 'rgba(148, 163, 184, 0.18)'
        : 'rgba(100, 116, 139, 0.12)';
      ctx.lineWidth = 1.4 * inv;
      ctx.moveTo(0, b.worldTop);
      ctx.lineTo(0, b.worldBottom);
      ctx.stroke();
    }
    if (b.worldTop <= 0 && b.worldBottom >= 0) {
      ctx.beginPath();
      ctx.strokeStyle = document.documentElement.dataset.theme === 'dark'
        ? 'rgba(148, 163, 184, 0.18)'
        : 'rgba(100, 116, 139, 0.12)';
      ctx.lineWidth = 1.4 * inv;
      ctx.moveTo(b.worldLeft, 0);
      ctx.lineTo(b.worldRight, 0);
      ctx.stroke();
    }
  }

  _drawScreenEdgeRulers(ctx, cam) {
    const b = cam.getWorldBounds();
    const step = cam.scale < 0.45 ? 200 : 100;

    const darkTheme = document.documentElement.dataset.theme === 'dark';
    ctx.save();
    ctx.font = '10px "JetBrains Mono", Consolas, monospace';
    ctx.fillStyle = darkTheme ? 'rgba(177, 193, 213, 0.58)' : 'rgba(100, 116, 139, 0.52)';

    const startX = Math.ceil(b.worldLeft / step) * step;
    for (let wx = startX; wx <= b.worldRight; wx += step) {
      const sx = wx * cam.scale + cam.offsetX;
      if (sx < 36 || sx > cam.viewportWidth - 24) continue;
      ctx.fillText(`${wx}`, sx + 3, 12);
    }

    const startY = Math.ceil(b.worldTop / step) * step;
    for (let wy = startY; wy <= b.worldBottom; wy += step) {
      const sy = wy * cam.scale + cam.offsetY;
      if (sy < 22 || sy > cam.viewportHeight - 36) continue;
      ctx.fillText(`${wy}`, 5, sy - 3);
    }
    ctx.restore();
  }

  _drawVoronoiHalos(ctx, state) {
    const assignment = state.placementResult.assignment;
    if (!assignment) return;

    const stationColorMap = new Map();
    state.stations.forEach((s, idx) => {
      stationColorMap.set(s.nodeId, STATION_PALETTE[idx % STATION_PALETTE.length]);
    });

    ctx.save();
    for (const n of state.graph.nodes.values()) {
      const info = assignment.get(n.id);
      if (!info || info.stationNodeId == null) continue;
      const color = stationColorMap.get(info.stationNodeId);
      if (!color) continue;

      const grad = ctx.createRadialGradient(n.x, n.y, 4, n.x, n.y, 58);
      grad.addColorStop(0, `${color}22`);
      grad.addColorStop(1, `${color}00`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(n.x, n.y, 58, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _pointInPolygon(point, polygon) {
    let inside = false;
    for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
      const a = polygon[i];
      const b = polygon[j];
      const crosses = (a.y > point.y) !== (b.y > point.y);
      if (!crosses) continue;
      const xAtY = ((b.x - a.x) * (point.y - a.y)) / (b.y - a.y || 1e-9) + a.x;
      if (point.x < xAtY) inside = !inside;
    }
    return inside;
  }

  _distanceToPolygonBoundary(point, polygon) {
    let minDistance = Infinity;
    for (let i = 0; i < polygon.length; i++) {
      const a = polygon[i];
      const b = polygon[(i + 1) % polygon.length];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const lengthSquared = dx * dx + dy * dy;
      const t = lengthSquared > 0
        ? Math.max(0, Math.min(1, ((point.x - a.x) * dx + (point.y - a.y) * dy) / lengthSquared))
        : 0;
      const nearestX = a.x + t * dx;
      const nearestY = a.y + t * dy;
      minDistance = Math.min(minDistance, Math.hypot(point.x - nearestX, point.y - nearestY));
    }
    return minDistance;
  }

  _drawDatasetCenter(ctx, state) {
    const center = state.mapData?.centerWorld;
    if (!center || !Number.isFinite(center.x) || !Number.isFinite(center.y)) return;

    // The campus marker is a geographic landmark, not a vertex of the graph.
    ctx.save();
    ctx.translate(center.x, center.y);
    ctx.shadowColor = 'rgba(37, 99, 235, 0.24)';
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fillStyle = '#2563eb';
    ctx.fill();
    ctx.shadowBlur = 0;
    const darkTheme = document.documentElement.dataset.theme === 'dark';
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = darkTheme ? '#101827' : '#ffffff';
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 11px Inter, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('H', 0, 0.5);
    ctx.font = '600 10px Inter, Arial, sans-serif';
    ctx.textBaseline = 'bottom';
    ctx.lineWidth = 3;
    ctx.strokeStyle = darkTheme ? 'rgba(16, 24, 39, 0.96)' : 'rgba(255,255,255,0.96)';
    ctx.strokeText('HCMUE', 0, -14);
    ctx.fillStyle = darkTheme ? '#bfdbfe' : '#174ea6';
    ctx.fillText('HCMUE', 0, -14);
    ctx.restore();
  }

  _drawImportedOSMBase(ctx, state, cam) {
    const mapData = state.mapData;
    const darkTheme = document.documentElement.dataset.theme === 'dark';
    const boundary = mapData?.boundary || [];
    if (boundary.length < 3) return;

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(boundary[0][0], boundary[0][1]);
    for (let i = 1; i < boundary.length; i++) ctx.lineTo(boundary[i][0], boundary[i][1]);
    ctx.closePath();
    ctx.fillStyle = darkTheme ? '#101827' : '#f4f7fc';
    ctx.fill();
    ctx.strokeStyle = darkTheme ? '#34445c' : '#dce5ef';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.clip();

    const view = cam?.getWorldBounds?.();
    const inv = 1 / Math.max(cam?.scale || 1, 0.001);

    // 1) Draw every OSM building footprint first. Roads must remain visible
    //    above buildings, just like a conventional street map.
    const buildings = mapData?.buildings || [];
    const fills = darkTheme
      ? ['#18263a', '#1c2a3f', '#172438', '#202d42', '#19283c', '#1c2b40']
      : ['#f7f9fc', '#f2f6fb', '#f5f8fc', '#edf2f8', '#f6f8fb', '#f1f5fa'];
    for (let i = 0; i < buildings.length; i++) {
      const building = buildings[i];
      const box = building.bounds;
      if (view && box && (box.maxX < view.worldLeft || box.minX > view.worldRight || box.maxY < view.worldTop || box.minY > view.worldBottom)) continue;
      for (const ring of (building.rings || [])) {
        if (!Array.isArray(ring) || ring.length < 4) continue;
        ctx.beginPath();
        ctx.moveTo(ring[0][0], ring[0][1]);
        for (let j = 1; j < ring.length; j++) ctx.lineTo(ring[j][0], ring[j][1]);
        ctx.closePath();
        ctx.fillStyle = fills[(i + (building.kind || '').length) % fills.length];
        ctx.fill();
        ctx.strokeStyle = darkTheme ? 'rgba(99, 120, 149, 0.58)' : 'rgba(174, 191, 211, 0.54)';
        ctx.lineWidth = 0.58;
        ctx.stroke();
      }
    }

    // 2) Draw the full OSM street network over the footprints. The highlighted
    //    10-node Graph is drawn later and uses stronger contrast.
    const roads = mapData?.basemapRoads || [];
    const roadStyle = darkTheme ? {
      local: { casing: '#121d2d', color: '#3a4b62', width: 2.5 },
      main: { casing: '#121d2d', color: '#50647e', width: 4.4 },
      highway: { casing: '#121d2d', color: '#7187a2', width: 6.6 },
    } : {
      local: { casing: '#fbfdff', color: '#dce5ef', width: 2.5 },
      main: { casing: '#fbfdff', color: '#cbd8e7', width: 4.4 },
      highway: { casing: '#fbfdff', color: '#b9cadd', width: 6.6 },
    };

    for (const road of roads) {
      const points = road.geometry || [];
      if (points.length < 2) continue;
      const box = road.bounds;
      if (view && box && (box.maxX < view.worldLeft || box.minX > view.worldRight || box.maxY < view.worldTop || box.minY > view.worldBottom)) continue;
      const style = roadStyle[road.roadType] || roadStyle.local;
      ctx.beginPath();
      tracePolyline(ctx, points);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = style.casing;
      ctx.lineWidth = (style.width + 1.6) * inv;
      ctx.stroke();
      ctx.beginPath();
      tracePolyline(ctx, points);
      ctx.strokeStyle = style.color;
      ctx.lineWidth = style.width * inv;
      ctx.stroke();
    }

    // 3) Place repeated, unobtrusive street labels directly on the road.
    //    The time/length labels remain reserved for the 10-node Graph edges.
    const labelRoads = mapData?.basemapRoadLabels || roads;
    const placedLabels = new Map();
    for (const road of labelRoads) {
      const name = String(road.name || '').trim();
      if (!name) continue;
      const roadType = road.roadType || 'local';
      const minimumZoom = roadType === 'local' ? 0.30 : 0.17;
      if ((cam?.scale || 1) < minimumZoom) continue;
      const points = road.geometry || [];
      if (points.length < 2) continue;
      const mid = polylineMidpoint(points);
      if (!mid) continue;
      const screenLength = points.slice(1).reduce((sum, point, index) =>
        sum + Math.hypot(point.x - points[index].x, point.y - points[index].y) * cam.scale, 0);
      const minLength = roadType === 'local' ? 104 : 70;
      if (screenLength < minLength) continue;
      if (view && (mid.x < view.worldLeft - 30 * inv || mid.x > view.worldRight + 30 * inv || mid.y < view.worldTop - 20 * inv || mid.y > view.worldBottom + 20 * inv)) continue;

      const labelKey = `${roadType}:${name}`;
      const screenX = mid.x * cam.scale + cam.offsetX;
      const screenY = mid.y * cam.scale + cam.offsetY;
      const previous = placedLabels.get(labelKey) || [];
      if (previous.some((point) => Math.hypot(point.x - screenX, point.y - screenY) < 168)) continue;

      ctx.save();
      ctx.translate(mid.x, mid.y);
      ctx.rotate(mid.angle);
      ctx.scale(inv, inv);
      ctx.font = roadType === 'highway'
        ? '600 10px "Be Vietnam Pro", Inter, sans-serif'
        : '550 9.2px "Be Vietnam Pro", Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round';
      const maxWidth = Math.min(170, screenLength - 12);
      let label = name;
      while (label.length > 8 && ctx.measureText(label).width > maxWidth) {
        label = `${label.slice(0, -2).trimEnd()}…`;
      }
      ctx.lineWidth = 3.0;
      ctx.strokeStyle = darkTheme ? 'rgba(15, 23, 42, 0.96)' : 'rgba(255,255,255,0.96)';
      ctx.strokeText(label, 0, 0, maxWidth);
      ctx.fillStyle = darkTheme
        ? (roadType === 'highway' ? '#c1d0e3' : '#9fb0c6')
        : (roadType === 'highway' ? '#74869b' : '#8392a5');
      ctx.fillText(label, 0, 0, maxWidth);
      ctx.restore();

      previous.push({ x: screenX, y: screenY });
      placedLabels.set(labelKey, previous);
    }

    ctx.restore();
  }

  _drawBuilding(ctx, center, width, height, angle, paletteIndex, inv, darkTheme = false) {
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const toWorld = (x, y) => ({
      x: center.x + x * cos - y * sin,
      y: center.y + x * sin + y * cos,
    });
    const drawRect = (cx, cy, w, h, fill, stroke, lineWidth = 0.8) => {
      const corners = [
        toWorld(cx - w * 0.5, cy - h * 0.5),
        toWorld(cx + w * 0.5, cy - h * 0.5),
        toWorld(cx + w * 0.5, cy + h * 0.5),
        toWorld(cx - w * 0.5, cy + h * 0.5),
      ];
      ctx.beginPath();
      ctx.moveTo(corners[0].x, corners[0].y);
      for (let i = 1; i < corners.length; i++) ctx.lineTo(corners[i].x, corners[i].y);
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lineWidth * inv;
      ctx.stroke();
    };

    const roofs = darkTheme
      ? ['#26364b', '#2a3b52', '#233349', '#2b3d54', '#25364c', '#2d4058']
      : ['#e5e7e8', '#e9e7e1', '#dfe5e8', '#e8e9e6', '#e2e4e1', '#ece9e3'];
    const roof = roofs[paletteIndex % roofs.length];

    // Shadow, main footprint and a smaller rooftop inset imitate simple map building footprints.
    if (darkTheme) {
      drawRect(1.2 * inv, 1.6 * inv, width, height, 'rgba(0, 0, 0, 0.24)', 'rgba(0, 0, 0, 0.18)', 0.6);
      drawRect(0, 0, width, height, roof, '#526780', 0.9);
      drawRect(-0.4 * inv, -0.2 * inv, width * 0.68, height * 0.62, '#1b2a3e', '#41566f', 0.55);
    } else {
      drawRect(1.2 * inv, 1.6 * inv, width, height, 'rgba(71, 85, 105, 0.10)', 'rgba(71, 85, 105, 0.08)', 0.6);
      drawRect(0, 0, width, height, roof, '#c7cdd1', 0.9);
      drawRect(-0.4 * inv, -0.2 * inv, width * 0.68, height * 0.62, '#f3f3f0', '#d4d8d8', 0.55);
    }

    // A small darker service/roof section gives some buildings a recognizable footprint.
    if (paletteIndex % 3 !== 0) {
      drawRect(
        width * 0.27,
        height * 0.25,
        width * 0.18,
        height * 0.18,
        darkTheme ? '#3a4f68' : '#d5dadd',
        darkTheme ? 'rgba(132, 154, 181, 0.58)' : 'rgba(155, 166, 173, 0.55)',
        0.45,
      );
    }
  }

  _drawClosedFaces(ctx, state) {
    const faces = state.getClosedFaces();
    if (!faces || faces.length === 0) return;

    const darkTheme = document.documentElement.dataset.theme === 'dark';
    const blockFills = darkTheme
      ? ['#142136', '#17263b', '#19283d', '#15243a']
      : ['#f7f7f4', '#f3f5f5', '#f8f7f2', '#f1f3f3'];
    const blockStroke = darkTheme ? 'rgba(88, 111, 140, 0.62)' : 'rgba(203, 210, 214, 0.7)';
    ctx.save();
    for (let faceIndex = 0; faceIndex < faces.length; faceIndex++) {
      const face = faces[faceIndex];
      const points = face.points;
      if (!points || points.length < 3 || face.area < 500) continue;

      // The closed face is the city block. Buildings are placed strictly inside it,
      // so they cannot overlap the road edges that will be drawn afterwards.
      ctx.beginPath();
      ctx.moveTo(points[0].x, points[0].y);
      for (let i = 1; i < points.length; i++) ctx.lineTo(points[i].x, points[i].y);
      ctx.closePath();
      ctx.fillStyle = blockFills[faceIndex % blockFills.length];
      ctx.fill();
      ctx.strokeStyle = blockStroke;
      ctx.lineWidth = 0.8;
      ctx.stroke();

      // Find the dominant block orientation from its longest side.
      let longest = null;
      for (let i = 0; i < points.length; i++) {
        const a = points[i];
        const b = points[(i + 1) % points.length];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const length = Math.hypot(dx, dy);
        if (!longest || length > longest.length) longest = { dx, dy, length };
      }
      if (!longest || longest.length < 24) continue;

      let angle = Math.atan2(longest.dy, longest.dx);
      if (angle > Math.PI * 0.5) angle -= Math.PI;
      if (angle < -Math.PI * 0.5) angle += Math.PI;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      const toLocal = (p) => ({ x: p.x * cos + p.y * sin, y: -p.x * sin + p.y * cos });
      const toWorld = (p) => ({ x: p.x * cos - p.y * sin, y: p.x * sin + p.y * cos });
      const localPoints = points.map(toLocal);
      const minX = Math.min(...localPoints.map((p) => p.x));
      const maxX = Math.max(...localPoints.map((p) => p.x));
      const minY = Math.min(...localPoints.map((p) => p.y));
      const maxY = Math.max(...localPoints.map((p) => p.y));
      if (maxX - minX < 25 || maxY - minY < 22) continue;

      // Deterministic pseudo-random layout: redraws do not make buildings jump around.
      const seedBase = Math.abs(Math.floor((face.centroid?.x || 0) * 17 + (face.centroid?.y || 0) * 31 + faceIndex * 997));
      const placed = [];
      const stepX = 28;
      const stepY = 23;
      let buildingIndex = 0;

      for (let y = minY + 14; y <= maxY - 10 && buildingIndex < 60; y += stepY) {
        for (let x = minX + 15; x <= maxX - 10 && buildingIndex < 60; x += stepX) {
          const hash = (seedBase + Math.round(x * 13) + Math.round(y * 29)) >>> 0;
          const rand1 = ((hash * 1664525 + 1013904223) >>> 0) / 4294967296;
          const rand2 = (((hash + 7919) * 1103515245 + 12345) >>> 0) / 4294967296;
          if (rand1 < 0.16) continue;

          const cx = x + (rand1 - 0.5) * 7;
          const cy = y + (rand2 - 0.5) * 6;
          const width = 13 + rand2 * 8;
          const height = 10 + rand1 * 7;
          const localCorners = [
            { x: cx - width * 0.5, y: cy - height * 0.5 },
            { x: cx + width * 0.5, y: cy - height * 0.5 },
            { x: cx + width * 0.5, y: cy + height * 0.5 },
            { x: cx - width * 0.5, y: cy + height * 0.5 },
          ];
          const worldCorners = localCorners.map(toWorld);
          const worldCenter = toWorld({ x: cx, y: cy });
          const worldSamples = [
            ...worldCorners,
            toWorld({ x: cx, y: cy - height * 0.5 }),
            toWorld({ x: cx + width * 0.5, y: cy }),
            toWorld({ x: cx, y: cy + height * 0.5 }),
            toWorld({ x: cx - width * 0.5, y: cy }),
            worldCenter,
          ];
          const safelyInside = worldSamples.every((point) =>
            this._pointInPolygon(point, points) && this._distanceToPolygonBoundary(point, points) >= 3.5
          );
          if (!safelyInside) continue;

          // Keep a small gap between adjacent footprints.
          const overlaps = placed.some((r) =>
            Math.abs(cx - r.x) < (width + r.width) * 0.5 + 2 &&
            Math.abs(cy - r.y) < (height + r.height) * 0.5 + 2
          );
          if (overlaps) continue;

          this._drawBuilding(ctx, worldCenter, width, height, angle, seedBase + buildingIndex, 1, darkTheme);
          placed.push({ x: cx, y: cy, width, height });
          buildingIndex++;
        }
      }

      // Very small blocks receive a single modest footprint when there is room.
      if (buildingIndex === 0 && face.area > 1100) {
        const center = face.centroid && this._pointInPolygon(face.centroid, points) ? face.centroid : toWorld({ x: (minX + maxX) * 0.5, y: (minY + maxY) * 0.5 });
        if (this._pointInPolygon(center, points)) this._drawBuilding(ctx, center, 13, 10, angle, seedBase, 1, darkTheme);
      }
    }
    ctx.restore();
  }

  _drawEdges(ctx, cam, state) {
    const inv = 1 / cam.scale;
    const darkTheme = document.documentElement.dataset.theme === 'dark';
    const imported = state.mapData?.mapType === 'osm';
    const edgesOrdered = [...state.graph.edges.values()].sort((a, b) => a.type - b.type);

    // Graph routes use restrained map-like colours and solid, slim strokes.
    // Each OSM street section is drawn separately on its real road geometry.
    const styleFor = (key) => {
      if (darkTheme) {
        if (key === 'highway') return { color: '#b8cbe2', casing: '#0b1220', width: 3.0 };
        if (key === 'main') return { color: '#9fb6d1', casing: '#0b1220', width: 2.7 };
        return { color: '#829bb8', casing: '#0b1220', width: 2.25 };
      }
      if (key === 'highway') return { color: '#7D91A8', casing: '#FFFFFF', width: 3.0 };
      if (key === 'main') return { color: '#8296AD', casing: '#FFFFFF', width: 2.7 };
      return { color: '#9AA9B8', casing: '#FFFFFF', width: 2.25 };
    };

    const preparedEdges = edgesOrdered.map((edge) => ({
      edge,
      groups: mergeConsecutiveStreetSegments(routeSegmentsForEdge(edge, state.graph)),
    }));

    // 1) Draw every actual street part of each selected Graph route. For OSM
    //    edges this comes from routeSegments, not a straight line between nodes.
    for (const { edge, groups } of preparedEdges) {
      const selected = edge.id === state.selectedEdgeId;
      const hovered = edge.id === state.hoveredEdgeId;
      for (const group of groups) {
        const points = group.geometry;
        if (points.length < 2) continue;
        const spec = getRoadSpec(group.roadType);
        const road = styleFor(spec.key);
        const widthScale = Math.min(1.15, Math.max(0.88, inv));
        const width = road.width * widthScale;
        const color = selected ? '#2563EB' : hovered ? '#0F766E' : road.color;

        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        tracePolyline(ctx, points);
        ctx.strokeStyle = selected || hovered ? 'rgba(37, 99, 235, 0.12)' : road.casing;
        ctx.lineWidth = width + (selected || hovered ? 4.2 : 2.0) * widthScale;
        ctx.stroke();

        ctx.beginPath();
        tracePolyline(ctx, points);
        ctx.strokeStyle = color;
        ctx.lineWidth = width + (selected || hovered ? 0.45 : 0);
        ctx.setLineDash([]);
        ctx.stroke();
        ctx.restore();
      }
    }

    // 2) Labels belong to real named street sections. Group adjacent OSM
    //    pieces with the same street name and show that section's own length
    //    and estimated travel time, rather than a confusing list of streets
    //    attached to the whole multi-street Graph super-edge.
    if (!imported) {
      // Editable/demo graph: preserve its simple per-edge labels.
      for (const { edge, groups } of preparedEdges) {
        const group = groups[0];
        if (!group) continue;
        this._drawRouteStreetLabel(ctx, cam, group, edge.id === state.selectedEdgeId);
      }
      return;
    }

    const labelCandidates = [];
    const longestByStreet = new Map();
    for (const { edge, groups } of preparedEdges) {
      const selected = edge.id === state.selectedEdgeId;
      const hovered = edge.id === state.hoveredEdgeId;
      for (const group of groups) {
        const name = String(group.name || '').trim();
        if (!name || name === 'Đường không tên') continue;
        const points = group.geometry;
        if (points.length < 2) continue;
        const screenLength = points.slice(1).reduce((sum, point, index) =>
          sum + Math.hypot(point.x - points[index].x, point.y - points[index].y) * cam.scale, 0);
        const minimumLength = group.roadType === 'local' ? 88 : 68;
        if (screenLength < minimumLength || cam.scale < 0.34) continue;
        const key = `${group.roadType}:${name}`;
        const candidate = { edge, group, screenLength, selected, hovered };
        const previous = longestByStreet.get(key);
        if (!previous || candidate.screenLength > previous.screenLength) longestByStreet.set(key, candidate);
      }
    }
    labelCandidates.push(...longestByStreet.values());
    labelCandidates.sort((a, b) => b.screenLength - a.screenLength);

    const placed = [];
    const maxLabels = cam.scale >= 0.75 ? 22 : 14;
    let labelCount = 0;
    for (const candidate of labelCandidates) {
      if (labelCount >= maxLabels) break;
      const { group, selected, hovered, screenLength } = candidate;
      const mid = polylineMidpoint(group.geometry);
      if (!mid) continue;

      const spec = getRoadSpec(group.roadType);
      const fontSize = group.roadType === 'highway' ? 10.0 : group.roadType === 'main' ? 9.2 : 8.6;
      const maxTextWidth = Math.max(58, Math.min(210, screenLength - 12));
      ctx.save();
      ctx.font = `650 ${fontSize}px "Be Vietnam Pro", Inter, sans-serif`;
      let name = group.name;
      while (name.length > 7 && ctx.measureText(name).width > maxTextWidth) {
        name = `${name.slice(0, -2).trimEnd()}…`;
      }
      const nameWidth = Math.min(maxTextWidth, ctx.measureText(name).width);
      const showDetails = screenLength >= 112 && cam.scale >= 0.52;
      const detail = `${group.lengthKm.toFixed(2)} km · ${group.timeMin.toFixed(1)} phút`;
      const detailWidth = showDetails ? Math.min(maxTextWidth, nameWidth, ctx.measureText(detail).width) : 0;
      const boxWidth = Math.max(nameWidth, detailWidth);
      const boxHeight = showDetails ? 23 : 13;
      ctx.restore();

      const screenX = mid.x * cam.scale + cam.offsetX;
      const screenY = mid.y * cam.scale + cam.offsetY;
      const angle = mid.angle;
      const boxW = Math.abs(Math.cos(angle)) * boxWidth + Math.abs(Math.sin(angle)) * boxHeight;
      const boxH = Math.abs(Math.sin(angle)) * boxWidth + Math.abs(Math.cos(angle)) * boxHeight;
      const rect = {
        left: screenX - boxW * 0.5 - 7,
        right: screenX + boxW * 0.5 + 7,
        top: screenY - boxH * 0.5 - 5,
        bottom: screenY + boxH * 0.5 + 5,
      };
      if (placed.some((other) =>
        rect.left < other.right && rect.right > other.left &&
        rect.top < other.bottom && rect.bottom > other.top
      )) continue;

      ctx.save();
      ctx.translate(mid.x, mid.y);
      ctx.rotate(mid.angle);
      ctx.scale(inv, inv);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round';
      ctx.font = `650 ${fontSize}px "Be Vietnam Pro", Inter, sans-serif`;
      const nameColor = selected ? '#60a5fa' : hovered ? '#5ee0b0' : (darkTheme
        ? (spec.key === 'highway' ? '#d0dced' : '#b0c1d6')
        : (spec.key === 'highway' ? '#71839A' : '#64758A'));
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = darkTheme ? 'rgba(15, 23, 42, 0.96)' : 'rgba(255,255,255,0.96)';
      ctx.strokeText(name, 0, -4, maxTextWidth);
      ctx.fillStyle = nameColor;
      ctx.fillText(name, 0, -4, maxTextWidth);
      if (showDetails) {
        ctx.font = '550 7.7px "JetBrains Mono", Consolas, monospace';
        ctx.lineWidth = 2.1;
        ctx.strokeStyle = darkTheme ? 'rgba(15, 23, 42, 0.96)' : 'rgba(255,255,255,0.96)';
        ctx.strokeText(detail, 0, 7, maxTextWidth);
        ctx.fillStyle = selected ? '#60a5fa' : (darkTheme ? '#9fb0c6' : '#687789');
        ctx.fillText(detail, 0, 7, maxTextWidth);
      }
      ctx.restore();
      placed.push(rect);
      labelCount++;
    }
  }

  _drawRouteStreetLabel(ctx, cam, group, selected = false) {
    const points = group.geometry;
    if (!points || points.length < 2) return;
    const mid = polylineMidpoint(points);
    if (!mid) return;
    const screenLength = points.slice(1).reduce((sum, point, index) =>
      sum + Math.hypot(point.x - points[index].x, point.y - points[index].y) * cam.scale, 0);
    if (screenLength < 72 || cam.scale < 0.34) return;
    const inv = 1 / cam.scale;
    const darkTheme = document.documentElement.dataset.theme === 'dark';
    const maxWidth = Math.min(180, screenLength - 12);
    const detail = `${group.lengthKm.toFixed(2)} km · ${group.timeMin.toFixed(1)} phút`;
    ctx.save();
    ctx.translate(mid.x, mid.y);
    ctx.rotate(mid.angle);
    ctx.scale(inv, inv);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.font = '650 9.4px "Be Vietnam Pro", Inter, sans-serif';
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = darkTheme ? 'rgba(15, 23, 42, 0.96)' : 'rgba(255,255,255,0.97)';
    ctx.strokeText(group.name || '', 0, -2, maxWidth);
    ctx.fillStyle = selected ? '#60a5fa' : (darkTheme ? '#c3d1e2' : '#425466');
    ctx.fillText(group.name || '', 0, -2, maxWidth);
    ctx.font = '550 8px "JetBrains Mono", Consolas, monospace';
    ctx.strokeStyle = darkTheme ? 'rgba(15, 23, 42, 0.96)' : 'rgba(255,255,255,0.97)';
    ctx.strokeText(detail, 0, 9, maxWidth);
    ctx.fillStyle = darkTheme ? '#9fb0c6' : '#687789';
    ctx.fillText(detail, 0, 9, maxWidth);
    ctx.restore();
  }

  _drawShortestPathHighlight(ctx, cam, pathRes, nowMs) {
    const routePoints = pathRes.geometryPath?.length >= 2 ? pathRes.geometryPath : pathRes.path;
    if (!routePoints || routePoints.length < 2) return;
    const darkTheme = document.documentElement.dataset.theme === 'dark';
    const inv = 1 / cam.scale;

    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i < routePoints.length; i++) {
      const point = routePoints[i];
      if (i === 0) ctx.moveTo(point.x, point.y);
      else ctx.lineTo(point.x, point.y);
    }
    ctx.strokeStyle = darkTheme ? 'rgba(15, 23, 42, 0.96)' : 'rgba(255, 255, 255, 0.98)';
    ctx.lineWidth = 9 * inv;
    ctx.stroke();

    ctx.beginPath();
    for (let i = 0; i < routePoints.length; i++) {
      const point = routePoints[i];
      if (i === 0) ctx.moveTo(point.x, point.y);
      else ctx.lineTo(point.x, point.y);
    }
    ctx.strokeStyle = '#315FC6';
    ctx.lineWidth = 5.0 * inv;
    ctx.setLineDash([]);
    ctx.stroke();
    ctx.restore();
  }

  _drawActiveVehicleRoutes(ctx, cam, state, nowMs) {
    const inv = 1 / cam.scale;

    for (const vehicle of state.fleet) {
      if (!vehicle.activeRoute || !vehicle.activeRoute.legs || vehicle.activeRoute.legs.length === 0) continue;

      const legs = vehicle.activeRoute.legs;
      const isOnScene = vehicle.stage === VEHICLE_STAGE.ON_SCENE;
      const isReturning = vehicle.stage === VEHICLE_STAGE.RETURNING;
      const routeColor = isOnScene ? '#d97706' : (isReturning ? '#0f8b8d' : '#315FC6');
      const routeGlow = isOnScene
        ? 'rgba(217, 119, 6, 0.18)'
        : (isReturning ? 'rgba(15, 139, 141, 0.18)' : 'rgba(49, 95, 198, 0.18)');

      ctx.save();
      const routeGeometry = [];
      for (const leg of legs) {
        const points = leg.geometry || [leg.fromPos, leg.toPos];
        for (let pointIndex = 0; pointIndex < points.length; pointIndex++) {
          if (routeGeometry.length > 0 && pointIndex === 0) continue;
          routeGeometry.push(points[pointIndex]);
        }
      }
      ctx.beginPath();
      tracePolyline(ctx, routeGeometry);
      ctx.strokeStyle = document.documentElement.dataset.theme === 'dark'
        ? 'rgba(15, 23, 42, 0.96)'
        : 'rgba(255, 255, 255, 0.98)';
      ctx.lineWidth = 9 * inv;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke();

      ctx.beginPath();
      tracePolyline(ctx, routeGeometry);
      ctx.strokeStyle = routeGlow;
      ctx.lineWidth = 7 * inv;
      ctx.stroke();

      ctx.beginPath();
      tracePolyline(ctx, routeGeometry);
      ctx.strokeStyle = routeColor;
      ctx.lineWidth = 3.1 * inv;
      // Tuyến đang chạy: đi đến hiện trường hoặc quay về bệnh viện gốc.
      ctx.setLineDash([]);
      ctx.lineDashOffset = 0;
      ctx.stroke();

      // Mũi tên chuyển động nhỏ theo chiều xe đang đi.
      ctx.fillStyle = routeColor;
      for (const leg of legs) {
        const points = leg.geometry || [leg.fromPos, leg.toPos];
        const mid = polylineMidpoint(points);
        if (!mid) continue;
        ctx.save();
        ctx.translate(mid.x, mid.y);
        ctx.rotate(mid.angle);
        const size = 5.3 * inv;
        ctx.beginPath();
        ctx.moveTo(size, 0);
        ctx.lineTo(-size, -size * 0.72);
        ctx.lineTo(-size * 0.55, 0);
        ctx.lineTo(-size, size * 0.72);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }
  }

  _drawInteractivePreview(ctx, cam, state) {
    if (!state.cursorInside) return;
    const inv = 1 / cam.scale;

    let targetPos = { ...state.cursorWorld };
    if (state.snapGrid) {
      targetPos = snapPointToGrid(targetPos.x, targetPos.y, GRID_MINOR);
    }

    // Kiểm tra bắt ngã ba <= 10px cho chế độ Thêm điểm (N) và Nối đường (E)
    if (state.tool === 'add_node' || state.tool === 'add_road') {
      const nearNode = state.graph.findNodeNear(state.cursorWorld, MERGE_RADIUS);
      let edgeSnap = null;
      if (nearNode === -1 && state.autoSplit) {
        edgeSnap = findEdgeSnap(state.graph, state.cursorWorld, TJUNC_RADIUS, MERGE_RADIUS);
        if (edgeSnap.hit) {
          targetPos = edgeSnap.point;
        }
      } else if (nearNode !== -1) {
        const nn = state.graph.node(nearNode);
        targetPos = { x: nn.x, y: nn.y };
      }

      // Hiển thị điểm bắt ngã ba vuông góc
      if (edgeSnap && edgeSnap.hit) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(edgeSnap.point.x, edgeSnap.point.y, 7 * inv, 0, Math.PI * 2);
        ctx.strokeStyle = '#d97706';
        ctx.lineWidth = 2 * inv;
        ctx.stroke();
        ctx.fillStyle = 'rgba(217, 119, 6, 0.16)';
        ctx.fill();

        ctx.translate(edgeSnap.point.x, edgeSnap.point.y - 16 * inv);
        ctx.scale(inv, inv);
        this._drawTagPill(ctx, 'Tách giao lộ', '#92400e', '#fffbeb', '#fbbf24');
        ctx.restore();
      } else if (state.tool === 'add_node' && nearNode === -1) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(targetPos.x, targetPos.y, 5.5 * inv, 0, Math.PI * 2);
        ctx.strokeStyle = '#2563eb';
        ctx.lineWidth = 1.6 * inv;
        ctx.setLineDash([3 * inv, 3 * inv]);
        ctx.stroke();
        ctx.restore();
      }

      // Xem trước đoạn đường đang nối từ roadStartNodeId -> con trỏ
      if (state.tool === 'add_road' && state.roadStartNodeId !== -1 && state.graph.hasNode(state.roadStartNodeId)) {
        const startNode = state.graph.node(state.roadStartNodeId);
        const preview = previewRoadPlanar(
          state.graph,
          state.roadStartNodeId,
          targetPos,
          nearNode,
          state.roadType,
          { autoSplit: state.autoSplit, mergeRadius: MERGE_RADIUS }
        );

        if (preview) {
          ctx.save();
          ctx.beginPath();
          ctx.moveTo(startNode.x, startNode.y);
          ctx.lineTo(targetPos.x, targetPos.y);
          ctx.strokeStyle = preview.blockedReason ? '#ef4444' : preview.roadSpec.color;
          ctx.lineWidth = preview.roadSpec.width * inv;
          ctx.setLineDash([7 * inv, 5 * inv]);
          ctx.stroke();
          ctx.setLineDash([]);

          // Vẽ các điểm cắt phẳng dự kiến ngay trên đường kéo
          for (const cut of preview.cuts) {
            ctx.beginPath();
            ctx.arc(cut.x, cut.y, 6.5 * inv, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(251, 191, 36, 0.32)';
            ctx.fill();
            ctx.strokeStyle = '#d97706';
            ctx.lineWidth = 2 * inv;
            ctx.stroke();
          }

          // Nhãn thông tin xem trước ngay trên con trỏ
          ctx.translate(targetPos.x + 14 * inv, targetPos.y - 14 * inv);
          ctx.scale(inv, inv);
          let label = `${preview.lengthKm.toFixed(2)} km · ${preview.timeMin.toFixed(2)} phút`;
          if (preview.cuts.length > 0) label += ` · ✂️ ${preview.cuts.length} giao điểm`;
          if (preview.blockedReason) label = `⚠ ${preview.blockedReason}`;
          this._drawTagPill(
            ctx,
            label,
            preview.blockedReason ? '#b91c1c' : '#334155',
            'rgba(255, 255, 255, 0.98)',
            preview.blockedReason ? '#ef4444' : preview.roadSpec.color
          );
          ctx.restore();
        }
      }
    }
  }

  _drawNodes(ctx, cam, state, nowMs) {
    const inv = 1 / cam.scale;
    const darkTheme = document.documentElement.dataset.theme === 'dark';
    const pulse = (Math.sin(nowMs * 0.0055) + 1) * 0.5;

    for (const node of state.graph.nodes.values()) {
      const isSelected = state.selectedNodeIds.has(node.id);
      const isHovered = state.hoveredNodeId === node.id;
      const isRoadStart = state.roadStartNodeId === node.id;
      const isPathA = state.pathQuery.sourceId === node.id;
      const isPathB = state.pathQuery.targetId === node.id;
      const station = state.getStation(node.id);
      const accident = state.getAccident(node.id);

      // Vòng cảnh báo đỏ dạng pulse tại điểm tai nạn.
      if (accident) {
        const resolved = accident.status === INCIDENT_STATUS.RESOLVED;
        const radius = (14 + pulse * 11) * inv;
        ctx.save();
        ctx.beginPath();
        ctx.arc(node.x, node.y, radius, 0, Math.PI * 2);
        ctx.fillStyle = resolved ? 'rgba(16, 185, 129, 0.08)' : `rgba(220, 38, 38, ${(0.16 * (1 - pulse * 0.55)).toFixed(3)})`;
        ctx.fill();
        ctx.strokeStyle = resolved ? 'rgba(16, 185, 129, 0.36)' : `rgba(220, 38, 38, ${(0.58 * (1 - pulse * 0.45)).toFixed(3)})`;
        ctx.lineWidth = 1.5 * inv;
        ctx.stroke();
        ctx.restore();
      }

      if (isSelected || isHovered || isRoadStart || isPathA || isPathB) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(node.x, node.y, 14 * inv, 0, Math.PI * 2);
        ctx.strokeStyle = isRoadStart ? '#0f766e' : isPathA || isPathB ? '#d97706' : '#2563eb';
        ctx.lineWidth = 2.2 * inv;
        ctx.stroke();
        ctx.restore();
      }

      // Trạm: vòng định vị xanh và dấu thập y tế, tương tự ký hiệu trên bản đồ.
      if (station) {
        const size = 10.5 * inv;
        ctx.save();
        ctx.beginPath();
        ctx.arc(node.x, node.y, 18 * inv, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(37, 99, 235, 0.07)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(37, 99, 235, 0.28)';
        ctx.lineWidth = 1.15 * inv;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(node.x, node.y, size, 0, Math.PI * 2);
        ctx.fillStyle = '#2563eb';
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.4 * inv;
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        const arm = 5.4 * inv;
        const thick = 2.25 * inv;
        ctx.fillRect(node.x - arm, node.y - thick * 0.5, arm * 2, thick);
        ctx.fillRect(node.x - thick * 0.5, node.y - arm, thick, arm * 2);

        const dotGap = 5.5 * inv;
        const startDotX = node.x - ((station.capacity - 1) * dotGap) * 0.5;
        for (let i = 0; i < station.capacity; i++) {
          ctx.beginPath();
          ctx.arc(startDotX + i * dotGap, node.y + size + 4.4 * inv, 2.0 * inv, 0, Math.PI * 2);
          ctx.fillStyle = i < station.available ? '#0f766e' : '#cbd5e1';
          ctx.fill();
        }
        ctx.restore();
      } else if (accident) {
        // Tai nạn: tâm đỏ và hai vòng cảnh báo mảnh để dễ nhận biết trên nền sáng.
        const resolved = accident.status === INCIDENT_STATUS.RESOLVED;
        const radius = 9.2 * inv;
        ctx.save();
        for (const ringRadius of [14.5, 19]) {
          ctx.beginPath();
          ctx.arc(node.x, node.y, ringRadius * inv, 0, Math.PI * 2);
          ctx.strokeStyle = resolved ? 'rgba(15, 118, 110, 0.20)' : 'rgba(220, 38, 38, 0.22)';
          ctx.lineWidth = 1.15 * inv;
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.arc(node.x, node.y, radius, 0, Math.PI * 2);
        ctx.fillStyle = resolved ? '#0f766e' : '#dc2626';
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.3 * inv;
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        if (resolved) {
          ctx.font = `800 ${11 * inv}px system-ui, sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('✓', node.x, node.y + 0.5 * inv);
        } else {
          const arm = 4.7 * inv;
          const thick = 2.0 * inv;
          ctx.fillRect(node.x - arm, node.y - thick * 0.5, arm * 2, thick);
          ctx.fillRect(node.x - thick * 0.5, node.y - arm, thick, arm);
        }
        ctx.restore();
      } else if (node.isIntersection) {
        const radius = 5.7 * inv;
        ctx.save();
        ctx.beginPath();
        ctx.arc(node.x, node.y, radius, 0, Math.PI * 2);
        ctx.fillStyle = darkTheme ? '#26364c' : '#ffffff';
        ctx.fill();
        ctx.strokeStyle = darkTheme ? '#9aabc0' : '#64748b';
        ctx.lineWidth = 1.8 * inv;
        ctx.stroke();
        ctx.restore();
      } else {
        const radius = 5.2 * inv;
        ctx.save();
        ctx.beginPath();
        ctx.arc(node.x, node.y, radius, 0, Math.PI * 2);
        ctx.fillStyle = isSelected ? '#2563eb' : (darkTheme ? '#1b2a40' : '#ffffff');
        ctx.fill();
        ctx.strokeStyle = isSelected ? '#ffffff' : (darkTheme ? '#a8b9cf' : '#475569');
        ctx.lineWidth = 1.7 * inv;
        ctx.stroke();
        ctx.restore();
      }

      if (cam.scale < 0.34) continue;
      ctx.save();
      ctx.translate(node.x, node.y);
      ctx.scale(inv, inv);

      if (station) {
        this._drawBadgeAt(ctx, 0, -23, `TRẠM ${station.number} · ${node.label}`, '#ffffff', '#2563eb', '#1d4ed8');
      } else if (accident) {
        const resolved = accident.status === INCIDENT_STATUS.RESOLVED;
        let label = resolved
          ? `ĐÃ CỨU ${accident.rescuedCount}/${accident.totalPatients}`
          : `${accident.remainingPatients} NGƯỜI BỊ THƯƠNG`;
        if (accident.source === 'random') label = `🎲 ${label}`;
        if (!resolved && accident.waitingPatients > 0) label += ` · CHỜ ${accident.waitingPatients}`;
        this._drawBadgeAt(ctx, 0, -22, label, '#ffffff', resolved ? '#0f766e' : '#dc2626', resolved ? '#0f766e' : '#b91c1c');
      } else if (!node.hideLabel) {
        const labelColor = node.isIntersection ? '#92400e' : '#344054';
        this._drawBadgeAt(ctx, 0, -12, node.label, labelColor, 'rgba(255,255,255,0.96)', '#cbd5e1');
      }

      if (isPathA || isPathB) {
        this._drawBadgeAt(ctx, 0, station ? -43 : accident ? -42 : -30,
          isPathA ? 'ĐIỂM ĐẦU' : 'ĐIỂM ĐÍCH', '#ffffff', '#d97706', '#b45309');
      }
      ctx.restore();
    }
  }

  _drawEdgeIncidents(ctx, cam, state, nowMs) {
    const inv = 1 / cam.scale;
    const pulse = (Math.sin(nowMs * 0.0055) + 1) * 0.5;

    for (const incident of state.accidents) {
      if (incident.locationType !== 'edge' || !incident.position) continue;
      const { x, y } = incident.position;
      const resolved = incident.status === INCIDENT_STATUS.RESOLVED;
      const color = resolved ? '#0f766e' : '#dc2626';

      ctx.save();
      ctx.beginPath();
      ctx.arc(x, y, (17 + pulse * 7) * inv, 0, Math.PI * 2);
      ctx.fillStyle = resolved ? 'rgba(15, 118, 110, 0.07)' : `rgba(220, 38, 38, ${(0.15 * (1 - pulse * 0.45)).toFixed(3)})`;
      ctx.fill();
      ctx.strokeStyle = resolved ? 'rgba(15, 118, 110, 0.30)' : 'rgba(220, 38, 38, 0.42)';
      ctx.lineWidth = 1.4 * inv;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(x, y, 8.8 * inv, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.2 * inv;
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      if (resolved) {
        ctx.font = `800 ${11 * inv}px system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('✓', x, y + 0.5 * inv);
      } else {
        ctx.fillRect(x - 4.6 * inv, y - 1.1 * inv, 9.2 * inv, 2.2 * inv);
        ctx.fillRect(x - 1.1 * inv, y - 4.6 * inv, 2.2 * inv, 9.2 * inv);
      }
      ctx.restore();

      if (cam.scale < 0.34) continue;
      const label = resolved
        ? `ĐÃ CỨU ${incident.rescuedCount}/${incident.totalPatients}`
        : `${incident.remainingPatients} NGƯỜI · TRÊN ĐƯỜNG`;
      this._drawBadgeAt(
        ctx,
        x,
        y - 23 * inv,
        label,
        '#ffffff',
        resolved ? '#0f766e' : '#dc2626',
        resolved ? '#0f766e' : '#b91c1c'
      );
    }
  }

  _drawHighlightRings(ctx, cam, state, nowMs) {
    if (state.highlightRings.length === 0) return;
    const inv = 1 / cam.scale;

    state.highlightRings = state.highlightRings.filter((r) => nowMs - r.bornAt < r.durationMs);
    for (const ring of state.highlightRings) {
      const t = (nowMs - ring.bornAt) / ring.durationMs;
      const ease = 1 - Math.pow(1 - t, 3);
      const radius = (8 + ease * 28) * inv;
      const alpha = Math.max(0, 1 - t);

      ctx.save();
      ctx.beginPath();
      ctx.arc(ring.x, ring.y, radius, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(251, 191, 36, ${(alpha * 0.95).toFixed(3)})`;
      ctx.lineWidth = 2.6 * inv;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(ring.x, ring.y, radius * 0.55, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(251, 191, 36, ${(alpha * 0.25).toFixed(3)})`;
      ctx.fill();
      ctx.restore();
    }
  }

  _drawFleet(ctx, cam, state, nowMs) {
    const inv = 1 / cam.scale;
    const flash = Math.floor(nowMs / 170) % 2 === 0;
    const visibleVehicles = state.fleet.filter((vehicle) => vehicle.stage !== VEHICLE_STAGE.IDLE);
    const occupied = [];

    visibleVehicles.forEach((vehicle) => {
      const onScene = vehicle.stage === VEHICLE_STAGE.ON_SCENE;
      const returning = vehicle.stage === VEHICLE_STAGE.RETURNING;
      const routeColor = onScene ? '#d97706' : (returning ? '#0f8b8d' : '#315fc6');

      let x = vehicle.x;
      let y = vehicle.y;
      let overlap = 0;
      for (const other of occupied) {
        if (Math.hypot(other.x - x, other.y - y) < 25 * inv) overlap++;
      }
      if (overlap) {
        const side = overlap % 2 ? 1 : -1;
        const shift = Math.ceil(overlap / 2) * 8 * inv * side;
        x += Math.cos(vehicle.angle + Math.PI * 0.5) * shift;
        y += Math.sin(vehicle.angle + Math.PI * 0.5) * shift;
      }
      occupied.push({ x, y });

      ctx.save();
      ctx.translate(x, y);

      // Glow nhẹ và vòng tiến độ sơ cứu.
      ctx.beginPath();
      ctx.arc(0, 0, 15 * inv, 0, Math.PI * 2);
      ctx.fillStyle = `${routeColor}18`;
      ctx.fill();
      if (onScene) {
        const progress = Math.min(1, vehicle.onSceneElapsedMin / 0.35);
        ctx.beginPath();
        ctx.arc(0, 0, 17 * inv, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * progress);
        ctx.strokeStyle = vehicle.missionComplete ? '#0f766e' : '#d97706';
        ctx.lineWidth = 2.5 * inv;
        ctx.stroke();
      }

      // Xe cứu thương nhìn từ trên xuống: thân trắng, viền đỏ, dấu thập y tế và đèn nhấp nháy.
      ctx.save();
      ctx.rotate(vehicle.angle);
      const w = 24 * inv;
      const h = 14 * inv;
      ctx.shadowColor = 'rgba(15, 23, 42, 0.22)';
      ctx.shadowBlur = 5 * inv;
      this._roundRect(ctx, -w * 0.5, -h * 0.5, w, h, 3.2 * inv);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = '#2563eb';
      ctx.lineWidth = 1.8 * inv;
      ctx.stroke();

      // Cabin/windshield phía đầu xe.
      this._roundRect(ctx, w * 0.15, -h * 0.34, w * 0.25, h * 0.68, 1.5 * inv);
      ctx.fillStyle = '#bfdbfe';
      ctx.fill();
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 0.7 * inv;
      ctx.stroke();

      // Dấu thập đỏ trên thân xe.
      ctx.fillStyle = '#2563eb';
      const arm = 3.4 * inv;
      const thick = 1.55 * inv;
      ctx.fillRect(-w * 0.22 - arm, -thick * 0.5, arm * 2, thick);
      ctx.fillRect(-w * 0.22 - thick * 0.5, -arm, thick, arm * 2);

      // Đèn nóc xanh/đỏ nhấp nháy.
      ctx.fillStyle = flash ? '#ef4444' : '#2563eb';
      this._roundRect(ctx, -w * 0.08, -h * 0.52, w * 0.18, 2.5 * inv, 1 * inv);
      ctx.fill();
      ctx.fillStyle = flash ? '#2563eb' : '#ef4444';
      this._roundRect(ctx, w * 0.10, -h * 0.52, w * 0.18, 2.5 * inv, 1 * inv);
      ctx.fill();
      ctx.restore();

      let tag = `${vehicle.id} → ${vehicle.targetAccidentLabel || ''}`;
      if (onScene) tag = `${vehicle.id} · TIẾP NHẬN BỆNH NHÂN`;
      if (returning) tag = `${vehicle.id} · VỀ BỆNH VIỆN S${vehicle.homeStationNumber}`;
      this._drawBadgeAt(ctx, 0, overlap % 2 ? 21 : -20, tag, '#1f2937', 'rgba(255,255,255,0.97)', routeColor);
      ctx.restore();
    });
  }

  _drawMarquee(ctx, cam, mq) {
    const inv = 1 / cam.scale;
    const x = Math.min(mq.x1, mq.x2);
    const y = Math.min(mq.y1, mq.y2);
    const w = Math.abs(mq.x2 - mq.x1);
    const h = Math.abs(mq.y2 - mq.y1);

    ctx.save();
    ctx.fillStyle = 'rgba(56, 189, 248, 0.12)';
    ctx.strokeStyle = '#2563eb';
    ctx.lineWidth = 1.4 * inv;
    ctx.setLineDash([5 * inv, 4 * inv]);
    ctx.fillRect(x, y, w, h);
    ctx.strokeRect(x, y, w, h);
    ctx.restore();
  }

  _drawHoveredEdgeTooltip(ctx, cam, state) {
    const e = state.graph.edge(state.hoveredEdgeId);
    if (!e) return;
    const u = state.graph.node(e.u);
    const v = state.graph.node(e.v);
    if (!u || !v) return;

    const spec = getRoadSpec(e.typeName);
    const midScreen = cam.worldToScreen((u.x + v.x) * 0.5, (u.y + v.y) * 0.5);
    const text = `${u.label} – ${v.label} · ${spec.labelVi} (${e.speedKmh} km/h) · ${e.lengthKm.toFixed(2)} km · ${e.timeMin.toFixed(2)} phút`;

    ctx.save();
    ctx.translate(midScreen.x, midScreen.y - 22);
    this._drawTagPill(ctx, text, '#1f2937', 'rgba(255,255,255,0.98)', spec.color);
    ctx.restore();
  }

  _drawTagPill(ctx, text, textColor, bgColor, borderColor = 'rgba(148, 163, 184, 0.4)') {
    const colors = themeAwareLabelColors(textColor, bgColor, borderColor);
    textColor = colors.textColor;
    bgColor = colors.backgroundColor;
    borderColor = colors.borderColor;
    ctx.font = '600 11px "Be Vietnam Pro", Inter, sans-serif';
    const tw = ctx.measureText(text).width;
    const pw = tw + 14;
    const ph = 22;
    ctx.fillStyle = bgColor;
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 1.2;
    this._roundRect(ctx, 0, -ph * 0.5, pw, ph, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = textColor;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 7, 0.5);
  }

  _drawBadgeAt(ctx, cx, cy, text, textColor, bgColor, borderColor) {
    const colors = themeAwareLabelColors(textColor, bgColor, borderColor);
    textColor = colors.textColor;
    bgColor = colors.backgroundColor;
    borderColor = colors.borderColor;
    ctx.font = '600 10.5px "Be Vietnam Pro", Inter, sans-serif';
    const tw = ctx.measureText(text).width;
    const pw = tw + 12;
    const ph = 18;
    ctx.save();
    ctx.shadowColor = 'rgba(15, 23, 42, 0.14)';
    ctx.shadowBlur = 4;
    ctx.shadowOffsetY = 1;
    ctx.fillStyle = bgColor;
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 1.1;
    this._roundRect(ctx, cx - pw * 0.5, cy - ph * 0.5, pw, ph, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = textColor;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, cx, cy + 0.5);
    ctx.restore();
  }

  _roundRect(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }
}
