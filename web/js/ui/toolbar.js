// toolbar.js — Thanh công cụ nổi chọn điểm/vẽ đường, thanh phụ ngữ cảnh & Thẻ sửa tọa độ / tác vụ nhanh

import { CAC_LOAI_DUONG } from '../core/geometry.js';
import { SO_XE_TOI_DA_MOI_TRAM } from '../core/dispatch.js';
import { THONG_BAO_KHOA_CHINH_SUA_TAI_NAN } from '../state.js';

export class ToolbarUI {
  constructor(trangThai, hamPhanHoi) {
    this.trangThai = trangThai;
    this.cb = hamPhanHoi; // { khiTrangThaiThayDoi, showToast, fitView }

    this.congCuButtons = Array.from(document.querySelectorAll('.floating-toolbar .tool-btn[data-tool]'));
    this.thanhNguCanh = document.getElementById('toolContextBar');
    this.theThongTin = document.getElementById('nodeInspectorCard');

    this._lastContextSignature = '';
    this._lastInspectorSignature = '';

    this.ganSuKien();
  }

  ganSuKien() {
    for (const btn of this.congCuButtons) {
      btn.addEventListener('click', () => {
        const tool = btn.dataset.tool;
        this.datCongCu(tool);
      });
    }

    document.getElementById('btnUndo')?.addEventListener('click', () => {
      if (this.trangThai.doThiDangKhoa()) return;
      if (this.trangThai.hoanTac()) {
        this.cb.hienThongBao('↩ Đã hoàn tác thao tác trước', 'info');
        this.cb.khiTrangThaiThayDoi();
      } else {
        this.cb.hienThongBao('Không còn thao tác nào để hoàn tác', 'warn');
      }
    });

    document.getElementById('btnFitView')?.addEventListener('click', () => {
      this.cb.canKhungTheoCacDinh();
    });

    document.getElementById('btnClearMap')?.addEventListener('click', () => {
      if (this.trangThai.doThiDangKhoa()) return;
      this.trangThai.xoaToanBoDoThi(true);
      this.trangThai.themNhatKy('🧹 Đã xóa trắng toàn bộ bản đồ.', 'warn');
      this.cb.hienThongBao('🧹 Đã xóa trắng bản đồ', 'info');
      this.cb.khiTrangThaiThayDoi();
    });

    document.getElementById('btnLoadDemoToolbar')?.addEventListener('click', () => {
      if (this.trangThai.doThiDangKhoa()) return;
      this.cb.moHopChonBanDoMau?.();
    });
  }

  datCongCu(tool) {
    if (this.trangThai.doThiChiDoc && ['add_node', 'add_road', 'delete'].includes(tool)) {
      this.cb.hienThongBao('Sơ đồ HCMUE đang ở chế độ tham chiếu; bạn vẫn có thể đặt trạm, tai nạn và chạy thuật toán.', 'info');
      return;
    }
    if (this.trangThai.doThiDangKhoa() && tool !== 'accident') {
      this.cb.hienThongBao('🔒 Đang chạy cứu hộ — tạm khóa chỉnh sửa đồ thị cho đến khi xe về trạm', 'warn');
      return;
    }
    if (tool === 'accident' && this.trangThai.dangKhoaChinhSuaTaiNan()) {
      this.cb.hienThongBao(THONG_BAO_KHOA_CHINH_SUA_TAI_NAN, 'warn');
      return;
    }
    this.trangThai.congCu = tool;
    if (tool !== 'add_road') {
      this.trangThai.maDinhBatDauDuong = -1;
    }
    this.dongBoGiaoDien();
    this.cb.khiTrangThaiThayDoi();
  }

  dongBoGiaoDien() {
    const locked = this.trangThai.doThiDangKhoa();
    const taiNanBiKhoa = this.trangThai.dangKhoaChinhSuaTaiNan();
    if (locked && this.trangThai.congCu !== 'accident') {
      this.trangThai.congCu = 'accident';
      this.trangThai.maDinhBatDauDuong = -1;
      this.trangThai.dsMaDinhDangChon.clear();
    }

    for (const btn of this.congCuButtons) {
      const laTaiNan = btn.dataset.tool === 'accident';
      const nguonBiKhoa = this.trangThai.doThiChiDoc && ['add_node', 'add_road', 'delete'].includes(btn.dataset.tool);
      const moPhongBiKhoa = laTaiNan ? taiNanBiKhoa : locked;
      btn.disabled = moPhongBiKhoa || nguonBiKhoa;
      btn.classList.toggle('active', btn.dataset.tool === this.trangThai.congCu && !btn.disabled);
    }

    for (const id of ['btnUndo', 'btnLoadDemoToolbar']) {
      const phanTu = document.getElementById(id);
      if (phanTu) phanTu.disabled = locked;
    }
    const nutXoa = document.getElementById('btnClearMap');
    if (nutXoa) nutXoa.disabled = locked || this.trangThai.doThiChiDoc;

    this.veThanhNguCanh();
    this.veBangThongTinDinh();
  }

  veThanhNguCanh() {
    const st = this.trangThai;
    const tool = st.tool;
    const taiNanBiKhoa = st.dangKhoaChinhSuaTaiNan();

    const sig = JSON.stringify({
      tool,
      taiNanBiKhoa,
      roadType: st.roadType,
      chieuDaiTuyChinh: st.chieuDaiDuongTuyChinhKm,
      batLuoi: st.batLuoi,
      tuDongTachDuong: st.tuDongTachDuong,
      cheDoNoiTiep: st.cheDoNoiTiep,
      diemDauDuong: st.maDinhBatDauDuong,
      pA: st.truyVanDuongDi.maDinhNguon,
      pB: st.truyVanDuongDi.maDinhDich,
      pReach: st.truyVanDuongDi.result?.reachable,
      pMin: st.truyVanDuongDi.result?.timeMin,
    });

    if (sig === this._lastContextSignature) return;
    this._lastContextSignature = sig;

    if (tool === 'add_node') {
      this.thanhNguCanh.classList.remove('hidden');
      this.thanhNguCanh.innerHTML = `
        <label class="check-row" style="margin:0">
          <input type="checkbox" id="ctxSnapGrid" ${st.batLuoi ? 'checked' : ''} />
          <span>🧲 Bắt lưới 25px</span>
        </label>
        <label class="check-row" style="margin:0">
          <input type="checkbox" id="ctxAutoSplitNode" ${st.tuDongTachDuong ? 'checked' : ''} />
          <span>✂️ Tách ngã ba ≤10px</span>
        </label>
        <span class="toolbar-sep"></span>
        <div style="display:inline-flex;doThangHang-items:center;gap:5px">
          <span style="font-size:11px;color:var(--text-muted)">Tọa độ:</span>
          <input id="quickNodeX" type="number" placeholder="X" value="300" class="coord-input" style="width:66px;padding:3px 6px" />
          <input id="quickNodeY" type="number" placeholder="Y" value="250" class="coord-input" style="width:66px;padding:3px 6px" />
          <button id="btnQuickAddNode" class="mini-hud-btn">+ Tạo đỉnh</button>
        </div>
      `;

      this.thanhNguCanh.querySelector('#ctxSnapGrid')?.addEventListener('change', (e) => {
        st.batLuoi = e.target.checked;
        this.cb.khiTrangThaiThayDoi();
      });
      this.thanhNguCanh.querySelector('#ctxAutoSplitNode')?.addEventListener('change', (e) => {
        st.tuDongTachDuong = e.target.checked;
        this.cb.khiTrangThaiThayDoi();
      });
      this.thanhNguCanh.querySelector('#btnQuickAddNode')?.addEventListener('click', () => {
        const giaTriX = parseFloat(this.thanhNguCanh.querySelector('#quickNodeX').value);
        const giaTriY = parseFloat(this.thanhNguCanh.querySelector('#quickNodeY').value);
        if (!Number.isFinite(giaTriX) || !Number.isFinite(giaTriY)) {
          this.cb.hienThongBao('Vui lòng nhập số tọa độ X, Y hợp lệ', 'error');
          return;
        }
        const res = st.taoDinhTuongTac(giaTriX, giaTriY);
        const dinh = st.doThi.dinh(res.maDinh);
        st.dsMaDinhDangChon.clear();
        st.dsMaDinhDangChon.add(res.maDinh);
        this.cb.hienThongBao(
          res.created ? `📍 Đã tạo đỉnh ${dinh.label} (${dinh.x}, ${dinh.y})` : `Đã chọn đỉnh có sẵn ${dinh.label}`,
          'success'
        );
        this.cb.khiTrangThaiThayDoi();
      });
      return;
    }

    if (tool === 'add_road') {
      this.thanhNguCanh.classList.remove('hidden');
      const nhanBatDau = st.maDinhBatDauDuong !== -1 ? st.doThi.dinh(st.maDinhBatDauDuong)?.label : null;
      this.thanhNguCanh.innerHTML = `
        <div style="display:inline-flex;gap:4px">
          ${Object.values(CAC_LOAI_DUONG)
            .map(
              (r) => `
            <button class="mini-hud-btn ${st.roadType === r.key ? 'unlocked' : ''}" data-ctx-road="${r.key}"
              style="${st.roadType === r.key ? `border-color:${r.color};color:#fff;background:rgba(34,211,238,0.16)` : ''}">
              ${r.nhanNgan}
            </button>
          `
            )
            .join('')}
        </div>
        <span class="toolbar-sep"></span>
        <label class="check-row" style="margin:0">
          <input type="checkbox" id="ctxChainMode" ${st.cheDoNoiTiep ? 'checked' : ''} />
          <span>⛓️ Nối liên tiếp</span>
        </label>
        <label class="check-row" style="margin:0">
          <input type="checkbox" id="ctxAutoSplitRoad" ${st.tuDongTachDuong ? 'checked' : ''} />
          <span>✂️ Tự tách giao điểm</span>
        </label>
        <span class="toolbar-sep"></span>
        <div style="display:inline-flex;doThangHang-items:center;gap:5px">
          <span style="font-size:11px;color:var(--text-muted)">Dài (km):</span>
          <input id="ctxRoadLengthKm" type="number" step="0.1" min="0.01" placeholder="Tự động"
            value="${st.chieuDaiDuongTuyChinhKm > 0 ? st.chieuDaiDuongTuyChinhKm : ''}"
            class="coord-input" style="width:74px;padding:3px 6px"
            title="Để trống để tự tính theo tỷ lệ 60px = 1km, hoặc nhập độ dài km" />
        </div>
        ${
          nhanBatDau
            ? `<span class="mono-tag">Từ ${nhanBatDau} → Chọn điểm tiếp (Esc hủy)</span>`
            : `<span style="font-size:11px;color:var(--text-muted)">Chọn điểm đầu để nối đường</span>`
        }
      `;

      this.thanhNguCanh.querySelectorAll('[data-ctx-road]').forEach((btn) => {
        btn.addEventListener('click', () => {
          st.roadType = btn.dataset.nguCanhDuong;
          this._lastContextSignature = '';
          this.cb.khiTrangThaiThayDoi();
        });
      });
      this.thanhNguCanh.querySelector('#ctxChainMode')?.addEventListener('change', (e) => {
        st.cheDoNoiTiep = e.target.checked;
        this.cb.khiTrangThaiThayDoi();
      });
      this.thanhNguCanh.querySelector('#ctxAutoSplitRoad')?.addEventListener('change', (e) => {
        st.tuDongTachDuong = e.target.checked;
        this.cb.khiTrangThaiThayDoi();
      });
      this.thanhNguCanh.querySelector('#ctxRoadLengthKm')?.addEventListener('input', (e) => {
        const v = parseFloat(e.target.value);
        st.chieuDaiDuongTuyChinhKm = Number.isFinite(v) && v > 0 ? v : 0;
      });
      return;
    }

    if (tool === 'accident') {
      this.thanhNguCanh.classList.remove('hidden');
      this.thanhNguCanh.innerHTML = taiNanBiKhoa
        ? `<span style="font-size:11.5px;color:var(--amber)">🔒 ${THONG_BAO_KHOA_CHINH_SUA_TAI_NAN}</span>`
        : `
        <span style="font-size:11.5px;color:var(--text-secondary)">
          Bấm vào giao lộ hoặc thân đường để đặt tai nạn (bấm lặp lại để tăng số nạn nhân <strong>1..5</strong>)
        </span>
      `;
      return;
    }

    if (tool === 'station') {
      this.thanhNguCanh.classList.remove('hidden');
      this.thanhNguCanh.innerHTML = `
        <span style="font-size:11.5px;color:var(--text-secondary)">
          🏥 Bấm trực tiếp lên một đỉnh giao lộ để <strong>Đặt</strong> hoặc <strong>Gỡ</strong> Trạm cứu thương
        </span>
      `;
      return;
    }

    this.thanhNguCanh.classList.add('hidden');
    this.thanhNguCanh.innerHTML = '';
  }

  veBangThongTinDinh() {
    const st = this.trangThai;

    // Trong lúc Demo RUNNING, ẩn thẻ chỉnh sửa để không còn đường thay đổi
    // dữ liệu tai nạn/đồ thị qua inspector (điểm nạn nhân, xóa đỉnh/cạnh...).
    if (st.dangKhoaChinhSuaTaiNan()) {
      this.theThongTin.classList.add('hidden');
      this._lastInspectorSignature = 'demo-running';
      return;
    }

    const count = st.dsMaDinhDangChon.size;

    // Chọn một đoạn đường để đặt / sửa tên đường & cấp đường
    if (count === 0 && st.maCanhDangChon !== -1 && st.doThi.coCanh(st.maCanhDangChon)) {
      const canh = st.doThi.canh(st.maCanhDangChon);
      const uLbl = st.doThi.dinh(canh.u)?.label || canh.u;
      const vLbl = st.doThi.dinh(canh.v)?.label || canh.v;
      const danhSachMaCanhTuyen = st.doThi.layDanhSachMaCanhTheoTuyen(canh.id);
      if (st.doThiChiDoc) {
        const sig = `osm-edge:${canh.id}:${canh.tenDuong || ''}:${canh.lengthKm}:${canh.timeMin}`;
        if (sig === this._lastInspectorSignature) return;
        this._lastInspectorSignature = sig;
        this.theThongTin.classList.remove('hidden');
        this.theThongTin.innerHTML = `
          <div class="insp-head">
            <span class="insp-title">🛣️ ${canh.tenDuong || 'Đường không tên'}</span>
            <button id="btnDeselectEdge" class="step-mini-btn" title="Đóng">✕</button>
          </div>
          <div class="edge-meta">
            <strong>${canh.lengthKm.toFixed(3)} km</strong>
            <span>${canh.speedKmh} km/h giả định</span>
            <span>${canh.timeMin.toFixed(2)} phút ước tính</span>
          </div>
          <p class="readonly-map-note">Tuyến đường được giữ cố định để bảo toàn hình dạng sơ đồ và trọng số đã chuẩn bị.</p>
        `;
        this.theThongTin.querySelector('#btnDeselectEdge')?.addEventListener('click', () => {
          st.maCanhDangChon = -1;
          this.cb.khiTrangThaiThayDoi();
        });
        return;
      }
      const sig = `edge:${canh.id}:${canh.tenDuong || ''}:${canh.tenLoaiDuong}:${canh.lengthKm}:${danhSachMaCanhTuyen.length}`;
      if (sig === this._lastInspectorSignature) return;
      this._lastInspectorSignature = sig;

      const tenAnToan = (canh.tenDuong || '').replace(/"/g, '&quot;');
      this.theThongTin.classList.remove('hidden');
      this.theThongTin.innerHTML = `
        <div class="insp-head">
          <span class="insp-title">🛣️ Đoạn ${uLbl} – ${vLbl}</span>
          <button id="btnDeselectEdge" class="step-mini-btn" title="Đóng">✕</button>
        </div>
        <div style="font-size:11px;color:var(--text-muted);margin-bottom:7px;font-family:var(--font-mono)">
          ${canh.lengthKm.toFixed(2)} km · ${canh.speedKmh} km/h · ${canh.timeMin.toFixed(2)} phút
        </div>
        <label class="field-label" style="margin-bottom:7px">
          <span>Tên đường (hiển thị dọc tuyến)</span>
          <input id="inpEdgeName" type="text" class="coord-input" value="${tenAnToan}" placeholder="VD: Đ. Nguyễn Thị Pha, ĐT 1-3..." style="font-family:var(--font-sans);font-size:12px" />
        </label>
        <div class="insp-grid-2" style="margin-bottom:8px">
          <label class="field-label">
            <span>Độ dài (km)</span>
            <input id="inpEdgeLengthKm" type="number" step="0.05" min="0.01" class="coord-input" value="${Number(canh.lengthKm.toFixed(3))}" />
          </label>
          <label class="field-label">
            <span>Cấp đường</span>
            <select id="selEdgeRoadType" class="select-input">
              <option value="highway" ${canh.tenLoaiDuong === 'highway' ? 'selected' : ''}>Cao tốc (80)</option>
              <option value="main" ${canh.tenLoaiDuong === 'main' ? 'selected' : ''}>Chính (50)</option>
              <option value="local" ${canh.tenLoaiDuong === 'local' ? 'selected' : ''}>Nhánh (30)</option>
            </select>
          </label>
        </div>
        <div class="insp-actions">
          <button id="btnSaveEdgeName" class="action-btn action-cyan">✓ Lưu đoạn này</button>
          <button id="btnSaveCorridorName" class="action-btn action-secondary" title="Áp dụng tên này cho toàn bộ các đoạn liền kề cùng tuyến">
            🛣️ Cả tuyến (${danhSachMaCanhTuyen.length})
          </button>
          <button id="btnDeleteEdge" class="action-btn action-ghost insp-row-full" style="color:#fda4af">
            🗑️ Xóa đoạn đường này
          </button>
        </div>
      `;

      const oNhapTen = this.theThongTin.querySelector('#inpEdgeName');
      const oNhapChieuDai = this.theThongTin.querySelector('#inpEdgeLengthKm');
      const saveSingle = () => {
        const giaTriKm = parseFloat(oNhapChieuDai.value);
        if (!Number.isFinite(giaTriKm) || giaTriKm <= 0) {
          this.cb.hienThongBao('Độ dài quãng đường phải lớn hơn 0 km', 'error');
          return;
        }
        const chieuDaiDaThayDoi = Math.abs(giaTriKm - canh.lengthKm) > 1e-4;
        const tenDaThayDoi = oNhapTen.value.trim() !== (canh.tenDuong || '');
        if (chieuDaiDaThayDoi) {
          st.datChieuDaiCanhKmTuongTac(canh.id, giaTriKm);
        }
        if (tenDaThayDoi || !chieuDaiDaThayDoi) {
          st.datTenCanhTuongTac(canh.id, oNhapTen.value, false);
        }
        this.cb.hienThongBao(
          `✓ Đã lưu đoạn ${uLbl}–${vLbl} (${giaTriKm.toFixed(2)} km · ${canh.timeMin.toFixed(2)}p)`,
          'success'
        );
        this._lastInspectorSignature = '';
        this.cb.khiTrangThaiThayDoi();
      };
      const saveCorridor = () => {
        const n = st.datTenCanhTuongTac(canh.id, oNhapTen.value, true);
        this.cb.hienThongBao(
          oNhapTen.value.trim()
            ? `🛣️ Đã đặt tên "${oNhapTen.value.trim()}" cho ${n} đoạn thuộc tuyến`
            : `🏷️ Đã xóa tên cho ${n} đoạn thuộc tuyến`,
          'success'
        );
        this._lastInspectorSignature = '';
        this.cb.khiTrangThaiThayDoi();
      };

      this.theThongTin.querySelector('#btnDeselectEdge')?.addEventListener('click', () => {
        st.maCanhDangChon = -1;
        this.cb.khiTrangThaiThayDoi();
      });
      this.theThongTin.querySelector('#btnSaveEdgeName')?.addEventListener('click', saveSingle);
      this.theThongTin.querySelector('#btnSaveCorridorName')?.addEventListener('click', saveCorridor);
      oNhapTen?.addEventListener('keydown', (suKien) => {
        if (suKien.key === 'Enter') saveSingle();
      });
      oNhapChieuDai?.addEventListener('keydown', (suKien) => {
        if (suKien.key === 'Enter') saveSingle();
      });
      this.theThongTin.querySelector('#selEdgeRoadType')?.addEventListener('change', (suKien) => {
        st.datLoaiDuongCanhTuongTac(canh.id, suKien.target.value);
        this._lastInspectorSignature = '';
        this.cb.khiTrangThaiThayDoi();
      });
      this.theThongTin.querySelector('#btnDeleteEdge')?.addEventListener('click', () => {
        st.xoaCanhTheoMa(canh.id, true);
        st.maCanhDangChon = -1;
        this.cb.hienThongBao('🗑️ Đã xóa đoạn đường', 'info');
        this.cb.khiTrangThaiThayDoi();
      });
      return;
    }

    if (count === 0) {
      this.theThongTin.classList.add('hidden');
      this._lastInspectorSignature = 'empty';
      return;
    }

    // Chọn nhiều điểm (Shift + Bấm / Shift + Kéo)
    if (count > 1) {
      const sig = `multi:${Array.from(st.dsMaDinhDangChon).join(',')}`;
      if (sig === this._lastInspectorSignature) return;
      this._lastInspectorSignature = sig;

      this.theThongTin.classList.remove('hidden');
      this.theThongTin.innerHTML = `
        <div class="insp-head">
          <span class="insp-title">Đã chọn ${count} đỉnh</span>
          <button id="btnDeselectMulti" class="step-mini-btn" title="Bỏ chọn">✕</button>
        </div>
        <p style="margin:0 0 8px;font-size:11.5px;color:var(--text-muted)">
          Kéo một đỉnh trong nhóm để di chuyển hàng loạt.
        </p>
        <div class="insp-actions">
          <button id="btnDeleteMulti" class="action-btn action-primary insp-row-full">
            🗑️ Xóa ${count} đỉnh đã chọn
          </button>
        </div>
      `;
      this.theThongTin.querySelector('#btnDeselectMulti')?.addEventListener('click', () => {
        st.dsMaDinhDangChon.clear();
        this.cb.khiTrangThaiThayDoi();
      });
      this.theThongTin.querySelector('#btnDeleteMulti')?.addEventListener('click', () => {
        const removed = st.xoaCacDinhDangChon();
        this.cb.hienThongBao(`🗑️ Đã xóa ${removed} đỉnh`, 'info');
        this.cb.khiTrangThaiThayDoi();
      });
      return;
    }

    // Chọn đúng 1 điểm: Thẻ thông tin & tác vụ nhanh
    const maDinh = Array.from(st.dsMaDinhDangChon)[0];
    const dinh = st.doThi.dinh(maDinh);
    if (!dinh) {
      st.dsMaDinhDangChon.clear();
      this.theThongTin.classList.add('hidden');
      return;
    }

    const deg = st.doThi.bacDinh(maDinh);
    const tram = st.layTram(maDinh);
    const taiNan = st.layTaiNan(maDinh);
    const taiNanBiKhoa = st.dangKhoaChinhSuaTaiNan();
    const vicMinusDisabled = taiNanBiKhoa || Boolean(
      taiNan &&
      taiNan.soBenhNhanDaCuu + taiNan.soBenhNhanDaPhanCong > 0 &&
      taiNan.tongSoBenhNhan <= taiNan.soBenhNhanDaCuu + taiNan.soBenhNhanDaPhanCong
    );
    const vicPlusDisabled = taiNanBiKhoa || Boolean(
      taiNan && taiNan.tongSoBenhNhan >= st.layGioiHanBenhNhan()
    );
    const vicMinusAttrs = taiNanBiKhoa
      ? `disabled title="${THONG_BAO_KHOA_CHINH_SUA_TAI_NAN}"`
      : vicMinusDisabled ? 'disabled' : '';
    const vicPlusAttrs = taiNanBiKhoa
      ? `disabled title="${THONG_BAO_KHOA_CHINH_SUA_TAI_NAN}"`
      : vicPlusDisabled ? 'disabled title="Đã đạt giới hạn theo số xe hiện có"' : '';

    const sig = JSON.stringify({
      id: dinh.id,
      x: dinh.x,
      y: dinh.y,
      deg,
      stCap: tram?.sucChua || 0,
      stNum: tram?.number || 0,
      soBenhNhanTaiNan: taiNan?.tongSoBenhNhan || 0,
      banKinhTaiNan: taiNan?.soBenhNhanDaCuu || 0,
      soLuongTaiNan: taiNan?.trangThai || '',
      taiNanBiKhoa,
    });
    if (sig === this._lastInspectorSignature) return;
    this._lastInspectorSignature = sig;

    this.theThongTin.classList.remove('hidden');
    if (st.doThiChiDoc) {
      this.theThongTin.innerHTML = `
        <div class="insp-head">
          <div>
            <span class="insp-title">${dinh.laGiaoLo ? 'Giao lộ' : 'Điểm trên mạng đường'} ${dinh.label}</span>
            ${tram ? `<span class="mini-count" style="margin-left:4px">S${tram.number}</span>` : ''}
          </div>
          <span class="insp-deg">deg = ${deg}</span>
        </div>
        <p class="readonly-map-note">Các giao lộ được giữ cố định để bảo toàn bố cục và kết nối của sơ đồ. Dùng công cụ Trạm hoặc Tai nạn để mô phỏng cứu hộ.</p>
        ${tram ? `<div class="entity-item"><span>Biên chế Trạm S${tram.number}</span><div class="stepper-group"><button id="btnInspVehMinus" class="step-mini-btn" ${tram.sucChua <= 1 ? 'disabled' : ''}>−</button><span class="step-val">${tram.sucChua} xe</span><button id="btnInspVehPlus" class="step-mini-btn" ${tram.sucChua >= SO_XE_TOI_DA_MOI_TRAM ? 'disabled' : ''}>+</button></div></div>` : ''}
        ${taiNan ? `<p class="edge-meta"><strong>Điểm tai nạn:</strong><span>${taiNan.soBenhNhanConLai}/${taiNan.tongSoBenhNhan} người còn chờ</span></p>` : ''}
      `;
      this.theThongTin.querySelector('#btnInspVehMinus')?.addEventListener('click', () => {
        if (tram && tram.sucChua > 1) {
          st.datSucChuaTram(maDinh, tram.sucChua - 1);
          this._lastInspectorSignature = '';
          this.cb.khiTrangThaiThayDoi();
        }
      });
      this.theThongTin.querySelector('#btnInspVehPlus')?.addEventListener('click', () => {
        if (tram && tram.sucChua < SO_XE_TOI_DA_MOI_TRAM) {
          st.datSucChuaTram(maDinh, tram.sucChua + 1);
          this._lastInspectorSignature = '';
          this.cb.khiTrangThaiThayDoi();
        }
      });
      return;
    }
    this.theThongTin.innerHTML = `
      <div class="insp-head">
        <div>
          <span class="insp-title">${dinh.laGiaoLo ? 'Giao lộ' : 'Đỉnh'} ${dinh.label}</span>
          ${tram ? `<span class="mini-count" style="margin-left:4px">S${tram.number}</span>` : ''}
        </div>
        <span class="insp-deg">deg = ${deg}</span>
      </div>

      <div class="insp-coords">
        <label class="field-label">
          <span>X (px)</span>
          <input id="inspInputX" type="number" step="1" value="${Math.round(dinh.x)}" class="coord-input" />
        </label>
        <label class="field-label">
          <span>Y (px)</span>
          <input id="inspInputY" type="number" step="1" value="${Math.round(dinh.y)}" class="coord-input" />
        </label>
        <button id="btnApplyCoords" class="mini-hud-btn" style="height:28px" title="Áp dụng tọa độ X, Y">Lưu</button>
      </div>

      <div class="insp-actions">
        <button id="btnInspToggleStation" class="mini-hud-btn">
          ${tram ? `🏥 Gỡ Trạm S${tram.number}` : '🏥 Đặt Trạm'}
        </button>
        <button id="btnInspConnectFrom" class="mini-hud-btn">
          🔗 Nối từ đây
        </button>

        ${
          tram
            ? `
          <div class="entity-item insp-row-full">
            <span>Biên chế xe S${tram.number} (1–2)</span>
            <div class="stepper-group">
              <button id="btnInspVehMinus" class="step-mini-btn" ${tram.sucChua <= 1 ? 'disabled' : ''}>−</button>
              <span class="step-val">${tram.sucChua} xe</span>
              <button id="btnInspVehPlus" class="step-mini-btn" ${tram.sucChua >= SO_XE_TOI_DA_MOI_TRAM ? 'disabled title="Tối đa 2 xe/trạm"' : ''}>+</button>
            </div>
          </div>
        `
            : ''
        }

        <div class="entity-item insp-row-full ${taiNan?.trangThai === 'daGiaiQuyet' ? 'incident-resolved' : ''}">
          <span>${taiNan?.trangThai === 'daGiaiQuyet' ? '✅ Đã cứu xong' : '🩹 Người bị thương'}</span>
          <div class="stepper-group">
            <button id="btnInspVicMinus" class="step-mini-btn" ${vicMinusAttrs}>−</button>
            <span class="step-val">${taiNan ? (taiNan.trangThai === 'daGiaiQuyet' ? `${taiNan.soBenhNhanDaCuu}/${taiNan.tongSoBenhNhan}` : taiNan.tongSoBenhNhan) : 0}</span>
            <button id="btnInspVicPlus" class="step-mini-btn" ${vicPlusAttrs}>+</button>
          </div>
        </div>

        <button id="btnInspDeleteNode" class="mini-hud-btn danger insp-row-full">
          🗑️ Xóa đỉnh ${dinh.label}
        </button>
      </div>
    `;

    const apDungToaDo = () => {
      const nx = parseFloat(this.theThongTin.querySelector('#inspInputX').value);
      const ny = parseFloat(this.theThongTin.querySelector('#inspInputY').value);
      if (!Number.isFinite(nx) || !Number.isFinite(ny)) return;
      st.luuLichSuHoanTac();
      st.doThi.diChuyenDinh(maDinh, nx, ny, true);
      st.taoLaiDoiXe();
      st.huyHieuLucPhanTich();
      this._lastInspectorSignature = '';
      this.cb.khiTrangThaiThayDoi();
    };

    this.theThongTin.querySelector('#btnApplyCoords')?.addEventListener('click', apDungToaDo);
    this.theThongTin.querySelector('#inspInputX')?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') apDungToaDo();
    });
    this.theThongTin.querySelector('#inspInputY')?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') apDungToaDo();
    });

    this.theThongTin.querySelector('#btnInspToggleStation')?.addEventListener('click', () => {
      st.batTatTram(maDinh, 2);
      this._lastInspectorSignature = '';
      this.cb.khiTrangThaiThayDoi();
    });

    this.theThongTin.querySelector('#btnInspConnectFrom')?.addEventListener('click', () => {
      st.tool = 'add_road';
      st.maDinhBatDauDuong = maDinh;
      this._lastContextSignature = '';
      this.cb.khiTrangThaiThayDoi();
    });

    this.theThongTin.querySelector('#btnInspVehMinus')?.addEventListener('click', () => {
      if (tram && tram.sucChua > 1) {
        st.datSucChuaTram(maDinh, tram.sucChua - 1);
        this._lastInspectorSignature = '';
        this.cb.khiTrangThaiThayDoi();
      }
    });

    this.theThongTin.querySelector('#btnInspVehPlus')?.addEventListener('click', () => {
      if (tram && tram.sucChua < SO_XE_TOI_DA_MOI_TRAM) {
        st.datSucChuaTram(maDinh, tram.sucChua + 1);
        this._lastInspectorSignature = '';
        this.cb.khiTrangThaiThayDoi();
      }
    });

    this.theThongTin.querySelector('#btnInspVicMinus')?.addEventListener('click', () => {
      if (st.dangKhoaChinhSuaTaiNan()) {
        this.cb.hienThongBao(THONG_BAO_KHOA_CHINH_SUA_TAI_NAN, 'warn');
        return;
      }
      const cur = taiNan ? taiNan.tongSoBenhNhan : 0;
      if (cur > 0) {
        st.datTaiNan(maDinh, cur - 1, true);
        this._lastInspectorSignature = '';
        this.cb.khiTrangThaiThayDoi();
      }
    });

    this.theThongTin.querySelector('#btnInspVicPlus')?.addEventListener('click', () => {
      if (st.dangKhoaChinhSuaTaiNan()) {
        this.cb.hienThongBao(THONG_BAO_KHOA_CHINH_SUA_TAI_NAN, 'warn');
        return;
      }
      const cur = taiNan ? taiNan.tongSoBenhNhan : 0;
      if (st.layHanMucChonConLai() > 0) {
        st.datTaiNan(maDinh, cur + 1, true);
        this._lastInspectorSignature = '';
        this.cb.khiTrangThaiThayDoi();
      }
    });

    this.theThongTin.querySelector('#btnInspDeleteNode')?.addEventListener('click', () => {
      st.xoaDinhTheoMa(maDinh, true);
      this.cb.khiTrangThaiThayDoi();
    });
  }
}
