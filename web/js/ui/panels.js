// panels.js — Quản lý KPI, bảng điều khiển và công cụ mô phỏng

import {
  SO_XE_TOI_DA_MOI_TRAM,
  TRANG_THAI_TAI_NAN,
} from '../core/dispatch.js';
import { THONG_BAO_KHOA_CHINH_SUA_TAI_NAN } from '../state.js';

export class BangDieuKhien {
  constructor(trangThai, gocNhin, hamPhanHoi) {
    this.trangThai = trangThai;
    this.gocNhin = gocNhin;
    this.cb = hamPhanHoi; // { khiTrangThaiThayDoi, showToast, fitView }

    this._lastStationsSig = '';
    this._lastAccidentsSig = '';

    this.ganSuKienThanhTren();
    this.ganSuKienDoiGiaoDien();
    this.ganSuKienBangBen();
  }

  ganSuKienThanhTren() {
    const thanhBenTrai = document.getElementById('leftSidebar');

    document.getElementById('btnToggleLeft')?.addEventListener('click', () => {
      this.trangThai.bangBenTraiDaThuGon = !this.trangThai.bangBenTraiDaThuGon;
      thanhBenTrai?.classList.toggle('collapsed', this.trangThai.bangBenTraiDaThuGon);
      setTimeout(() => {
        this.gocNhin.dongBoKichThuocKhungVe();
        this.cb.khiTrangThaiThayDoi();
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

  ganSuKienDoiGiaoDien() {
    const nut = document.getElementById('btnThemeToggle');
    const glyph = document.getElementById('themeToggleGlyph');
    if (!nut || !glyph) return;

    let giaoDienDaLuu = 'light';
    try {
      giaoDienDaLuu = localStorage.getItem('ambulance-sim-theme') === 'dark' ? 'dark' : 'light';
    } catch (_) {
      giaoDienDaLuu = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
    }

    const apDungGiaoDien = (theme, tuyChon = {}) => {
      const persist = tuyChon.persist !== false;
      const notify = tuyChon.notify !== false;
      const giaoDienTiepTheo = theme === 'dark' ? 'dark' : 'light';

      this.trangThai.giaoDien = giaoDienTiepTheo;
      document.documentElement.dataset.theme = giaoDienTiepTheo;
      glyph.textContent = giaoDienTiepTheo === 'dark' ? '☀' : '☾';
      const label = giaoDienTiepTheo === 'dark' ? 'Chuyển sang giao diện sáng' : 'Bật giao diện tối';
      nut.title = label;
      nut.setAttribute('aria-label', label);
      nut.setAttribute('aria-pressed', String(giaoDienTiepTheo === 'dark'));

      if (persist) {
        try {
          localStorage.setItem('ambulance-sim-theme', giaoDienTiepTheo);
        } catch (_) {
          // Giao dien van hoat dong neu trinh duyet chan localStorage.
        }
      }

      // Khi PanelsUI dang duoc khoi tao, AmbulanceSimApp chua gan xong
      // this.panels. Khong goi callback refreshUI trong giai doan nay.
      if (notify) {
        this.gocNhin.dongBoKichThuocKhungVe();
        this.cb.khiTrangThaiThayDoi();
      }
    };

    // Chi ap dung mau ban dau; chua refreshUI cho den khi constructor ket thuc.
    apDungGiaoDien(giaoDienDaLuu, { persist: false, notify: false });
    nut.addEventListener('click', () => {
      apDungGiaoDien(this.trangThai.giaoDien === 'dark' ? 'light' : 'dark');
    });
  }

  ganSuKienBangBen() {
    const st = this.trangThai;

    // Bước 1: Chọn cấp đường.
    document.querySelectorAll('.road-pill[data-road]').forEach((pill) => {
      pill.addEventListener('click', () => {
        st.roadType = pill.dataset.road;
        this.cb.khiTrangThaiThayDoi();
      });
    });

    // Bước 2: Đặt trạm tự động K-Center Exact (C++/WASM)
    document.getElementById('btnAutoPlaceStations')?.addEventListener('click', async () => {
      const k = parseInt(document.getElementById('inputStationK').value, 10) || 2;
      const vehPerSt = parseInt(document.getElementById('inputVehiclesPerStation').value, 10) || 2;
      try {
        const res = await st.tuDongBoTriTram(k, vehPerSt);
        this.cb.hienThongBao(`🏥 K-Center Exact: ${res.k} trạm · xa nhất ${res.maxTimeMin.toFixed(2)} phút (WASM)`, 'success');
        this.cb.khiTrangThaiThayDoi();
      } catch (err) {
        this.cb.hienThongBao(err.message, 'error');
      }
    });

    document.getElementById('btnClearAllAccidents')?.addEventListener('click', () => {
      if (st.dangKhoaChinhSuaTaiNan()) {
        this.cb.hienThongBao(THONG_BAO_KHOA_CHINH_SUA_TAI_NAN, 'warn');
        this.cb.khiTrangThaiThayDoi();
        return;
      }
      if (st.xoaTatCaTaiNan()) {
        this.cb.hienThongBao('🧹 Đã dọn sạch toàn bộ điểm bị thương trên bản đồ', 'info');
        this.cb.khiTrangThaiThayDoi();
      } else {
        this.cb.hienThongBao('Hiện không có điểm bị thương nào trên bản đồ', 'info');
      }
    });

    // Random tai nạn chỉ được phép sau khi đã đặt đúng K trạm.
    // Một lần bấm sẽ tạo nhiều hiện trường khác nhau rồi dùng Dispatch hiện có để xuất kích.
    ['inputStationK', 'inputRandomAccidentCount', 'inputRandomVictims'].forEach((id) => {
      document.getElementById(id)?.addEventListener('input', () => this.dongBoDieuKhienTaiNanNgauNhien());
    });

    document.getElementById('btnRandomAccidents')?.addEventListener('click', async () => {
      const soTramBatBuoc = parseInt(document.getElementById('inputStationK')?.value, 10);
      const soTaiNan = parseInt(document.getElementById('inputRandomAccidentCount')?.value, 10);
      const tongSoBenhNhan = parseInt(document.getElementById('inputRandomVictims')?.value, 10);
      try {
        const scenario = await st.taoTaiNanNgauNhien(soTaiNan, tongSoBenhNhan, soTramBatBuoc);
        const dispatch = await st.batDauMoPhongDieuPhoi();
        if (dispatch.blocked || dispatch.daDuocDieuPhoi) {
          throw new Error(dispatch.thongBao || 'Không thể xuất kích với kịch bản vừa tạo.');
        }

        this.cb.datCongCu?.('select');
        const chuoiViTri = scenario.incidents.map((taiNan) => `${taiNan.label} (${taiNan.victims} người)`).join(', ');
        const noiDungDieuPhoi = dispatch.soBenhNhanDangCho > 0
          ? `Đã xuất ${dispatch.soXeDaDieuPhoi} xe; còn ${dispatch.soBenhNhanDangCho} người chưa có xe trong lượt này.`
          : `Đã xuất kích ${dispatch.soXeDaDieuPhoi} xe cứu thương.`;
        st.themNhatKy(`🚑 Random Dispatch: ${chuoiViTri}. ${noiDungDieuPhoi}`, 'dispatch');
        this.cb.hienThongBao(
          `🎲 ${scenario.soTaiNan} vị trí tai nạn / ${scenario.tongSoBenhNhan} người. ${noiDungDieuPhoi}`,
          dispatch.soBenhNhanDangCho > 0 ? 'warn' : 'success'
        );
        this.cb.khiTrangThaiThayDoi();
      } catch (err) {
        this.cb.hienThongBao(err.message || 'Không thể tạo kịch bản tai nạn ngẫu nhiên.', 'error');
        this.dongBoDieuKhienTaiNanNgauNhien();
      }
    });

    document.getElementById('btnRunDispatch')?.addEventListener('click', async () => {
      try {
        const res = await st.batDauMoPhongDieuPhoi();
        if (res.blocked) {
          this.cb.hienThongBao(res.thongBao, 'warn');
          st.themNhatKy(res.thongBao, 'warn');
          // Tự động kích hoạt công cụ Chọn điểm bị thương (A) để người dùng chọn điểm mới ngay
          if (!st.dangKhoaChinhSuaTaiNan()) this.cb.datCongCu?.('accident');
          this.cb.khiTrangThaiThayDoi();
          return;
        }
        if (res.daDuocDieuPhoi) {
          this.cb.hienThongBao(res.thongBao, 'info');
          return;
        }
        if (res.soBenhNhanDangCho > 0) {
          this.cb.hienThongBao(
            `🚑 Đã xuất kích ${res.soXeDaDieuPhoi} xe · còn ${res.soBenhNhanDangCho} người chưa có xe trong lượt này.`,
            'warn'
          );
        } else if (res.soXeDaDieuPhoi > 0) {
          this.cb.hienThongBao(`🚑 Đã xuất kích ${res.soXeDaDieuPhoi} xe cứu thương`, 'success');
        } else {
          this.cb.hienThongBao('Đội xe đang làm nhiệm vụ trên đường', 'info');
        }
        this.cb.khiTrangThaiThayDoi();
      } catch (err) {
        this.cb.hienThongBao(err.message, 'error');
      }
    });

    document.getElementById('btnPauseSim')?.addEventListener('click', () => {
      if (!st.moPhong.dangChay) return;
      st.moPhong.tamDung = !st.moPhong.tamDung;
      this.cb.khiTrangThaiThayDoi();
    });

    document.getElementById('btnResetSim')?.addEventListener('click', () => {
      st.datLaiMoPhong(false);
      this.cb.hienThongBao('↺ Đã đưa toàn bộ xe về trạm sẵn sàng', 'info');
      this.cb.khiTrangThaiThayDoi();
    });

    document.querySelectorAll('.speed-pill[data-speed]').forEach((btn) => {
      btn.addEventListener('click', () => {
        st.heSoTocDo = parseFloat(btn.dataset.speed) || 1;
        document.querySelectorAll('.speed-pill').forEach((b) => {
          b.classList.toggle('active', b === btn);
        });
      });
    });
  }

  dongBoTatCa() {
    this.dongBoChiSoHieuQua();
    this.dongBoNhanLoaiDuong();
    this.dongBoDanhSachTramRutGon();
    this.dongBoDanhSachTaiNanRutGon();
    this.dongBoNutMoPhong();
    this.dongBoDieuKhienTaiNanNgauNhien();
  }

  dongBoChiSoHieuQua() {
    const kpi = this.trangThai.layChiSoHieuQua();
    document.getElementById('kpiV').textContent = String(kpi.V);
    document.getElementById('kpiE').textContent = String(kpi.E);
    document.getElementById('kpiStations').textContent = String(kpi.soLuongTram);
    document.getElementById('kpiIdle').textContent = String(kpi.soXeRanh);
    document.getElementById('kpiRescuing').textContent = String(kpi.soBenhNhanDangDuocCuu);
    const phanTuThanhCongCu = document.getElementById('kpiCompleted');
    if (phanTuThanhCongCu) phanTuThanhCongCu.textContent = String(kpi.soLuongHoanTat);

    const phanTuNenTang = document.getElementById('coreBackendBadge');
    if (phanTuNenTang) {
      if (kpi.loiThuatToan) {
        phanTuNenTang.textContent = 'WASM · lỗi nạp';
        phanTuNenTang.classList.remove('ready');
      } else {
        phanTuNenTang.textContent = kpi.coreReady ? 'WASM · wasm-cpp' : 'WASM · đang nạp';
        phanTuNenTang.classList.toggle('ready', kpi.coreReady);
      }
    }

    const khungDangCho = document.getElementById('kpiWaitingWrap');
    if (kpi.soBenhNhanDangCho > 0 && (this.trangThai.moPhong.dangChay || kpi.soBenhNhanDangDuocCuu + kpi.soLuongHoanTat > 0)) {
      khungDangCho.classList.remove('hidden');
      document.getElementById('kpiWaiting').textContent = String(kpi.soBenhNhanDangCho);
    } else {
      khungDangCho.classList.add('hidden');
    }

  }

  dongBoNhanLoaiDuong() {
    document.querySelectorAll('.road-pill[data-road]').forEach((pill) => {
      pill.classList.toggle('active', pill.dataset.road === this.trangThai.loaiDuong);
    });
  }

  dongBoNutMoPhong() {
    const nutTamDung = document.getElementById('btnPauseSim');
    if (nutTamDung) {
      nutTamDung.disabled = !this.trangThai.moPhong.dangChay;
      nutTamDung.textContent = this.trangThai.moPhong.tamDung ? '▶ Tiếp' : '⏸ Dừng';
    }

    const nutChay = document.getElementById('btnRunDispatch');
    if (nutChay) {
      const soBenhNhanDangHoatDong = this.trangThai.demBenhNhanDangHoatDong();
      if (soBenhNhanDangHoatDong === 0) {
        nutChay.classList.remove('action-primary');
        nutChay.classList.add('action-waiting');
        nutChay.textContent = '⚠️ Chọn điểm bị thương';
      } else {
        nutChay.classList.remove('action-waiting');
        nutChay.classList.add('action-primary');
        nutChay.textContent = `▶ Xuất kích (${soBenhNhanDangHoatDong}/${this.trangThai.layGioiHanBenhNhan()} xe)`;
      }
    }

    // Khóa các khu vực chỉnh sửa đồ thị & trạm khi xe cứu thương đang chạy
    const locked = this.trangThai.doThiDangKhoa();
    const taiNanBiKhoa = this.trangThai.dangKhoaChinhSuaTaiNan();
    const cacKhoiBuoc = document.querySelectorAll('#leftSidebar .step-block');
    if (cacKhoiBuoc[0]) cacKhoiBuoc[0].classList.toggle('locked-during-sim', locked);
    if (cacKhoiBuoc[1]) cacKhoiBuoc[1].classList.toggle('locked-during-sim', locked);

    const danhSachMaKhoa = [
      'inputStationK',
      'inputVehiclesPerStation',
      'btnAutoPlaceStations',
      'selectPlacementObj',
    ];
    for (const id of danhSachMaKhoa) {
      const phanTu = document.getElementById(id);
      if (phanTu) phanTu.disabled = locked;
    }

    // Dữ liệu tai nạn của phiên Demo là bất biến khi RUNNING: khóa riêng các
    // điều khiển thiết lập/xóa tai nạn theo sim.running (không theo isGraphLocked),
    // nhờ vậy sau khi Demo hoàn tất người dùng vẫn thiết lập được lượt mới.
    for (const id of ['inputRandomAccidentCount', 'inputRandomVictims', 'btnClearAllAccidents']) {
      const phanTu = document.getElementById(id);
      if (phanTu) phanTu.disabled = taiNanBiKhoa;
    }
    document.querySelectorAll('.road-pill[data-road]').forEach((phanTu) => {
      phanTu.disabled = locked || this.trangThai.doThiChiDoc;
    });
    document.querySelectorAll('#stationListMini button').forEach((phanTu) => {
      if (locked) phanTu.disabled = true;
    });
  }

  dongBoDanhSachTramRutGon() {
    const container = document.getElementById('stationListMini');
    if (!container) return;
    const locked = this.trangThai.doThiDangKhoa();
    const sig =
      `${locked ? 1 : 0}|` +
      this.trangThai.danhSachTram.map((s) => `${s.maDinh}:${s.number}:${s.sucChua}:${s.available}`).join('|');
    if (sig === this._lastStationsSig) return;
    this._lastStationsSig = sig;

    if (this.trangThai.danhSachTram.length === 0) {
      container.innerHTML = `<div style="font-size:11px;color:var(--text-muted)">Chưa có trạm nào — chạy K-Center hoặc dùng công cụ Trạm trên một giao lộ.</div>`;
      return;
    }

    container.innerHTML = this.trangThai.danhSachTram
      .map((s) => {
        const lbl = this.trangThai.doThi.dinh(s.maDinh)?.label || s.maDinh;
        return `
        <div class="entity-item station-entity-item">
          <span class="station-entity-label"><strong>S${s.number}</strong> · ${lbl} <small style="color:var(--emerald)">(${s.available}/${s.sucChua})</small></span>
          <div class="stepper-group station-stepper">
            <button class="step-mini-btn" data-st-dec="${s.maDinh}" ${locked || s.sucChua <= 1 ? 'disabled' : ''}>−</button>
            <span class="step-val">${s.sucChua} xe</span>
            <button class="step-mini-btn" data-st-inc="${s.maDinh}" ${locked || s.sucChua >= SO_XE_TOI_DA_MOI_TRAM ? 'disabled title="Tối đa 2 xe/trạm"' : ''}>+</button>
            <button class="step-mini-btn" data-st-del="${s.maDinh}" ${locked ? 'disabled' : ''} title="Gỡ trạm">✕</button>
          </div>
        </div>
      `;
      })
      .join('');

    container.querySelectorAll('[data-st-dec]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nid = parseInt(btn.dataset.stDec, 10);
        const st = this.trangThai.layTram(nid);
        if (st && st.sucChua > 1) {
          this.trangThai.datSucChuaTram(nid, st.sucChua - 1);
          this.cb.khiTrangThaiThayDoi();
        }
      });
    });
    container.querySelectorAll('[data-st-inc]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nid = parseInt(btn.dataset.stInc, 10);
        const st = this.trangThai.layTram(nid);
        if (st && st.sucChua < SO_XE_TOI_DA_MOI_TRAM) {
          this.trangThai.datSucChuaTram(nid, st.sucChua + 1);
          this.cb.khiTrangThaiThayDoi();
        }
      });
    });
    container.querySelectorAll('[data-st-del]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nid = parseInt(btn.dataset.stDel, 10);
        this.trangThai.batTatTram(nid);
        this.cb.khiTrangThaiThayDoi();
      });
    });
  }

  dongBoDieuKhienTaiNanNgauNhien() {
    const st = this.trangThai;
    const nut = document.getElementById('btnRandomAccidents');
    const status = document.getElementById('randomAccidentStatus');
    const duLieuTram = document.getElementById('inputStationK');
    const oNhapSoTaiNan = document.getElementById('inputRandomAccidentCount');
    const oNhapBenhNhan = document.getElementById('inputRandomVictims');
    if (!nut || !status || !duLieuTram || !oNhapSoTaiNan || !oNhapBenhNhan) return;

    const soTramDuocYeuCau = Number.parseInt(duLieuTram.value, 10);
    const soLuongTram = st.danhSachTram.length;
    let danhSachMaDinhTiepCan = st.boNhoDemKhaNangTiepCan;
    if (!danhSachMaDinhTiepCan && soLuongTram > 0 && !this._dangChoKetQuaKetNoi) {
      this._dangChoKetQuaKetNoi = true;
      st.capNhatKhaNangKetNoi()
        .then(() => {
          this._dangChoKetQuaKetNoi = false;
          this.dongBoDieuKhienTaiNanNgauNhien();
        })
        .catch(() => {
          this._dangChoKetQuaKetNoi = false;
        });
    }
    const maTranDaSanSang = Boolean(danhSachMaDinhTiepCan);
    if (!danhSachMaDinhTiepCan) danhSachMaDinhTiepCan = new Set();
    const candidates = st.doThi.danhSachCanh().filter((canh) =>
      danhSachMaDinhTiepCan.has(canh.u) && danhSachMaDinhTiepCan.has(canh.v) && Number(canh.lengthKm || 0) > 0.02
    ).length;
    const gioiHanBenhNhan = st.layGioiHanBenhNhan();
    const soDiemToiDa = Math.min(gioiHanBenhNhan, candidates);
    let soLuongDiem = Number.parseInt(oNhapSoTaiNan.value, 10);
    let soBenhNhan = Number.parseInt(oNhapBenhNhan.value, 10);
    const locked = st.dangKhoaChinhSuaTaiNan();
    const unresolved = st.danhSachTaiNan.some((taiNan) =>
      taiNan.trangThai === TRANG_THAI_TAI_NAN.DANG_HOAT_DONG && taiNan.soBenhNhanConLai > 0
    );

    oNhapSoTaiNan.max = String(Math.max(1, soDiemToiDa));
    if (soDiemToiDa > 0 && Number.isInteger(soLuongDiem) && soLuongDiem > soDiemToiDa) {
      oNhapSoTaiNan.value = String(soDiemToiDa);
      soLuongDiem = soDiemToiDa;
    }
    oNhapBenhNhan.min = String(Math.max(1, Number.isFinite(soLuongDiem) ? soLuongDiem : 1));
    oNhapBenhNhan.max = String(Math.max(1, gioiHanBenhNhan));
    if (gioiHanBenhNhan > 0 && Number.isInteger(soBenhNhan) && soBenhNhan > gioiHanBenhNhan) {
      oNhapBenhNhan.value = String(gioiHanBenhNhan);
      soBenhNhan = gioiHanBenhNhan;
    }
    if (Number.isInteger(soLuongDiem) && Number.isInteger(soBenhNhan) && soBenhNhan < soLuongDiem) {
      oNhapBenhNhan.value = String(soLuongDiem);
      soBenhNhan = soLuongDiem;
    }

    let thongBao = '';
    let ready = true;
    if (!Number.isInteger(soTramDuocYeuCau) || soTramDuocYeuCau < 1 || soTramDuocYeuCau > 10) {
      thongBao = 'Nhập số trạm K hợp lệ (1–10).';
      ready = false;
    } else if (soLuongTram !== soTramDuocYeuCau) {
      thongBao = `Cần đặt đúng K=${soTramDuocYeuCau} trạm; hiện tại có ${soLuongTram}/${soTramDuocYeuCau}.`;
      ready = false;
    } else if (gioiHanBenhNhan < 1) {
      thongBao = 'Cần có ít nhất một xe cứu thương để tạo kịch bản tai nạn.';
      ready = false;
    } else if (!maTranDaSanSang) {
      thongBao = 'Đang kiểm tra vùng tiếp cận bằng WASM…';
      ready = false;
    } else if (locked) {
      thongBao = THONG_BAO_KHOA_CHINH_SUA_TAI_NAN;
      ready = false;
    } else if (unresolved) {
      thongBao = 'Còn hiện trường cũ chưa giải quyết. Hãy xóa hoặc hoàn tất trước khi random lượt mới.';
      ready = false;
    } else if (soDiemToiDa < 1) {
      thongBao = 'Không còn đoạn đường có thể tiếp cận để đặt tai nạn.';
      ready = false;
    } else if (!Number.isInteger(soLuongDiem) || soLuongDiem < 1 || soLuongDiem > soDiemToiDa) {
      thongBao = `Số vị trí tai nạn phải từ 1 đến ${soDiemToiDa} (các đoạn đường có thể tiếp cận).`;
      ready = false;
    } else if (!Number.isInteger(soBenhNhan) || soBenhNhan < soLuongDiem || soBenhNhan > gioiHanBenhNhan) {
      thongBao = `Tổng người bị nạn phải từ ${soLuongDiem} đến ${gioiHanBenhNhan}, theo số xe hiện có.`;
      ready = false;
    } else {
      thongBao = `Sẵn sàng: ${soLuongDiem} vị trí trên ${candidates} đoạn đường, tổng ${soBenhNhan} người; hệ thống sẽ tự xuất kích.`;
    }

    nut.disabled = !ready;
    nut.title = ready
      ? 'Tạo tai nạn tại các vị trí ngẫu nhiên dọc theo những đoạn đường có thể tiếp cận.'
      : thongBao;
    status.textContent = thongBao;
    status.classList.toggle('ready', ready);
  }

  dongBoDanhSachTaiNanRutGon() {
    const container = document.getElementById('accidentListMini');
    if (!container) return;
    const tongDangHoatDong = this.trangThai.demBenhNhanDangHoatDong();
    const gioiHanBenhNhan = this.trangThai.layGioiHanBenhNhan();
    const daDuHanMuc = tongDangHoatDong >= gioiHanBenhNhan;
    const taiNanBiKhoa = this.trangThai.dangKhoaChinhSuaTaiNan();

    const nhanHanMuc = document.getElementById('accidentQuotaBadge');
    if (nhanHanMuc) {
      nhanHanMuc.textContent = `${tongDangHoatDong}/${gioiHanBenhNhan} người`;
      nhanHanMuc.classList.toggle('quota-full', daDuHanMuc);
    }

    const sig =
      `${tongDangHoatDong}|${taiNanBiKhoa ? 1 : 0}|` +
      this.trangThai.danhSachTaiNan
        .map((a) => `${a.id}:${a.loaiViTri}:${a.tongSoBenhNhan}:${a.soBenhNhanDaCuu}:${a.soBenhNhanDaPhanCong}:${a.trangThai}:${a.nguon || 'manual'}`)
        .join('|');
    if (sig === this._lastAccidentsSig) return;
    this._lastAccidentsSig = sig;

    if (this.trangThai.danhSachTaiNan.length === 0) {
      container.innerHTML = `<div style="font-size:11px;color:var(--text-muted)">Chưa có hiện trường — chọn công cụ A rồi bấm vào giao lộ hoặc đoạn đường.</div>`;
      return;
    }

    const cacThuocTinhKhoa = `disabled title="${THONG_BAO_KHOA_CHINH_SUA_TAI_NAN}"`;
    container.innerHTML = this.trangThai.danhSachTaiNan
      .map((a) => {
        const lbl = a.loaiViTri === 'edge' ? a.label : (this.trangThai.doThi.dinh(a.maDinh)?.label || a.label || a.maDinh);
        const daGiaiQuyet = a.trangThai === TRANG_THAI_TAI_NAN.DA_GIAI_QUYET;
        const biKhoaToiThieu = a.soBenhNhanDaCuu + a.soBenhNhanDaPhanCong;
        const nutGiamBiKhoa = taiNanBiKhoa || (biKhoaToiThieu > 0 && a.tongSoBenhNhan <= biKhoaToiThieu);
        const cacThuocTinhGiam = taiNanBiKhoa
          ? cacThuocTinhKhoa
          : nutGiamBiKhoa ? 'disabled title="Không thể giảm thấp hơn số đã cứu"' : '';
        const cacThuocTinhTang = taiNanBiKhoa
          ? cacThuocTinhKhoa
          : daDuHanMuc
            ? `disabled title="Đã đủ số xe cứu thương hiện có"`
            : 'title="Thêm 1 nạn nhân mới cho lần chọn này"';
        const delAttrs = taiNanBiKhoa ? cacThuocTinhKhoa : 'title="Xóa điểm sự cố này"';
        const nhanDangCho =
          !daGiaiQuyet && a.soBenhNhanDangCho > 0 && this.trangThai.moPhong.dangChay
            ? ` <small style="color:var(--amber)">⏳${a.soBenhNhanDangCho}</small>`
            : '';
        const vanBanTrangThai = daGiaiQuyet
          ? ` <small style="color:var(--emerald)">Xong</small>`
          : a.soBenhNhanDaCuu > 0
          ? ` <small style="color:#fda4af">(+${a.soBenhNhanConLai})</small>`
          : '';
        const nhanNgauNhien = a.nguon === 'random' ? '<small class="random-source-tag">🎲 Random</small>' : '';
        return `
        <div class="entity-item ${daGiaiQuyet ? 'incident-resolved' : ''}">
          <span style="white-space:nowrap">${daGiaiQuyet ? '✅' : '🩹'} <strong>${lbl}</strong>${nhanNgauNhien}${vanBanTrangThai}${nhanDangCho}</span>
          <div class="stepper-group">
            <button class="step-mini-btn" data-acc-dec="${a.id}" ${cacThuocTinhGiam}>−</button>
            <span class="step-val">${daGiaiQuyet ? `${a.soBenhNhanDaCuu}/${a.tongSoBenhNhan}` : `${a.soBenhNhanConLai} ng`}</span>
            <button class="step-mini-btn" data-acc-inc="${a.id}" ${cacThuocTinhTang}>+</button>
            <button class="step-mini-btn" data-acc-del="${a.id}" ${delAttrs}>✕</button>
          </div>
        </div>
      `;
      })
      .join('');

    container.querySelectorAll('[data-acc-dec]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (this.trangThai.dangKhoaChinhSuaTaiNan()) {
          this.cb.hienThongBao(THONG_BAO_KHOA_CHINH_SUA_TAI_NAN, 'warn');
          return;
        }
        const id = btn.dataset.giamTaiNan;
        const acc = this.trangThai.layTaiNanTheoMa(id);
        if (!acc) return;
        if (acc.loaiViTri === 'edge') this.trangThai.datTongBenhNhanTaiNanTrenCanh(id, acc.tongSoBenhNhan - 1, true);
        else this.trangThai.datTaiNan(acc.maDinh, acc.tongSoBenhNhan - 1, true);
        this.cb.khiTrangThaiThayDoi();
      });
    });
    container.querySelectorAll('[data-acc-inc]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (this.trangThai.dangKhoaChinhSuaTaiNan()) {
          this.cb.hienThongBao(THONG_BAO_KHOA_CHINH_SUA_TAI_NAN, 'warn');
          return;
        }
        const id = btn.dataset.tangTaiNan;
        const acc = this.trangThai.layTaiNanTheoMa(id);
        if (!acc) return;
        if (this.trangThai.layHanMucChonConLai() <= 0) {
          this.cb.hienThongBao(`Giới hạn bằng tổng số xe hiện có: ${this.trangThai.layGioiHanBenhNhan()} người.`, 'warn');
          return;
        }
        if (acc.loaiViTri === 'edge') this.trangThai.datTongBenhNhanTaiNanTrenCanh(id, acc.tongSoBenhNhan + 1, true);
        else this.trangThai.datTaiNan(acc.maDinh, acc.tongSoBenhNhan + 1, true);
        this.cb.khiTrangThaiThayDoi();
      });
    });
    container.querySelectorAll('[data-acc-del]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (this.trangThai.dangKhoaChinhSuaTaiNan()) {
          this.cb.hienThongBao(THONG_BAO_KHOA_CHINH_SUA_TAI_NAN, 'warn');
          return;
        }
        const removed = this.trangThai.xoaTaiNan(btn.dataset.xoaTaiNan, true);
        if (!removed) this.cb.hienThongBao('Không thể xóa điểm sự cố này.', 'warn');
        this.cb.khiTrangThaiThayDoi();
      });
    });
  }

}
