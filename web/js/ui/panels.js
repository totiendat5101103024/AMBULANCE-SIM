// panels.js — Quản lý KPI, bảng điều khiển 3 bước và công cụ ảnh nền

import {
  MAX_VEHICLES_PER_STATION,
  INCIDENT_STATUS,
} from '../core/dispatch.js';
import { ACCIDENT_EDIT_LOCK_MESSAGE } from '../state.js';

export class PanelsUI {
  constructor(state, camera, bgManager, callbacks) {
    this.state = state;
    this.camera = camera;
    this.bgManager = bgManager;
    this.cb = callbacks; // { onStateChanged, showToast, fitView }

    this._lastStationsSig = '';
    this._lastAccidentsSig = '';

    this._bindTopbar();
    this._bindThemeToggle();
    this._bindLeftPanel();
    this._bindBgControls();
  }

  _bindTopbar() {
    const leftSidebar = document.getElementById('leftSidebar');

    document.getElementById('btnToggleLeft')?.addEventListener('click', () => {
      this.state.leftPanelCollapsed = !this.state.leftPanelCollapsed;
      leftSidebar?.classList.toggle('collapsed', this.state.leftPanelCollapsed);
      setTimeout(() => {
        this.camera.syncCanvasSize();
        this.cb.onStateChanged();
      }, 220);
    });

    document.getElementById('btnFullscreen')?.addEventListener('click', () => {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen?.().catch(() => {});
      } else {
        document.exitFullscreen?.().catch(() => {});
      }
    });
  }

  _bindThemeToggle() {
    const button = document.getElementById('btnThemeToggle');
    const glyph = document.getElementById('themeToggleGlyph');
    if (!button || !glyph) return;

    let savedTheme = 'light';
    try {
      savedTheme = localStorage.getItem('ambulance-sim-theme') === 'dark' ? 'dark' : 'light';
    } catch (_) {
      savedTheme = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
    }

    const applyTheme = (theme, options = {}) => {
      const persist = options.persist !== false;
      const notify = options.notify !== false;
      const nextTheme = theme === 'dark' ? 'dark' : 'light';

      this.state.theme = nextTheme;
      document.documentElement.dataset.theme = nextTheme;
      glyph.textContent = nextTheme === 'dark' ? '☀' : '☾';
      const label = nextTheme === 'dark' ? 'Chuyển sang giao diện sáng' : 'Bật giao diện tối';
      button.title = label;
      button.setAttribute('aria-label', label);
      button.setAttribute('aria-pressed', String(nextTheme === 'dark'));

      if (persist) {
        try {
          localStorage.setItem('ambulance-sim-theme', nextTheme);
        } catch (_) {
          // Giao dien van hoat dong neu trinh duyet chan localStorage.
        }
      }

      // Khi PanelsUI dang duoc khoi tao, AmbulanceSimApp chua gan xong
      // this.panels. Khong goi callback refreshUI trong giai doan nay.
      if (notify) {
        this.camera.syncCanvasSize();
        this.cb.onStateChanged();
      }
    };

    // Chi ap dung mau ban dau; chua refreshUI cho den khi constructor ket thuc.
    applyTheme(savedTheme, { persist: false, notify: false });
    button.addEventListener('click', () => {
      applyTheme(this.state.theme === 'dark' ? 'light' : 'dark');
    });
  }

  _bindLeftPanel() {
    const st = this.state;

    // Bước 1: Ảnh nền & Cấp đường
    const fileInput = document.getElementById('fileInputMap');
    document.getElementById('btnUploadMap')?.addEventListener('click', () => {
      fileInput?.click();
    });
    fileInput?.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        await this.bgManager.loadFromFile(file, this.camera);
        this.syncBgBar();
        this.cb.showToast(`🖼️ Đã tải ảnh nền: ${file.name}`, 'success');
        this.cb.onStateChanged();
      } catch (err) {
        this.cb.showToast(err.message, 'error');
      }
      fileInput.value = '';
    });

    document.querySelectorAll('.road-pill[data-road]').forEach((pill) => {
      pill.addEventListener('click', () => {
        st.roadType = pill.dataset.road;
        this.cb.onStateChanged();
      });
    });

    // Bước 2: Đặt trạm tự động K-Center Exact (C++/WASM)
    document.getElementById('btnAutoPlaceStations')?.addEventListener('click', async () => {
      const k = parseInt(document.getElementById('inputStationK').value, 10) || 2;
      const vehPerSt = parseInt(document.getElementById('inputVehiclesPerStation').value, 10) || 2;
      try {
        const res = await st.runAutoStationPlacement(k, vehPerSt);
        this.cb.showToast(`🏥 K-Center Exact: ${res.k} trạm · xa nhất ${res.maxTimeMin.toFixed(2)} phút (WASM)`, 'success');
        this.cb.onStateChanged();
      } catch (err) {
        this.cb.showToast(err.message, 'error');
      }
    });

    document.getElementById('btnClearAllAccidents')?.addEventListener('click', () => {
      if (st.isAccidentEditingLocked()) {
        this.cb.showToast(ACCIDENT_EDIT_LOCK_MESSAGE, 'warn');
        this.cb.onStateChanged();
        return;
      }
      if (st.clearAllAccidents()) {
        this.cb.showToast('🧹 Đã dọn sạch toàn bộ điểm bị thương trên bản đồ', 'info');
        this.cb.onStateChanged();
      } else {
        this.cb.showToast('Hiện không có điểm bị thương nào trên bản đồ', 'info');
      }
    });

    // Random tai nạn chỉ được phép sau khi đã đặt đúng K trạm.
    // Một lần bấm sẽ tạo nhiều hiện trường khác nhau rồi dùng Dispatch hiện có để xuất kích.
    ['inputStationK', 'inputRandomAccidentCount', 'inputRandomVictims'].forEach((id) => {
      document.getElementById(id)?.addEventListener('input', () => this._syncRandomAccidentControls());
    });

    document.getElementById('btnRandomAccidents')?.addEventListener('click', async () => {
      const requiredStations = parseInt(document.getElementById('inputStationK')?.value, 10);
      const incidentCount = parseInt(document.getElementById('inputRandomAccidentCount')?.value, 10);
      const totalVictims = parseInt(document.getElementById('inputRandomVictims')?.value, 10);
      try {
        const scenario = await st.randomizeAccidents(incidentCount, totalVictims, requiredStations);
        const dispatch = await st.startDispatchSimulation();
        if (dispatch.blocked || dispatch.alreadyAssigned) {
          throw new Error(dispatch.message || 'Không thể xuất kích với kịch bản vừa tạo.');
        }

        this.cb.setTool?.('select');
        const locationText = scenario.incidents.map((incident) => `${incident.label} (${incident.victims} người)`).join(', ');
        const dispatchText = dispatch.waitingCount > 0
          ? `Đã xuất ${dispatch.dispatchedCount} xe; còn ${dispatch.waitingCount} người chưa có xe trong lượt này.`
          : `Đã xuất kích ${dispatch.dispatchedCount} xe cứu thương.`;
        st.addLog(`🚑 Random Dispatch: ${locationText}. ${dispatchText}`, 'dispatch');
        this.cb.showToast(
          `🎲 ${scenario.incidentCount} vị trí tai nạn / ${scenario.totalVictims} người. ${dispatchText}`,
          dispatch.waitingCount > 0 ? 'warn' : 'success'
        );
        this.cb.onStateChanged();
      } catch (err) {
        this.cb.showToast(err.message || 'Không thể tạo kịch bản tai nạn ngẫu nhiên.', 'error');
        this._syncRandomAccidentControls();
      }
    });

    document.getElementById('btnRunDispatch')?.addEventListener('click', async () => {
      try {
        const res = await st.startDispatchSimulation();
        if (res.blocked) {
          this.cb.showToast(res.message, 'warn');
          st.addLog(res.message, 'warn');
          // Tự động kích hoạt công cụ Chọn điểm bị thương (A) để người dùng chọn điểm mới ngay
          if (!st.isAccidentEditingLocked()) this.cb.setTool?.('accident');
          this.cb.onStateChanged();
          return;
        }
        if (res.alreadyAssigned) {
          this.cb.showToast(res.message, 'info');
          return;
        }
        if (res.waitingCount > 0) {
          this.cb.showToast(
            `🚑 Đã xuất kích ${res.dispatchedCount} xe · còn ${res.waitingCount} người chưa có xe trong lượt này.`,
            'warn'
          );
        } else if (res.dispatchedCount > 0) {
          this.cb.showToast(`🚑 Đã xuất kích ${res.dispatchedCount} xe cứu thương`, 'success');
        } else {
          this.cb.showToast('Đội xe đang làm nhiệm vụ trên đường', 'info');
        }
        this.cb.onStateChanged();
      } catch (err) {
        this.cb.showToast(err.message, 'error');
      }
    });

    document.getElementById('btnPauseSim')?.addEventListener('click', () => {
      if (!st.sim.running) return;
      st.sim.paused = !st.sim.paused;
      this.cb.onStateChanged();
    });

    document.getElementById('btnResetSim')?.addEventListener('click', () => {
      st.resetSimulation(false);
      this.cb.showToast('↺ Đã đưa toàn bộ xe về trạm sẵn sàng', 'info');
      this.cb.onStateChanged();
    });

    document.querySelectorAll('.speed-pill[data-speed]').forEach((btn) => {
      btn.addEventListener('click', () => {
        st.speedMultiplier = parseFloat(btn.dataset.speed) || 1;
        document.querySelectorAll('.speed-pill').forEach((b) => {
          b.classList.toggle('active', b === btn);
        });
      });
    });
  }

  _bindBgControls() {
    document.getElementById('sliderBgOpacity')?.addEventListener('input', (e) => {
      const val = parseInt(e.target.value, 10) || 55;
      document.getElementById('lblBgOpacity').textContent = `${val}%`;
      this.bgManager.setOpacityPercent(val);
    });

    document.getElementById('sliderBgScale')?.addEventListener('input', (e) => {
      const val = parseInt(e.target.value, 10) || 100;
      document.getElementById('lblBgScale').textContent = `${val}%`;
      this.bgManager.setScalePercent(val, this.camera);
    });

    document.getElementById('btnToggleBgLock')?.addEventListener('click', () => {
      const locked = this.bgManager.toggleLock();
      this.syncBgBar();
      this.cb.showToast(
        locked ? '🔒 Đã khóa cố định ảnh bản đồ' : '🔓 Đã mở khóa: kéo chuột trên nền trống để căn khớp ảnh với lưới',
        'info'
      );
    });

    document.getElementById('btnCenterBg')?.addEventListener('click', () => {
      this.bgManager.centerInCamera(this.camera);
    });

    document.getElementById('btnClearRoadsKeepBg')?.addEventListener('click', () => {
      this.state.clearAllGraph(true);
      this.state.tool = 'add_node';
      this.state.addLog('🧹 Đã xóa đường mẫu và giữ nguyên ảnh nền bản đồ để chấm điểm mới.', 'info');
      this.cb.showToast('🧹 Đã xóa đường mẫu (giữ lại ảnh nền) — sẵn sàng chấm điểm!', 'success');
      this.cb.onStateChanged();
    });

    document.getElementById('btnRemoveBg')?.addEventListener('click', () => {
      this.bgManager.clear();
      this.syncBgBar();
      this.cb.showToast('✕ Đã xóa ảnh nền bản đồ', 'info');
    });
  }

  syncBgBar() {
    const bar = document.getElementById('bgControlBar');
    if (!bar) return;
    if (!this.bgManager.hasImage) {
      bar.classList.add('hidden');
      return;
    }
    bar.classList.remove('hidden');
    document.getElementById('bgFileName').textContent = `🖼️ ${this.bgManager.fileName || 'Ảnh bản đồ'}`;
    const opPct = Math.round(this.bgManager.opacity * 100);
    const scPct = Math.round(this.bgManager.scale * 100);
    document.getElementById('sliderBgOpacity').value = String(opPct);
    document.getElementById('lblBgOpacity').textContent = `${opPct}%`;
    document.getElementById('sliderBgScale').value = String(scPct);
    document.getElementById('lblBgScale').textContent = `${scPct}%`;

    const lockBtn = document.getElementById('btnToggleBgLock');
    lockBtn.textContent = this.bgManager.locked ? '🔒 Khóa ảnh' : '🔓 Đang di chuyển ảnh';
    lockBtn.classList.toggle('unlocked', !this.bgManager.locked);
  }

  syncAll() {
    this._syncKPIs();
    this._syncRoadPills();
    this._syncStationListMini();
    this._syncAccidentListMini();
    this._syncSimButtons();
    this._syncRandomAccidentControls();
  }

  _syncKPIs() {
    const kpi = this.state.getKPIs();
    document.getElementById('kpiV').textContent = String(kpi.V);
    document.getElementById('kpiE').textContent = String(kpi.E);
    document.getElementById('kpiStations').textContent = String(kpi.stationCount);
    document.getElementById('kpiIdle').textContent = String(kpi.idleCount);
    document.getElementById('kpiRescuing').textContent = String(kpi.rescuingCount);
    const rtbEl = document.getElementById('kpiCompleted');
    if (rtbEl) rtbEl.textContent = String(kpi.completedCount);

    const backendEl = document.getElementById('coreBackendBadge');
    if (backendEl) {
      if (kpi.coreError) {
        backendEl.textContent = 'WASM · lỗi nạp';
        backendEl.classList.remove('ready');
      } else {
        backendEl.textContent = kpi.coreReady ? 'WASM · wasm-cpp' : 'WASM · đang nạp';
        backendEl.classList.toggle('ready', kpi.coreReady);
      }
    }

    const waitWrap = document.getElementById('kpiWaitingWrap');
    if (kpi.waitingVictims > 0 && (this.state.sim.running || kpi.rescuingCount + kpi.completedCount > 0)) {
      waitWrap.classList.remove('hidden');
      document.getElementById('kpiWaiting').textContent = String(kpi.waitingVictims);
    } else {
      waitWrap.classList.add('hidden');
    }

  }

  _syncRoadPills() {
    document.querySelectorAll('.road-pill[data-road]').forEach((pill) => {
      pill.classList.toggle('active', pill.dataset.road === this.state.roadType);
    });
  }

  _syncSimButtons() {
    const pauseBtn = document.getElementById('btnPauseSim');
    if (pauseBtn) {
      pauseBtn.disabled = !this.state.sim.running;
      pauseBtn.textContent = this.state.sim.paused ? '▶ Tiếp' : '⏸ Dừng';
    }

    const runBtn = document.getElementById('btnRunDispatch');
    if (runBtn) {
      const activePatients = this.state.getActivePatientsCount();
      if (activePatients === 0) {
        runBtn.classList.remove('action-primary');
        runBtn.classList.add('action-waiting');
        runBtn.textContent = '⚠️ Chọn điểm bị thương';
      } else {
        runBtn.classList.remove('action-waiting');
        runBtn.classList.add('action-primary');
        runBtn.textContent = `▶ Xuất kích (${activePatients}/${this.state.getPatientLimit()} xe)`;
      }
    }

    // Khóa các khu vực chỉnh sửa đồ thị & trạm khi xe cứu thương đang chạy
    const locked = this.state.isGraphLocked();
    const accidentLocked = this.state.isAccidentEditingLocked();
    const stepBlocks = document.querySelectorAll('#leftSidebar .step-block');
    if (stepBlocks[0]) stepBlocks[0].classList.toggle('locked-during-sim', locked);
    if (stepBlocks[1]) stepBlocks[1].classList.toggle('locked-during-sim', locked);

    const lockIds = [
      'btnUploadMap',
      'inputStationK',
      'inputVehiclesPerStation',
      'btnAutoPlaceStations',
      'selectPlacementObj',
      'btnClearRoadsKeepBg',
    ];
    for (const id of lockIds) {
      const el = document.getElementById(id);
      if (el) el.disabled = locked || (this.state.readOnlyGraph && ['btnUploadMap', 'btnClearRoadsKeepBg'].includes(id));
    }

    // Dữ liệu tai nạn của phiên Demo là bất biến khi RUNNING: khóa riêng các
    // điều khiển thiết lập/xóa tai nạn theo sim.running (không theo isGraphLocked),
    // nhờ vậy sau khi Demo hoàn tất người dùng vẫn thiết lập được lượt mới.
    for (const id of ['inputRandomAccidentCount', 'inputRandomVictims', 'btnClearAllAccidents']) {
      const el = document.getElementById(id);
      if (el) el.disabled = accidentLocked;
    }
    document.querySelectorAll('.road-pill[data-road]').forEach((el) => {
      el.disabled = locked || this.state.readOnlyGraph;
    });
    document.querySelectorAll('#stationListMini button').forEach((el) => {
      if (locked) el.disabled = true;
    });
  }

  _syncStationListMini() {
    const container = document.getElementById('stationListMini');
    if (!container) return;
    const locked = this.state.isGraphLocked();
    const sig =
      `${locked ? 1 : 0}|` +
      this.state.stations.map((s) => `${s.nodeId}:${s.number}:${s.capacity}:${s.available}`).join('|');
    if (sig === this._lastStationsSig) return;
    this._lastStationsSig = sig;

    if (this.state.stations.length === 0) {
      container.innerHTML = `<div style="font-size:11px;color:var(--text-muted)">Chưa có trạm nào — chạy K-Center hoặc dùng công cụ Trạm trên một giao lộ.</div>`;
      return;
    }

    container.innerHTML = this.state.stations
      .map((s) => {
        const lbl = this.state.graph.node(s.nodeId)?.label || s.nodeId;
        return `
        <div class="entity-item station-entity-item">
          <span class="station-entity-label"><strong>S${s.number}</strong> · ${lbl} <small style="color:var(--emerald)">(${s.available}/${s.capacity})</small></span>
          <div class="stepper-group station-stepper">
            <button class="step-mini-btn" data-st-dec="${s.nodeId}" ${locked || s.capacity <= 1 ? 'disabled' : ''}>−</button>
            <span class="step-val">${s.capacity} xe</span>
            <button class="step-mini-btn" data-st-inc="${s.nodeId}" ${locked || s.capacity >= MAX_VEHICLES_PER_STATION ? 'disabled title="Tối đa 2 xe/trạm"' : ''}>+</button>
            <button class="step-mini-btn" data-st-del="${s.nodeId}" ${locked ? 'disabled' : ''} title="Gỡ trạm">✕</button>
          </div>
        </div>
      `;
      })
      .join('');

    container.querySelectorAll('[data-st-dec]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nid = parseInt(btn.dataset.stDec, 10);
        const st = this.state.getStation(nid);
        if (st && st.capacity > 1) {
          this.state.setStationCapacity(nid, st.capacity - 1);
          this.cb.onStateChanged();
        }
      });
    });
    container.querySelectorAll('[data-st-inc]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nid = parseInt(btn.dataset.stInc, 10);
        const st = this.state.getStation(nid);
        if (st && st.capacity < MAX_VEHICLES_PER_STATION) {
          this.state.setStationCapacity(nid, st.capacity + 1);
          this.cb.onStateChanged();
        }
      });
    });
    container.querySelectorAll('[data-st-del]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nid = parseInt(btn.dataset.stDel, 10);
        this.state.toggleStation(nid);
        this.cb.onStateChanged();
      });
    });
  }

  _syncRandomAccidentControls() {
    const st = this.state;
    const button = document.getElementById('btnRandomAccidents');
    const status = document.getElementById('randomAccidentStatus');
    const stationInput = document.getElementById('inputStationK');
    const pointInput = document.getElementById('inputRandomAccidentCount');
    const victimInput = document.getElementById('inputRandomVictims');
    if (!button || !status || !stationInput || !pointInput || !victimInput) return;

    const requestedStations = Number.parseInt(stationInput.value, 10);
    const stationCount = st.stations.length;
    let reachableNodeIds = st.reachabilityCache;
    if (!reachableNodeIds && stationCount > 0 && !this._reachPending) {
      this._reachPending = true;
      st.refreshReachability()
        .then(() => {
          this._reachPending = false;
          this._syncRandomAccidentControls();
        })
        .catch(() => {
          this._reachPending = false;
        });
    }
    const matrixReady = Boolean(reachableNodeIds);
    if (!reachableNodeIds) reachableNodeIds = new Set();
    const candidates = st.graph.edgeList().filter((edge) =>
      reachableNodeIds.has(edge.u) && reachableNodeIds.has(edge.v) && Number(edge.lengthKm || 0) > 0.02
    ).length;
    const patientLimit = st.getPatientLimit();
    const maxPoints = Math.min(patientLimit, candidates);
    let pointCount = Number.parseInt(pointInput.value, 10);
    let victimCount = Number.parseInt(victimInput.value, 10);
    const locked = st.isAccidentEditingLocked();
    const unresolved = st.accidents.some((accident) =>
      accident.status === INCIDENT_STATUS.ACTIVE && accident.remainingPatients > 0
    );

    pointInput.max = String(Math.max(1, maxPoints));
    if (maxPoints > 0 && Number.isInteger(pointCount) && pointCount > maxPoints) {
      pointInput.value = String(maxPoints);
      pointCount = maxPoints;
    }
    victimInput.min = String(Math.max(1, Number.isFinite(pointCount) ? pointCount : 1));
    victimInput.max = String(Math.max(1, patientLimit));
    if (patientLimit > 0 && Number.isInteger(victimCount) && victimCount > patientLimit) {
      victimInput.value = String(patientLimit);
      victimCount = patientLimit;
    }
    if (Number.isInteger(pointCount) && Number.isInteger(victimCount) && victimCount < pointCount) {
      victimInput.value = String(pointCount);
      victimCount = pointCount;
    }

    let message = '';
    let ready = true;
    if (!Number.isInteger(requestedStations) || requestedStations < 1 || requestedStations > 10) {
      message = 'Nhập số trạm K hợp lệ (1–10).';
      ready = false;
    } else if (stationCount !== requestedStations) {
      message = `Cần đặt đúng K=${requestedStations} trạm; hiện tại có ${stationCount}/${requestedStations}.`;
      ready = false;
    } else if (patientLimit < 1) {
      message = 'Cần có ít nhất một xe cứu thương để tạo kịch bản tai nạn.';
      ready = false;
    } else if (!matrixReady) {
      message = 'Đang kiểm tra vùng tiếp cận bằng WASM…';
      ready = false;
    } else if (locked) {
      message = ACCIDENT_EDIT_LOCK_MESSAGE;
      ready = false;
    } else if (unresolved) {
      message = 'Còn hiện trường cũ chưa giải quyết. Hãy xóa hoặc hoàn tất trước khi random lượt mới.';
      ready = false;
    } else if (maxPoints < 1) {
      message = 'Không còn đoạn đường có thể tiếp cận để đặt tai nạn.';
      ready = false;
    } else if (!Number.isInteger(pointCount) || pointCount < 1 || pointCount > maxPoints) {
      message = `Số vị trí tai nạn phải từ 1 đến ${maxPoints} (các đoạn đường có thể tiếp cận).`;
      ready = false;
    } else if (!Number.isInteger(victimCount) || victimCount < pointCount || victimCount > patientLimit) {
      message = `Tổng người bị nạn phải từ ${pointCount} đến ${patientLimit}, theo số xe hiện có.`;
      ready = false;
    } else {
      message = `Sẵn sàng: ${pointCount} vị trí trên ${candidates} đoạn đường, tổng ${victimCount} người; hệ thống sẽ tự xuất kích.`;
    }

    button.disabled = !ready;
    button.title = ready
      ? 'Tạo tai nạn tại các vị trí ngẫu nhiên dọc theo những đoạn đường có thể tiếp cận.'
      : message;
    status.textContent = message;
    status.classList.toggle('ready', ready);
  }

  _syncAccidentListMini() {
    const container = document.getElementById('accidentListMini');
    if (!container) return;
    const activeTotal = this.state.getActivePatientsCount();
    const patientLimit = this.state.getPatientLimit();
    const quotaFull = activeTotal >= patientLimit;
    const accidentLocked = this.state.isAccidentEditingLocked();

    const quotaBadge = document.getElementById('accidentQuotaBadge');
    if (quotaBadge) {
      quotaBadge.textContent = `${activeTotal}/${patientLimit} người`;
      quotaBadge.classList.toggle('quota-full', quotaFull);
    }

    const sig =
      `${activeTotal}|${accidentLocked ? 1 : 0}|` +
      this.state.accidents
        .map((a) => `${a.id}:${a.locationType}:${a.totalPatients}:${a.rescuedCount}:${a.assignedCount}:${a.status}:${a.source || 'manual'}`)
        .join('|');
    if (sig === this._lastAccidentsSig) return;
    this._lastAccidentsSig = sig;

    if (this.state.accidents.length === 0) {
      container.innerHTML = `<div style="font-size:11px;color:var(--text-muted)">Chưa có hiện trường — chọn công cụ A rồi bấm vào giao lộ hoặc đoạn đường.</div>`;
      return;
    }

    const lockAttrs = `disabled title="${ACCIDENT_EDIT_LOCK_MESSAGE}"`;
    container.innerHTML = this.state.accidents
      .map((a) => {
        const lbl = a.locationType === 'edge' ? a.label : (this.state.graph.node(a.nodeId)?.label || a.label || a.nodeId);
        const isResolved = a.status === INCIDENT_STATUS.RESOLVED;
        const minLocked = a.rescuedCount + a.assignedCount;
        const decDisabled = accidentLocked || (minLocked > 0 && a.totalPatients <= minLocked);
        const decAttrs = accidentLocked
          ? lockAttrs
          : decDisabled ? 'disabled title="Không thể giảm thấp hơn số đã cứu"' : '';
        const incAttrs = accidentLocked
          ? lockAttrs
          : quotaFull
            ? `disabled title="Đã đủ số xe cứu thương hiện có"`
            : 'title="Thêm 1 nạn nhân mới cho lần chọn này"';
        const delAttrs = accidentLocked ? lockAttrs : 'title="Xóa điểm sự cố này"';
        const waitBadge =
          !isResolved && a.waitingPatients > 0 && this.state.sim.running
            ? ` <small style="color:var(--amber)">⏳${a.waitingPatients}</small>`
            : '';
        const statusText = isResolved
          ? ` <small style="color:var(--emerald)">Xong</small>`
          : a.rescuedCount > 0
          ? ` <small style="color:#fda4af">(+${a.remainingPatients})</small>`
          : '';
        const randomTag = a.source === 'random' ? '<small class="random-source-tag">🎲 Random</small>' : '';
        return `
        <div class="entity-item ${isResolved ? 'incident-resolved' : ''}">
          <span style="white-space:nowrap">${isResolved ? '✅' : '🩹'} <strong>${lbl}</strong>${randomTag}${statusText}${waitBadge}</span>
          <div class="stepper-group">
            <button class="step-mini-btn" data-acc-dec="${a.id}" ${decAttrs}>−</button>
            <span class="step-val">${isResolved ? `${a.rescuedCount}/${a.totalPatients}` : `${a.remainingPatients} ng`}</span>
            <button class="step-mini-btn" data-acc-inc="${a.id}" ${incAttrs}>+</button>
            <button class="step-mini-btn" data-acc-del="${a.id}" ${delAttrs}>✕</button>
          </div>
        </div>
      `;
      })
      .join('');

    container.querySelectorAll('[data-acc-dec]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (this.state.isAccidentEditingLocked()) {
          this.cb.showToast(ACCIDENT_EDIT_LOCK_MESSAGE, 'warn');
          return;
        }
        const id = btn.dataset.accDec;
        const acc = this.state.getAccidentById(id);
        if (!acc) return;
        if (acc.locationType === 'edge') this.state.setEdgeAccidentTotal(id, acc.totalPatients - 1, true);
        else this.state.setAccident(acc.nodeId, acc.totalPatients - 1, true);
        this.cb.onStateChanged();
      });
    });
    container.querySelectorAll('[data-acc-inc]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (this.state.isAccidentEditingLocked()) {
          this.cb.showToast(ACCIDENT_EDIT_LOCK_MESSAGE, 'warn');
          return;
        }
        const id = btn.dataset.accInc;
        const acc = this.state.getAccidentById(id);
        if (!acc) return;
        if (this.state.getRemainingSelectionQuota() <= 0) {
          this.cb.showToast(`Giới hạn bằng tổng số xe hiện có: ${this.state.getPatientLimit()} người.`, 'warn');
          return;
        }
        if (acc.locationType === 'edge') this.state.setEdgeAccidentTotal(id, acc.totalPatients + 1, true);
        else this.state.setAccident(acc.nodeId, acc.totalPatients + 1, true);
        this.cb.onStateChanged();
      });
    });
    container.querySelectorAll('[data-acc-del]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (this.state.isAccidentEditingLocked()) {
          this.cb.showToast(ACCIDENT_EDIT_LOCK_MESSAGE, 'warn');
          return;
        }
        const removed = this.state.removeAccident(btn.dataset.accDel, true);
        if (!removed) this.cb.showToast('Không thể xóa điểm sự cố này.', 'warn');
        this.cb.onStateChanged();
      });
    });
  }

}
