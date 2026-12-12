// main.js — Điểm khởi chạy ứng dụng AMBULANCE-SIM, vòng lặp requestAnimationFrame & xử lý sự kiện tương tác

import {
  GRID_MINOR,
  MERGE_RADIUS,
  TJUNC_RADIUS,
  closestPointOnSegment,
  snapPointToGrid,
} from './core/geometry.js';
import { initAmbulanceCore } from './adapters/ambulance_wasm.js';
import { tickSingleShotFrame, MAX_ACTIVE_PATIENTS_PER_BATCH } from './core/dispatch.js';
import { AppState, ACCIDENT_EDIT_LOCK_MESSAGE } from './state.js';
import { Camera } from './canvas/camera.js';
import { BackgroundMapManager } from './canvas/bg_image.js';
import { CanvasRenderer } from './canvas/renderer.js?v=20261208sampledark1';
import { ToolbarUI } from './ui/toolbar.js';
import { PanelsUI } from './ui/panels.js?v=20261208startupfix1';

// Hệ số thời gian mô phỏng: 1 giây thực = 0.55 phút mô phỏng ở tốc độ 1x (trực quan, mượt mà)
const SIM_MINUTES_PER_REAL_SEC = 0.55;

class AmbulanceSimApp {
  constructor() {
    this.canvas = document.getElementById('mapCanvas');
    this.viewport = document.getElementById('mapViewport');
    this.state = new AppState();

    this.camera = new Camera(this.canvas, () => this._updateZoomHud());
    this.bgManager = new BackgroundMapManager(() => {});
    this.renderer = new CanvasRenderer(this.canvas, this.camera, this.bgManager);

    const uiCallbacks = {
      onStateChanged: () => this.refreshUI(),
      setTool: (tool) => this.toolbar.setTool(tool),
      showToast: (msg, type = 'info') => this.showToast(msg, type),
      openSamplePicker: () => this.openSamplePicker(),
      fitView: () => {
        this.camera.fitToNodes(this.state.graph.nodeList(), 95);
        this._updateZoomHud();
      },
    };

    this.toolbar = new ToolbarUI(this.state, uiCallbacks);
    this.panels = new PanelsUI(this.state, this.camera, this.bgManager, uiCallbacks);
    this._bindSamplePicker();

    // Trạng thái thao tác chuột
    this.pointer = {
      isDown: false,
      mode: 'none', // pan | drag_nodes | marquee | drag_bg | click_candidate
      startScreen: { x: 0, y: 0 },
      lastScreen: { x: 0, y: 0 },
      startWorld: { x: 0, y: 0 },
      moved: false,
      undoSavedForDrag: false,
      hitNodeId: -1,
      spacePressed: false,
    };

    this._bindCanvasEvents();
    this._bindKeyboardShortcuts();
    this._bindDragDropImage();
    this._bindZoomButtons();

    // Nạp lõi WASM trước, sau đó mới nạp bản đồ và đặt trạm bằng C++.
    this.lastFrameMs = performance.now();
    this._loop = this._loop.bind(this);
    requestAnimationFrame(this._loop);
    this._boot();
  }

  async _boot() {
    this._setCoreStatus('loading', 'Đang nạp lõi WASM (Dijkstra · K-Center Exact · Greedy)…');
    try {
      await initAmbulanceCore();
      this._setCoreStatus('ready', 'Lõi WASM đã sẵn sàng · backend wasm-cpp');
      await this.state.loadDemoScenario(true);
      this.camera.fitToNodes(this.state.graph.nodeList(), 95);
      this._updateZoomHud();
      this.refreshUI();
      await this._loadHCMUESample();
    } catch (error) {
      this._setCoreStatus('error', `Không nạp được WASM: ${error.message}`);
      this.showToast(`❌ Lõi WASM không nạp được: ${error.message}`, 'error');
      this.state.coreError = error.message;
      this.refreshUI();
    }
  }

  _setCoreStatus(status, message) {
    const banner = document.getElementById('coreStatusBanner');
    if (!banner) return;
    banner.classList.remove('hidden', 'is-loading', 'is-error', 'is-ready');
    banner.classList.add(`is-${status}`);
    banner.textContent = message;
    if (status === 'ready') {
      setTimeout(() => banner.classList.add('hidden'), 2400);
    }
  }

  refreshUI() {
    this.toolbar.sync();
    this.panels.syncAll();
    this._updateDatasetBadge();
    this._updateCursorStyle();
  }

  _bindSamplePicker() {
    const dialog = document.getElementById('sampleMapDialog');
    if (!dialog) return;
    dialog.querySelectorAll('[data-sample-map]').forEach((button) => {
      button.addEventListener('click', async () => {
        const sample = button.dataset.sampleMap;
        dialog.close();
        if (sample === 'demo') {
          await this.state.loadDemoScenario(true);
          this.camera.fitToNodes(this.state.graph.nodeList(), 95);
          this.refreshUI();
          this.showToast('Đã nạp lại bản đồ mô phỏng hiện tại.', 'success');
          return;
        }
        if (sample === 'hcmue') {
          await this._loadHCMUESample();
        }
      });
    });
    dialog.querySelector('[data-close-samples]')?.addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) dialog.close();
    });
  }

  openSamplePicker() {
    const dialog = document.getElementById('sampleMapDialog');
    if (dialog?.showModal) dialog.showModal();
    else this.showToast('Trình duyệt chưa hỗ trợ cửa sổ chọn dữ liệu mẫu.', 'warn');
  }

  async _loadHCMUESample() {
    try {
      // Resolve theo vi tri cua module, khong theo URL cua trang.
      // Cach nay van dung khi Vercel deploy web/ lam Root Directory hoac Output Directory.
      const dataUrl = new URL('../data/hcmue_500m_10nodes.json', import.meta.url);
      const response = await fetch(dataUrl.href, { cache: 'no-store' });
      if (!response.ok) {
        throw new Error(
          `Không tải được dữ liệu HCMUE (HTTP ${response.status}) tại ${dataUrl.pathname}. ` +
          'Kiểm tra web/data/hcmue_500m_10nodes.json đã được push lên GitHub và Vercel đang deploy thư mục web.'
        );
      }
      const data = await response.json();
      if (Number(data.schemaVersion || 0) < 4) {
        throw new Error(
          'Dữ liệu HCMUE đang dùng schema cũ. Hãy chạy lại tools/prepare_hcmue_sample.py để tạo tuyến từ các đoạn OSM gốc, không simplification.'
        );
      }
      this.state.loadOSMScenario(data);
      await this.state.runAutoStationPlacement(2, 2);
      const candidates = this.state.graph.nodeList().filter((node) => !this.state.isStation(node.id));
      if (candidates.length > 0) {
        this.state.setAccident(candidates[0].id, 3, false);
      }
      const fullMapBounds = (data.boundary || []).map(([x, y]) => ({ x: Number(x), y: Number(y) }));
      this.camera.fitToNodes(fullMapBounds.length >= 3 ? fullMapBounds : this.state.graph.nodeList(), 70);
      this._updateZoomHud();
      this.refreshUI();
      const meta = data.metadata || {};
      this.showToast(`Đã nạp basemap: ${this.state.mapData.basemapRoads.length} đoạn đường, ${this.state.mapData.buildings.length} công trình; Graph: ${this.state.graph.nodes.size} đỉnh, ${this.state.graph.edges.size} cạnh.`, 'success');
      if (meta.timeModel) this.showToast('Thời gian là ước tính theo vận tốc mặc định của đồ án, không phải traffic trực tiếp.', 'info');
    } catch (error) {
      this.showToast(error.message || 'Không thể nạp dữ liệu quanh HCMUE.', 'error');
    }
  }

  _updateDatasetBadge() {
    const badge = document.getElementById('mapDatasetBadge');
    const attribution = document.getElementById('mapAttribution');
    const isOSM = this.state.mapData?.mapType === 'osm';
    if (badge) {
      badge.classList.toggle('hidden', !isOSM);
      if (isOSM) badge.textContent = 'HCMUE · OPENSTREETMAP · 500 M · 10 NÚT ĐỒ THỊ';
    }
    if (attribution) {
      attribution.classList.toggle('hidden', !isOSM);
      if (isOSM) attribution.textContent = '© OpenStreetMap contributors · ODbL 1.0';
    }
  }

  showToast(message, type = 'info') {
    const container = document.getElementById('toastContainer');
    if (!container) return;
    const item = document.createElement('div');
    item.className = `toast-item toast-${type}`;
    item.textContent = message;
    container.appendChild(item);
    setTimeout(() => {
      item.style.opacity = '0';
      item.style.transition = 'opacity 0.25s ease';
      setTimeout(() => item.remove(), 260);
    }, 2900);
  }

  _updateZoomHud() {
    const el = document.getElementById('lblZoomPct');
    if (el) el.textContent = `${Math.round(this.camera.scale * 100)}%`;
  }

  _updateCursorStyle() {
    if (this.pointer.spacePressed || this.pointer.mode === 'pan') {
      this.canvas.style.cursor = 'grabbing';
      return;
    }
    if (this.bgManager.hasImage && !this.bgManager.locked && this.state.tool === 'select') {
      this.canvas.style.cursor = 'move';
      return;
    }
    switch (this.state.tool) {
      case 'add_node':
      case 'add_road':
        this.canvas.style.cursor = 'crosshair';
        break;
      case 'delete':
        this.canvas.style.cursor = 'pointer';
        break;
      default:
        this.canvas.style.cursor = this.state.hoveredNodeId !== -1 ? 'pointer' : 'default';
    }
  }

  _getScreenCoords(ev) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: ev.clientX - rect.left,
      y: ev.clientY - rect.top,
    };
  }

  _hitTestNode(worldPos) {
    const hitRadius = Math.max(11, 14 / this.camera.scale);
    return this.state.graph.findNodeNear(worldPos, hitRadius);
  }

  _hitTestEdge(worldPos) {
    const maxDist = Math.max(6, 9 / this.camera.scale);
    let bestId = -1;
    let bestD = maxDist;
    for (const e of this.state.graph.edges.values()) {
      const points = Array.isArray(e.geometry) && e.geometry.length >= 2
        ? e.geometry
        : [this.state.graph.node(e.u), this.state.graph.node(e.v)];
      for (let i = 1; i < points.length; i++) {
        const cp = closestPointOnSegment(points[i - 1], points[i], worldPos);
        if (cp.dist <= bestD) {
          bestD = cp.dist;
          bestId = e.id;
        }
      }
    }
    return bestId;
  }

  _bindZoomButtons() {
    document.getElementById('btnZoomIn')?.addEventListener('click', () => {
      this.camera.zoomAt(this.camera.viewportWidth * 0.5, this.camera.viewportHeight * 0.5, 1.22);
      this._updateZoomHud();
    });
    document.getElementById('btnZoomOut')?.addEventListener('click', () => {
      this.camera.zoomAt(this.camera.viewportWidth * 0.5, this.camera.viewportHeight * 0.5, 1 / 1.22);
      this._updateZoomHud();
    });
  }

  _bindCanvasEvents() {
    this.canvas.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      if (this.state.tool === 'add_road' && this.state.roadStartNodeId !== -1) {
        this.state.roadStartNodeId = -1;
        this.refreshUI();
      }
    });

    this.canvas.addEventListener(
      'wheel',
      (ev) => {
        ev.preventDefault();
        const scr = this._getScreenCoords(ev);
        const factor = ev.deltaY < 0 ? 1.12 : 1 / 1.12;
        this.camera.zoomAt(scr.x, scr.y, factor);
        this._updateZoomHud();
      },
      { passive: false }
    );

    this.canvas.addEventListener('pointerenter', () => {
      this.state.cursorInside = true;
    });

    this.canvas.addEventListener('pointerleave', () => {
      this.state.cursorInside = false;
      this.state.hoveredNodeId = -1;
      this.state.hoveredEdgeId = -1;
    });

    this.canvas.addEventListener('pointerdown', (ev) => {
      const scr = this._getScreenCoords(ev);
      const wrld = this.camera.screenToWorld(scr.x, scr.y);

      this.pointer.isDown = true;
      this.pointer.startScreen = { ...scr };
      this.pointer.lastScreen = { ...scr };
      this.pointer.startWorld = { ...wrld };
      this.pointer.moved = false;
      this.pointer.undoSavedForDrag = false;
      this.canvas.setPointerCapture?.(ev.pointerId);

      // Chuột phải, chuột giữa, hoặc Space + Chuột trái => Pan camera
      if (ev.button === 2 || ev.button === 1 || this.pointer.spacePressed) {
        this.pointer.mode = 'pan';
        this._updateCursorStyle();
        return;
      }

      if (ev.button !== 0) return;

      const hitNode = this._hitTestNode(wrld);
      this.pointer.hitNodeId = hitNode;

      if (this.state.tool === 'select') {
        if (ev.shiftKey && hitNode === -1) {
          // Shift + Kéo chuột trên vùng trống -> Khung quét chọn nhiều điểm
          this.pointer.mode = 'marquee';
          this.state.marquee = { x1: wrld.x, y1: wrld.y, x2: wrld.x, y2: wrld.y };
          return;
        }

        if (hitNode !== -1) {
          this.state.selectedEdgeId = -1;
          if (ev.shiftKey) {
            if (this.state.selectedNodeIds.has(hitNode)) {
              this.state.selectedNodeIds.delete(hitNode);
            } else {
              this.state.selectedNodeIds.add(hitNode);
            }
          } else if (!this.state.selectedNodeIds.has(hitNode)) {
            this.state.selectedNodeIds.clear();
            this.state.selectedNodeIds.add(hitNode);
          }
          this.pointer.mode = this.state.readOnlyGraph ? 'none' : 'drag_nodes';
          this.refreshUI();
          return;
        }

        // Bấm trực tiếp lên đoạn đường ở chế độ Chọn -> Mở thẻ đặt tên đường / đổi cấp đường
        const hitEdge = this._hitTestEdge(wrld);
        if (hitEdge !== -1) {
          this.state.selectedNodeIds.clear();
          this.state.selectedEdgeId = hitEdge;
          this.pointer.mode = 'edge_select';
          this.refreshUI();
          return;
        }

        if (this.state.selectedEdgeId !== -1) {
          this.state.selectedEdgeId = -1;
          this.refreshUI();
        }

        // Bấm vùng trống ở chế độ Chọn: nếu ảnh nền đang mở khóa thì kéo ảnh nền, ngược lại kéo Pan mượt
        if (this.bgManager.hasImage && !this.bgManager.locked) {
          this.pointer.mode = 'drag_bg';
        } else {
          this.pointer.mode = 'pan';
        }
        return;
      }

      this.pointer.mode = 'click_candidate';
    });

    this.canvas.addEventListener('pointermove', (ev) => {
      const scr = this._getScreenCoords(ev);
      const wrld = this.camera.screenToWorld(scr.x, scr.y);

      this.state.cursorWorld = wrld;
      this.state.cursorInside = true;

      const coordEl = document.getElementById('lblCursorXY');
      if (coordEl) {
        coordEl.textContent = `X: ${Math.round(wrld.x)} · Y: ${Math.round(wrld.y)}`;
      }

      if (!this.pointer.isDown) {
        this.state.hoveredNodeId = this._hitTestNode(wrld);
        this.state.hoveredEdgeId = this.state.hoveredNodeId === -1 ? this._hitTestEdge(wrld) : -1;
        this._updateCursorStyle();
        return;
      }

      const dxScr = scr.x - this.pointer.lastScreen.x;
      const dyScr = scr.y - this.pointer.lastScreen.y;
      if (Math.hypot(scr.x - this.pointer.startScreen.x, scr.y - this.pointer.startScreen.y) > 4) {
        this.pointer.moved = true;
      }

      if (this.pointer.mode === 'pan') {
        this.camera.panBy(dxScr, dyScr);
      } else if (this.pointer.mode === 'drag_bg') {
        this.bgManager.moveByWorld(dxScr / this.camera.scale, dyScr / this.camera.scale);
      } else if (this.pointer.mode === 'drag_nodes' && this.pointer.moved) {
        if (!this.pointer.undoSavedForDrag) {
          this.state.pushUndo();
          this.pointer.undoSavedForDrag = true;
        }
        const dwx = dxScr / this.camera.scale;
        const dwy = dyScr / this.camera.scale;
        for (const nid of this.state.selectedNodeIds) {
          const n = this.state.graph.node(nid);
          if (!n) continue;
          let nx = n.x + dwx;
          let ny = n.y + dwy;
          if (this.state.snapGrid && this.state.selectedNodeIds.size === 1) {
            const snapped = snapPointToGrid(nx, ny, GRID_MINOR);
            nx = snapped.x;
            ny = snapped.y;
          }
          this.state.graph.moveNode(nid, nx, ny, true);
        }
        this.state.rebuildFleet();
        this.state.invalidateAnalysis();
        this.toolbar.sync();
      } else if (this.pointer.mode === 'marquee' && this.state.marquee) {
        this.state.marquee.x2 = wrld.x;
        this.state.marquee.y2 = wrld.y;
      }

      this.pointer.lastScreen = { ...scr };
    });

    this.canvas.addEventListener('pointerup', (ev) => {
      if (!this.pointer.isDown) return;
      const scr = this._getScreenCoords(ev);
      const wrld = this.camera.screenToWorld(scr.x, scr.y);

      if (this.pointer.mode === 'marquee' && this.state.marquee) {
        const mq = this.state.marquee;
        const minX = Math.min(mq.x1, mq.x2);
        const maxX = Math.max(mq.x1, mq.x2);
        const minY = Math.min(mq.y1, mq.y2);
        const maxY = Math.max(mq.y1, mq.y2);
        for (const n of this.state.graph.nodes.values()) {
          if (n.x >= minX && n.x <= maxX && n.y >= minY && n.y <= maxY) {
            this.state.selectedNodeIds.add(n.id);
          }
        }
        this.state.marquee = null;
        this.refreshUI();
      } else if (!this.pointer.moved && ev.button === 0) {
        this._handleCanvasClick(wrld, ev);
      } else if (this.pointer.mode === 'drag_nodes' && this.pointer.moved) {
        this.refreshUI();
      }

      this.pointer.isDown = false;
      this.pointer.mode = 'none';
      this._updateCursorStyle();
    });
  }

  _handleCanvasClick(worldPos, ev) {
    const st = this.state;
    const hitNode = this._hitTestNode(worldPos);
    const hitEdge = hitNode === -1 ? this._hitTestEdge(worldPos) : -1;

    // 1) Chọn / Di chuyển (V)
    if (st.tool === 'select') {
      if (hitNode === -1 && !ev.shiftKey) {
        st.selectedNodeIds.clear();
        this.refreshUI();
      }
      return;
    }

    // 2) Thêm điểm (N)
    if (st.tool === 'add_node') {
      let pos = { ...worldPos };
      if (st.snapGrid) pos = snapPointToGrid(pos.x, pos.y, GRID_MINOR);
      const res = st.createNodeInteractive(pos.x, pos.y);
      st.selectedNodeIds.clear();
      st.selectedNodeIds.add(res.nodeId);
      const node = st.graph.node(res.nodeId);
      if (res.snappedToEdge) {
        this.showToast(`✂️ Đã tự động tách cạnh tạo ngã ba ${node.label}`, 'success');
      } else if (!res.created) {
        this.showToast(`Đã chọn đỉnh ${node.label} gần vị trí bấm (≤${MERGE_RADIUS}px)`, 'info');
      }
      this.refreshUI();
      return;
    }

    // 3) Đặt / Gỡ Trạm cứu thương (S)
    if (st.tool === 'station') {
      if (hitNode === -1) {
        this.showToast('Hãy bấm trực tiếp lên một đỉnh giao lộ để đặt hoặc gỡ Trạm', 'warn');
        return;
      }
      const res = st.toggleStation(hitNode, 2);
      const lbl = st.graph.node(hitNode)?.label;
      if (res?.added) {
        this.showToast(`🏥 Đã đặt Trạm S${res.station.number} tại đỉnh ${lbl}`, 'success');
      } else {
        this.showToast(`Đã gỡ Trạm cứu thương khỏi đỉnh ${lbl}`, 'info');
      }
      this.refreshUI();
      return;
    }

    // 4) Tai nan co the dat tai dinh giao lo hoac bat ky vi tri nao tren than duong.
    if (st.tool === 'accident') {
      // Danh sách tai nạn là dữ liệu vào cố định của phiên Demo đang chạy.
      if (st.isAccidentEditingLocked()) {
        this.showToast(ACCIDENT_EDIT_LOCK_MESSAGE, 'warn');
        return;
      }
      if (st.getRemainingSelectionQuota() <= 0) {
        this.showToast(
          `Giới hạn tối đa ${MAX_ACTIVE_PATIENTS_PER_BATCH} người bị nạn cho mỗi lượt.`,
          'warn'
        );
        return;
      }

      try {
        if (hitNode !== -1) {
          if (!st.sim.running) st.archiveAndClearResolvedAccidents();
          const existing = st.getAccident(hitNode);
          const nextCount = existing ? existing.totalPatients + 1 : 1;
          const updated = st.setAccident(hitNode, nextCount, true);
          const label = st.graph.node(hitNode)?.label || `Đỉnh ${hitNode}`;
          if (updated) this.showToast(`Đã ghi nhận tai nạn tại giao lộ ${label}: ${updated.totalPatients} người.`, 'warn');
        } else if (hitEdge !== -1) {
          const incident = st.addAccidentOnEdge(hitEdge, worldPos, 1, true);
          this.showToast(`Đã ghi nhận tai nạn ${incident.label}: ${incident.totalPatients} người.`, 'warn');
        } else {
          this.showToast('Hãy bấm vào một giao lộ hoặc trực tiếp lên đoạn đường để đặt tai nạn.', 'info');
          return;
        }
      } catch (err) {
        this.showToast(err.message || 'Không thể đặt vị trí tai nạn.', 'error');
      }
      this.refreshUI();
      return;
    }

    // 5) Chọn 2 điểm A -> B tìm đường ngắn nhất Dijkstra (P)
    if (st.tool === 'shortest_path') {
      if (hitNode === -1) {
        this.showToast('Hãy bấm chọn một đỉnh trên đồ thị', 'warn');
        return;
      }
      if (st.pathQuery.sourceId === -1 || (st.pathQuery.sourceId !== -1 && st.pathQuery.targetId !== -1)) {
        st.pathQuery.sourceId = hitNode;
        st.pathQuery.targetId = -1;
        st.pathQuery.result = null;
      } else if (hitNode !== st.pathQuery.sourceId) {
        st.pathQuery.targetId = hitNode;
        st.pathQuery.result = null;
        st.queryShortestPath(st.pathQuery.sourceId, hitNode)
          .then((result) => {
            if (result.reachable) {
              this.showToast(
                `🧭 Đường nhanh nhất (WASM): ${result.lengthKm.toFixed(2)} km · ${result.timeMin.toFixed(2)} phút`,
                'success'
              );
            } else {
              this.showToast('Hai đỉnh không liên thông!', 'error');
            }
            this.refreshUI();
          })
          .catch((error) => {
            this.showToast(error.message, 'error');
            this.refreshUI();
          });
      }
      this.refreshUI();
      return;
    }

    // 6) Nối đường phẳng (E) — hỗ trợ bấm đỉnh có sẵn, tách ngã ba <= 10px hoặc tạo đỉnh mới
    if (st.tool === 'add_road') {
      let resolvedNodeId = hitNode;
      if (resolvedNodeId === -1) {
        let pos = { ...worldPos };
        if (st.snapGrid) pos = snapPointToGrid(pos.x, pos.y, GRID_MINOR);
        const snapNode = st.createNodeInteractive(pos.x, pos.y);
        resolvedNodeId = snapNode.nodeId;
      }

      if (st.roadStartNodeId === -1 || !st.graph.hasNode(st.roadStartNodeId)) {
        st.roadStartNodeId = resolvedNodeId;
        this.refreshUI();
        return;
      }

      if (resolvedNodeId === st.roadStartNodeId) return;

      const conn = st.connectNodesInteractive(st.roadStartNodeId, resolvedNodeId);
      if (!conn.ok) {
        this.showToast(conn.error, 'error');
      } else {
        const createdCnt = conn.result.createdNodes.length;
        const mergedCnt = conn.result.mergedNodes.length;
        if (createdCnt > 0 || mergedCnt > 0) {
          this.showToast(
            `✂️ Đã tự tách/gộp phẳng (${createdCnt} giao lộ mới, ${mergedCnt} điểm gộp ≤12px)`,
            'success'
          );
        }
        st.roadStartNodeId = st.chainMode ? resolvedNodeId : -1;
      }
      this.refreshUI();
      return;
    }

    // 7) Xóa (X)
    if (st.tool === 'delete') {
      if (hitNode !== -1) {
        const lbl = st.graph.node(hitNode)?.label;
        st.deleteNodeById(hitNode, true);
        this.showToast(`🗑️ Đã xóa đỉnh ${lbl}`, 'info');
        this.refreshUI();
      } else if (hitEdge !== -1) {
        st.deleteEdgeById(hitEdge);
        this.showToast('🗑️ Đã xóa đoạn đường', 'info');
        this.refreshUI();
      }
    }
  }

  _bindKeyboardShortcuts() {
    window.addEventListener('keydown', (ev) => {
      if (ev.code === 'Space' && !this._isTypingTarget(ev.target)) {
        this.pointer.spacePressed = true;
        this._updateCursorStyle();
      }

      // Hủy thao tác đang thực hiện khi nhấn Escape.
      if (ev.key === 'Escape') {
        if (this.state.roadStartNodeId !== -1) {
          this.state.roadStartNodeId = -1;
          this.refreshUI();
          return;
        }
        if (this.state.selectedNodeIds.size > 0 || this.state.selectedEdgeId !== -1) {
          this.state.selectedNodeIds.clear();
          this.state.selectedEdgeId = -1;
          this.refreshUI();
        }
        return;
      }

      if (this._isTypingTarget(ev.target)) return;

      // Hoàn tác Ctrl+Z / Cmd+Z (khóa khi xe đang chạy)
      if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'z') {
        ev.preventDefault();
        if (this.state.isGraphLocked()) {
          this.showToast('🔒 Đang chạy cứu hộ — không thể hoàn tác chỉnh sửa bản đồ', 'warn');
          return;
        }
        if (this.state.undo()) {
          this.showToast('↩ Đã hoàn tác (Ctrl+Z)', 'info');
          this.refreshUI();
        }
        return;
      }

      if (ev.ctrlKey || ev.metaKey || ev.altKey) return;

      const k = ev.key.toLowerCase();
      if (k === 'v') this.toolbar.setTool('select');
      else if (k === 'n') this.toolbar.setTool('add_node');
      else if (k === 's') this.toolbar.setTool('station');
      else if (k === 'a') this.toolbar.setTool('accident');
      else if (k === 'e') this.toolbar.setTool('add_road');
      else if (k === 'x') this.toolbar.setTool('delete');
      else if (k === 'f') {
        this.camera.fitToNodes(this.state.graph.nodeList(), 95);
        this._updateZoomHud();
      } else if (ev.key === 'Delete' || ev.key === 'Backspace') {
        if (this.state.isGraphLocked()) return;
        if (this.state.selectedNodeIds.size > 0) {
          const n = this.state.deleteSelectedNodes();
          this.showToast(`🗑️ Đã xóa ${n} đỉnh đã chọn`, 'info');
          this.refreshUI();
        }
      }
    });

    window.addEventListener('keyup', (ev) => {
      if (ev.code === 'Space') {
        this.pointer.spacePressed = false;
        this._updateCursorStyle();
      }
    });
  }

  _isTypingTarget(el) {
    if (!el) return false;
    const tag = el.tagName?.toLowerCase();
    return tag === 'input' || tag === 'textarea' || tag === 'select' || el.isContentEditable;
  }

  _bindDragDropImage() {
    const dropOverlay = document.getElementById('dropOverlay');
    let dragDepth = 0;

    this.viewport.addEventListener('dragenter', (ev) => {
      ev.preventDefault();
      dragDepth += 1;
      dropOverlay?.classList.remove('hidden');
    });

    this.viewport.addEventListener('dragover', (ev) => {
      ev.preventDefault();
    });

    this.viewport.addEventListener('dragleave', (ev) => {
      ev.preventDefault();
      dragDepth = Math.max(0, dragDepth - 1);
      if (dragDepth === 0) dropOverlay?.classList.add('hidden');
    });

    this.viewport.addEventListener('drop', async (ev) => {
      ev.preventDefault();
      dragDepth = 0;
      dropOverlay?.classList.add('hidden');

      const file = ev.dataTransfer?.files?.[0];
      if (!file) return;
      try {
        await this.bgManager.loadFromFile(file, this.camera);
        this.panels.syncBgBar();
        this.showToast(`🖼️ Đã thả ảnh bản đồ: ${file.name}`, 'success');
        this.refreshUI();
      } catch (err) {
        this.showToast(err.message, 'error');
      }
    });
  }

  _loop(nowMs) {
    const dtSec = Math.min(0.08, Math.max(0, (nowMs - this.lastFrameMs) / 1000));
    this.lastFrameMs = nowMs;

    if (this.state.sim.running && !this.state.sim.paused) {
      const dtSimMin = dtSec * SIM_MINUTES_PER_REAL_SEC * this.state.speedMultiplier;
      const events = tickSingleShotFrame(dtSimMin, this.state);

      if (events.length > 0) {
        for (const ev of events) {
          let cat = 'info';
          if (ev.type === 'vehicle_arrived' || ev.type === 'patient_loaded') {
            cat = 'dispatch';
          } else if (ev.type === 'rescue_complete') {
            cat = 'success';
            this.showToast(ev.message, 'success');
          } else if (ev.type === 'mission_complete') {
            cat = 'success';
            this.showToast(ev.message, 'success');
          }
          this.state.addLog(ev.message, cat);
        }
        this.refreshUI();
      } else {
        // Cập nhật đồng hồ giải cứu: dừng ngay khi nạn nhân cuối cùng được đưa tới bệnh viện
        this.panels._syncKPIs();
      }
    }

    this.renderer.render(this.state, nowMs);
    requestAnimationFrame(this._loop);
  }
}

window.addEventListener('DOMContentLoaded', () => {
  window.ambulanceApp = new AmbulanceSimApp();
});
