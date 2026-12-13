// main.js — Điểm khởi chạy ứng dụng AMBULANCE-SIM, vòng lặp requestAnimationFrame & xử lý sự kiện tương tác

import {
  KICH_THUOC_LUOI_PHU,
  BAN_KINH_GOP,
  BAN_KINH_NGA_BA,
  diemGanNhatTrenDoan,
  batDiemTheoLuoi,
} from './core/geometry.js';
import { khoiTaoLoiCuuThuong } from './adapters/ambulance_wasm.js';
import { capNhatKhungMoPhongMotLuot } from './core/dispatch.js';
import { TrangThaiUngDung, THONG_BAO_KHOA_CHINH_SUA_TAI_NAN } from './state.js';
import { GocNhin } from './canvas/camera.js';
import { CanvasRenderer } from './canvas/renderer.js?v=20261212hcmue-connected-network';
import { ToolbarUI } from './ui/toolbar.js';
import { BangDieuKhien } from './ui/panels.js?v=20261212fleet-patient-limit';

// Hệ số thời gian mô phỏng: 1 giây thực = 0.55 phút mô phỏng ở tốc độ 1x (trực quan, mượt mà)
const SO_PHUT_MO_PHONG_MOI_GIAY_THUC = 0.55;

class UngDungMoPhongCapCuu {
  constructor() {
    this.khungVe = document.getElementById('mapCanvas');
    this.vungHienThi = document.getElementById('mapViewport');
    this.trangThai = new TrangThaiUngDung();

    this.gocNhin = new GocNhin(this.khungVe, () => this.capNhatThongTinPhong());
    this.boVe = new CanvasRenderer(this.khungVe, this.gocNhin);

    const hamPhanHoiGiaoDien = {
      khiTrangThaiThayDoi: () => this.capNhatGiaoDien(),
      datCongCu: (tool) => this.thanhCongCu.datCongCu(tool),
      hienThongBao: (thongBao, type = 'info') => this.hienThongBao(thongBao, type),
      moHopChonBanDoMau: () => this.moHopChonBanDoMau(),
      canKhungTheoCacDinh: () => {
        this.gocNhin.canKhungTheoCacDinh(this.trangThai.doThi.danhSachDinh(), 95);
        this.capNhatThongTinPhong();
      },
    };

    this.thanhCongCu = new ToolbarUI(this.trangThai, hamPhanHoiGiaoDien);
    this.bangDieuKhien = new BangDieuKhien(this.trangThai, this.gocNhin, hamPhanHoiGiaoDien);
    this.ganSuKienChonBanDoMau();

    // Trạng thái thao tác chuột
    this.pointer = {
      dangNhan: false,
      cheDo: 'none', // pan | drag_nodes | marquee | click_candidate
      toaDoManHinhBatDau: { x: 0, y: 0 },
      toaDoManHinhCuoi: { x: 0, y: 0 },
      toaDoTheGioiBatDau: { x: 0, y: 0 },
      daDiChuyen: false,
      daLuuHoanTacKhiKeo: false,
      maDinhDuocCham: -1,
      phimCachDangNhan: false,
    };

    this.ganSuKienKhungVe();
    this.ganPhimTat();
    this.ganSuKienNutPhong();

    // Nạp lõi WASM trước, sau đó mới nạp bản đồ và đặt trạm bằng C++.
    this.thoiGianKhungTruocMs = performance.now();
    this.vongLapMoPhong = this.vongLapMoPhong.bind(this);
    requestAnimationFrame(this.vongLapMoPhong);
    this.khoiDong();
  }

  async khoiDong() {
    try {
      await khoiTaoLoiCuuThuong();
      await this.trangThai.napKichBanMoPhong(false);
      this.gocNhin.canKhungTheoCacDinh(this.trangThai.doThi.danhSachDinh(), 95);
      this.capNhatThongTinPhong();
      this.capNhatGiaoDien();
      await this.napDuLieuHCMUE();
    } catch (loi) {
      this.trangThai.loiThuatToan = loi.message;
      this.capNhatGiaoDien();
    }
  }

  capNhatGiaoDien() {
    this.thanhCongCu.dongBoGiaoDien();
    this.bangDieuKhien.dongBoTatCa();
    this.capNhatNhanDuLieu();
    this.capNhatKieuConTro();
  }

  ganSuKienChonBanDoMau() {
    const hopThoai = document.getElementById('sampleMapDialog');
    if (!hopThoai) return;
    hopThoai.querySelectorAll('[duLieu-sample-map]').forEach((nut) => {
      nut.addEventListener('click', async () => {
        const banDoMau = nut.dataset.banDoMau;
        hopThoai.close();
        if (banDoMau === 'demo') {
          await this.trangThai.napKichBanMoPhong(true);
          this.gocNhin.canKhungTheoCacDinh(this.trangThai.doThi.danhSachDinh(), 95);
          this.capNhatGiaoDien();
          this.hienThongBao('Đã nạp lại bản đồ mô phỏng hiện tại.', 'success');
          return;
        }
        if (banDoMau === 'hcmue') {
          await this.napDuLieuHCMUE();
        }
      });
    });
    hopThoai.querySelector('[duLieu-close-samples]')?.addEventListener('click', () => hopThoai.close());
    hopThoai.addEventListener('click', (event) => {
      if (event.target === hopThoai) hopThoai.close();
    });
  }

  moHopChonBanDoMau() {
    const hopThoai = document.getElementById('sampleMapDialog');
    if (hopThoai?.showModal) hopThoai.showModal();
    else this.hienThongBao('Trình duyệt chưa hỗ trợ cửa sổ chọn dữ liệu mẫu.', 'warn');
  }

  async napDuLieuHCMUE() {
    try {
      // Resolve theo vi tri cua module, khong theo URL cua trang.
      // Cach nay van dung khi Vercel deploy web/ lam Root Directory hoac Output Directory.
      const urlDuLieu = new URL('../data/hcmue_schematic_connected_network.json', import.meta.url);
      const phanHoi = await fetch(urlDuLieu.href, { cache: 'no-store' });
      if (!phanHoi.ok) {
        throw new Error(
          `Không tải được sơ đồ HCMUE (HTTP ${phanHoi.status}) tại ${urlDuLieu.pathname}. ` +
          'Kiểm tra web/data/hcmue_schematic_connected_network.json đã được push lên GitHub và Vercel đang deploy thư mục web.'
        );
      }
      const duLieu = await phanHoi.json();
      if (Number(duLieu.schemaVersion || 0) !== 2 || duLieu.metadata?.mapType !== 'schematic') {
        throw new Error('Sơ đồ HCMUE không đúng phiên bản giản lược.');
      }
      this.trangThai.napKichBanMangDuong(duLieu);
      await this.trangThai.tuDongBoTriTram(2, 2);
      const cacDiemLoTrinh = this.trangThai.doThi.danhSachCanh().flatMap((canh) => canh.geometry || []);
      this.gocNhin.canKhungTheoCacDinh(cacDiemLoTrinh.length > 0 ? cacDiemLoTrinh : this.trangThai.doThi.danhSachDinh(), 70);
      this.capNhatThongTinPhong();
      this.capNhatGiaoDien();
      const thongTinMeta = duLieu.metadata || {};
      this.hienThongBao(`Đã nạp sơ đồ HCMUE: ${this.trangThai.doThi.cacDinh.size} điểm mạng đường, ${this.trangThai.doThi.cacCanh.size} tuyến kết nối.`, 'success');
      if (thongTinMeta.timeModel) this.hienThongBao('Mạng đường hai chiều, được phép rẽ tại mọi nút giao; thời gian là ước tính của đồ án.', 'info');
    } catch (loi) {
      this.hienThongBao(loi.message || 'Không thể nạp dữ liệu quanh HCMUE.', 'error');
    }
  }

  capNhatNhanDuLieu() {
    const nhanBoDuLieu = document.getElementById('mapDatasetBadge');
    const ghiNguonDuLieu = document.getElementById('mapAttribution');
    const laSoDoHCMUE = this.trangThai.duLieuBanDo?.mapType === 'schematic';
    if (nhanBoDuLieu) {
      nhanBoDuLieu.classList.toggle('hidden', !laSoDoHCMUE);
      if (laSoDoHCMUE) nhanBoDuLieu.textContent = `HCMUE · MẠNG ĐƯỜNG KẾT NỐI · ${this.trangThai.doThi.cacDinh.size} NÚT · ${this.trangThai.doThi.cacCanh.size} TUYẾN`;
    }
    if (ghiNguonDuLieu) {
      ghiNguonDuLieu.classList.toggle('hidden', !laSoDoHCMUE);
      if (laSoDoHCMUE) ghiNguonDuLieu.textContent = 'Sơ đồ giản lược từ dữ liệu © OpenStreetMap contributors · ODbL 1.0';
    }
  }

  hienThongBao() {
    // Popup notifications were removed to keep the map unobstructed.
  }

  capNhatThongTinPhong() {
    const phanTu = document.getElementById('lblZoomPct');
    if (phanTu) phanTu.textContent = `${Math.round(this.gocNhin.scale * 100)}%`;
  }

  capNhatKieuConTro() {
    if (this.pointer.phimCachDangNhan || this.pointer.cheDo === 'pan') {
      this.khungVe.style.cursor = 'grabbing';
      return;
    }
    switch (this.trangThai.congCu) {
      case 'add_node':
      case 'add_road':
        this.khungVe.style.cursor = 'crosshair';
        break;
      case 'delete':
        this.khungVe.style.cursor = 'pointer';
        break;
      default:
        this.khungVe.style.cursor = this.trangThai.maDinhDangTro !== -1 ? 'pointer' : 'default';
    }
  }

  layToaDoManHinh(suKien) {
    const rect = this.khungVe.getBoundingClientRect();
    return {
      x: suKien.clientX - rect.left,
      y: suKien.clientY - rect.top,
    };
  }

  kiemTraVaChamDinh(viTriTheGioi) {
    const banKinhVaCham = Math.max(11, 14 / this.gocNhin.scale);
    return this.trangThai.doThi.timDinhGan(viTriTheGioi, banKinhVaCham);
  }

  kiemTraVaChamCanh(viTriTheGioi) {
    const khoangCachToiDa = Math.max(6, 9 / this.gocNhin.scale);
    let maTotNhat = -1;
    let khoangCachTotNhat = khoangCachToiDa;
    for (const e of this.trangThai.doThi.cacCanh.values()) {
      const danhSachDiem = Array.isArray(e.geometry) && e.geometry.length >= 2
        ? e.geometry
        : [this.trangThai.doThi.dinh(e.u), this.trangThai.doThi.dinh(e.v)];
      for (let i = 1; i < danhSachDiem.length; i++) {
        const diemGanNhat = diemGanNhatTrenDoan(danhSachDiem[i - 1], danhSachDiem[i], viTriTheGioi);
        if (diemGanNhat.dist <= khoangCachTotNhat) {
          khoangCachTotNhat = diemGanNhat.dist;
          maTotNhat = e.id;
        }
      }
    }
    return maTotNhat;
  }

  ganSuKienNutPhong() {
    document.getElementById('btnZoomIn')?.addEventListener('click', () => {
      this.gocNhin.phongToTaiViTri(this.gocNhin.chieuRongVungHienThi * 0.5, this.gocNhin.chieuCaoVungHienThi * 0.5, 1.22);
      this.capNhatThongTinPhong();
    });
    document.getElementById('btnZoomOut')?.addEventListener('click', () => {
      this.gocNhin.phongToTaiViTri(this.gocNhin.chieuRongVungHienThi * 0.5, this.gocNhin.chieuCaoVungHienThi * 0.5, 1 / 1.22);
      this.capNhatThongTinPhong();
    });
  }

  ganSuKienKhungVe() {
    this.khungVe.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      if (this.trangThai.congCu === 'add_road' && this.trangThai.maDinhBatDauDuong !== -1) {
        this.trangThai.maDinhBatDauDuong = -1;
        this.capNhatGiaoDien();
      }
    });

    this.khungVe.addEventListener(
      'wheel',
      (suKien) => {
        suKien.preventDefault();
        const toaDoManHinh = this.layToaDoManHinh(suKien);
        const factor = suKien.deltaY < 0 ? 1.12 : 1 / 1.12;
        this.gocNhin.phongToTaiViTri(toaDoManHinh.x, toaDoManHinh.y, factor);
        this.capNhatThongTinPhong();
      },
      { passive: false }
    );

    this.khungVe.addEventListener('pointerenter', () => {
      this.trangThai.conTroTrongKhungVe = true;
    });

    this.khungVe.addEventListener('pointerleave', () => {
      this.trangThai.conTroTrongKhungVe = false;
      this.trangThai.maDinhDangTro = -1;
      this.trangThai.maCanhDangTro = -1;
    });

    this.khungVe.addEventListener('pointerdown', (suKien) => {
      const toaDoManHinh = this.layToaDoManHinh(suKien);
      const wrld = this.gocNhin.doiToaDoManHinhSangTheGioi(toaDoManHinh.x, toaDoManHinh.y);

      this.pointer.dangNhan = true;
      this.pointer.toaDoManHinhBatDau = { ...toaDoManHinh };
      this.pointer.toaDoManHinhCuoi = { ...toaDoManHinh };
      this.pointer.toaDoTheGioiBatDau = { ...wrld };
      this.pointer.daDiChuyen = false;
      this.pointer.daLuuHoanTacKhiKeo = false;
      this.khungVe.setPointerCapture?.(suKien.pointerId);

      // Chuột phải, chuột giữa, hoặc Space + Chuột trái => Pan camera
      if (suKien.button === 2 || suKien.button === 1 || this.pointer.phimCachDangNhan) {
        this.pointer.cheDo = 'pan';
        this.capNhatKieuConTro();
        return;
      }

      if (suKien.button !== 0) return;

      const dinhVaCham = this.kiemTraVaChamDinh(wrld);
      this.pointer.maDinhDuocCham = dinhVaCham;

      if (this.trangThai.congCu === 'select') {
        if (suKien.shiftKey && dinhVaCham === -1) {
          // Shift + Kéo chuột trên vùng trống -> Khung quét chọn nhiều điểm
          this.pointer.cheDo = 'marquee';
          this.trangThai.vungChonKeo = { x1: wrld.x, y1: wrld.y, x2: wrld.x, y2: wrld.y };
          return;
        }

        if (dinhVaCham !== -1) {
          this.trangThai.maCanhDangChon = -1;
          if (suKien.shiftKey) {
            if (this.trangThai.dsMaDinhDangChon.has(dinhVaCham)) {
              this.trangThai.dsMaDinhDangChon.delete(dinhVaCham);
            } else {
              this.trangThai.dsMaDinhDangChon.add(dinhVaCham);
            }
          } else if (!this.trangThai.dsMaDinhDangChon.has(dinhVaCham)) {
            this.trangThai.dsMaDinhDangChon.clear();
            this.trangThai.dsMaDinhDangChon.add(dinhVaCham);
          }
          this.pointer.cheDo = this.trangThai.doThiChiDoc ? 'none' : 'drag_nodes';
          this.capNhatGiaoDien();
          return;
        }

        // Bấm trực tiếp lên đoạn đường ở chế độ Chọn -> Mở thẻ đặt tên đường / đổi cấp đường
        const canhVaCham = this.kiemTraVaChamCanh(wrld);
        if (canhVaCham !== -1) {
          this.trangThai.dsMaDinhDangChon.clear();
          this.trangThai.maCanhDangChon = canhVaCham;
          this.pointer.cheDo = 'edge_select';
          this.capNhatGiaoDien();
          return;
        }

        if (this.trangThai.maCanhDangChon !== -1) {
          this.trangThai.maCanhDangChon = -1;
          this.capNhatGiaoDien();
        }

        // Bấm vùng trống ở chế độ Chọn thì kéo khung nhìn.
        this.pointer.cheDo = 'pan';
        return;
      }

      this.pointer.cheDo = 'click_candidate';
    });

    this.khungVe.addEventListener('pointermove', (suKien) => {
      const toaDoManHinh = this.layToaDoManHinh(suKien);
      const wrld = this.gocNhin.doiToaDoManHinhSangTheGioi(toaDoManHinh.x, toaDoManHinh.y);

      this.trangThai.viTriConTroTheGioi = wrld;
      this.trangThai.conTroTrongKhungVe = true;

      const phanTuToaDo = document.getElementById('lblCursorXY');
      if (phanTuToaDo) {
        phanTuToaDo.textContent = `X: ${Math.round(wrld.x)} · Y: ${Math.round(wrld.y)}`;
      }

      if (!this.pointer.dangNhan) {
        this.trangThai.maDinhDangTro = this.kiemTraVaChamDinh(wrld);
        this.trangThai.maCanhDangTro = this.trangThai.maDinhDangTro === -1 ? this.kiemTraVaChamCanh(wrld) : -1;
        this.capNhatKieuConTro();
        return;
      }

      const dxScr = toaDoManHinh.x - this.pointer.toaDoManHinhCuoi.x;
      const dyScr = toaDoManHinh.y - this.pointer.toaDoManHinhCuoi.y;
      if (Math.hypot(toaDoManHinh.x - this.pointer.toaDoManHinhBatDau.x, toaDoManHinh.y - this.pointer.toaDoManHinhBatDau.y) > 4) {
        this.pointer.daDiChuyen = true;
      }

      if (this.pointer.cheDo === 'pan') {
        this.gocNhin.dichChuyenManHinh(dxScr, dyScr);
      } else if (this.pointer.cheDo === 'drag_nodes' && this.pointer.daDiChuyen) {
        if (!this.pointer.daLuuHoanTacKhiKeo) {
          this.trangThai.luuLichSuHoanTac();
          this.pointer.daLuuHoanTacKhiKeo = true;
        }
        const dwx = dxScr / this.gocNhin.scale;
        const dwy = dyScr / this.gocNhin.scale;
        for (const nid of this.trangThai.dsMaDinhDangChon) {
          const n = this.trangThai.doThi.dinh(nid);
          if (!n) continue;
          let nx = n.x + dwx;
          let ny = n.y + dwy;
          if (this.trangThai.batLuoi && this.trangThai.dsMaDinhDangChon.size === 1) {
            const snapped = batDiemTheoLuoi(nx, ny, KICH_THUOC_LUOI_PHU);
            nx = snapped.x;
            ny = snapped.y;
          }
          this.trangThai.doThi.diChuyenDinh(nid, nx, ny, true);
        }
        this.trangThai.taoLaiDoiXe();
        this.trangThai.huyHieuLucPhanTich();
        this.thanhCongCu.dongBoGiaoDien();
      } else if (this.pointer.cheDo === 'marquee' && this.trangThai.vungChonKeo) {
        this.trangThai.vungChonKeo.x2 = wrld.x;
        this.trangThai.vungChonKeo.y2 = wrld.y;
      }

      this.pointer.toaDoManHinhCuoi = { ...toaDoManHinh };
    });

    this.khungVe.addEventListener('pointerup', (suKien) => {
      if (!this.pointer.dangNhan) return;
      const toaDoManHinh = this.layToaDoManHinh(suKien);
      const wrld = this.gocNhin.doiToaDoManHinhSangTheGioi(toaDoManHinh.x, toaDoManHinh.y);

      if (this.pointer.cheDo === 'marquee' && this.trangThai.vungChonKeo) {
        const vungChon = this.trangThai.vungChonKeo;
        const minX = Math.min(vungChon.x1, vungChon.x2);
        const maxX = Math.max(vungChon.x1, vungChon.x2);
        const minY = Math.min(vungChon.y1, vungChon.y2);
        const maxY = Math.max(vungChon.y1, vungChon.y2);
        for (const n of this.trangThai.doThi.cacDinh.values()) {
          if (n.x >= minX && n.x <= maxX && n.y >= minY && n.y <= maxY) {
            this.trangThai.dsMaDinhDangChon.add(n.id);
          }
        }
        this.trangThai.vungChonKeo = null;
        this.capNhatGiaoDien();
      } else if (!this.pointer.daDiChuyen && suKien.button === 0) {
        this.xuLyClickKhungVe(wrld, suKien);
      } else if (this.pointer.cheDo === 'drag_nodes' && this.pointer.daDiChuyen) {
        this.capNhatGiaoDien();
      }

      this.pointer.dangNhan = false;
      this.pointer.cheDo = 'none';
      this.capNhatKieuConTro();
    });
  }

  xuLyClickKhungVe(viTriTheGioi, suKien) {
    const st = this.trangThai;
    const dinhVaCham = this.kiemTraVaChamDinh(viTriTheGioi);
    const canhVaCham = dinhVaCham === -1 ? this.kiemTraVaChamCanh(viTriTheGioi) : -1;

    // 1) Chọn / Di chuyển (V)
    if (st.tool === 'select') {
      if (dinhVaCham === -1 && !suKien.shiftKey) {
        st.dsMaDinhDangChon.clear();
        this.capNhatGiaoDien();
      }
      return;
    }

    // 2) Thêm điểm (N)
    if (st.tool === 'add_node') {
      let pos = { ...viTriTheGioi };
      if (st.batLuoi) pos = batDiemTheoLuoi(pos.x, pos.y, KICH_THUOC_LUOI_PHU);
      const res = st.taoDinhTuongTac(pos.x, pos.y);
      st.dsMaDinhDangChon.clear();
      st.dsMaDinhDangChon.add(res.maDinh);
      const dinh = st.doThi.dinh(res.maDinh);
      if (res.daBatVaoCanh) {
        this.hienThongBao(`✂️ Đã tự động tách cạnh tạo ngã ba ${dinh.label}`, 'success');
      } else if (!res.created) {
        this.hienThongBao(`Đã chọn đỉnh ${dinh.label} gần vị trí bấm (≤${BAN_KINH_GOP}px)`, 'info');
      }
      this.capNhatGiaoDien();
      return;
    }

    // 3) Đặt / Gỡ Trạm cứu thương (S)
    if (st.tool === 'station') {
      if (dinhVaCham === -1) {
        this.hienThongBao('Hãy bấm trực tiếp lên một đỉnh giao lộ để đặt hoặc gỡ Trạm', 'warn');
        return;
      }
      const res = st.batTatTram(dinhVaCham, 2);
      const lbl = st.doThi.dinh(dinhVaCham)?.label;
      if (res?.added) {
        this.hienThongBao(`🏥 Đã đặt Trạm S${res.tram.number} tại đỉnh ${lbl}`, 'success');
      } else {
        this.hienThongBao(`Đã gỡ Trạm cứu thương khỏi đỉnh ${lbl}`, 'info');
      }
      this.capNhatGiaoDien();
      return;
    }

    // 4) Tai nan co the dat tai dinh giao lo hoac bat ky vi tri nao tren than duong.
    if (st.tool === 'accident') {
      // Danh sách tai nạn là dữ liệu vào cố định của phiên Demo đang chạy.
      if (st.dangKhoaChinhSuaTaiNan()) {
        this.hienThongBao(THONG_BAO_KHOA_CHINH_SUA_TAI_NAN, 'warn');
        return;
      }
      if (st.layHanMucChonConLai() <= 0) {
        this.hienThongBao(
          `Giới hạn bằng tổng số xe hiện có: ${st.layGioiHanBenhNhan()} người mỗi lượt.`,
          'warn'
        );
        return;
      }

      try {
        if (dinhVaCham !== -1) {
          if (!st.moPhong.dangChay) st.luuTruVaXoaTaiNanDaGiaiQuyet();
          const existing = st.layTaiNan(dinhVaCham);
          const soLuongTiepTheo = existing ? existing.tongSoBenhNhan + 1 : 1;
          const updated = st.datTaiNan(dinhVaCham, soLuongTiepTheo, true);
          const label = st.doThi.dinh(dinhVaCham)?.label || `Đỉnh ${dinhVaCham}`;
          if (updated) this.hienThongBao(`Đã ghi nhận tai nạn tại giao lộ ${label}: ${updated.tongSoBenhNhan} người.`, 'warn');
        } else if (canhVaCham !== -1) {
          const taiNan = st.themTaiNanTrenCanh(canhVaCham, viTriTheGioi, 1, true);
          this.hienThongBao(`Đã ghi nhận tai nạn ${taiNan.label}: ${taiNan.tongSoBenhNhan} người.`, 'warn');
        } else {
          this.hienThongBao('Hãy bấm vào một giao lộ hoặc trực tiếp lên đoạn đường để đặt tai nạn.', 'info');
          return;
        }
      } catch (err) {
        this.hienThongBao(err.message || 'Không thể đặt vị trí tai nạn.', 'error');
      }
      this.capNhatGiaoDien();
      return;
    }

    // 5) Chọn 2 điểm A -> B tìm đường ngắn nhất Dijkstra (P)
    if (st.tool === 'shortest_path') {
      if (dinhVaCham === -1) {
        this.hienThongBao('Hãy bấm chọn một đỉnh trên đồ thị', 'warn');
        return;
      }
      if (st.truyVanDuongDi.maDinhNguon === -1 || (st.truyVanDuongDi.maDinhNguon !== -1 && st.truyVanDuongDi.maDinhDich !== -1)) {
        st.truyVanDuongDi.maDinhNguon = dinhVaCham;
        st.truyVanDuongDi.maDinhDich = -1;
        st.truyVanDuongDi.result = null;
      } else if (dinhVaCham !== st.truyVanDuongDi.maDinhNguon) {
        st.truyVanDuongDi.maDinhDich = dinhVaCham;
        st.truyVanDuongDi.result = null;
        st.truyVanDuongDiNganNhat(st.truyVanDuongDi.maDinhNguon, dinhVaCham)
          .then((result) => {
            if (result.reachable) {
              this.hienThongBao(
                `🧭 Đường nhanh nhất (WASM): ${result.lengthKm.toFixed(2)} km · ${result.timeMin.toFixed(2)} phút`,
                'success'
              );
            } else {
              this.hienThongBao('Hai đỉnh không liên thông!', 'error');
            }
            this.capNhatGiaoDien();
          })
          .catch((loi) => {
            this.hienThongBao(loi.message, 'error');
            this.capNhatGiaoDien();
          });
      }
      this.capNhatGiaoDien();
      return;
    }

    // 6) Nối đường phẳng (E) — hỗ trợ bấm đỉnh có sẵn, tách ngã ba <= 10px hoặc tạo đỉnh mới
    if (st.tool === 'add_road') {
      let maDinhDaGiaiQuyet = dinhVaCham;
      if (maDinhDaGiaiQuyet === -1) {
        let pos = { ...viTriTheGioi };
        if (st.batLuoi) pos = batDiemTheoLuoi(pos.x, pos.y, KICH_THUOC_LUOI_PHU);
        const dinhBatVao = st.taoDinhTuongTac(pos.x, pos.y);
        maDinhDaGiaiQuyet = dinhBatVao.maDinh;
      }

      if (st.maDinhBatDauDuong === -1 || !st.doThi.coDinh(st.maDinhBatDauDuong)) {
        st.maDinhBatDauDuong = maDinhDaGiaiQuyet;
        this.capNhatGiaoDien();
        return;
      }

      if (maDinhDaGiaiQuyet === st.maDinhBatDauDuong) return;

      const conn = st.noiCacDinhTuongTac(st.maDinhBatDauDuong, maDinhDaGiaiQuyet);
      if (!conn.ok) {
        this.hienThongBao(conn.loi, 'error');
      } else {
        const soLuongDaTao = conn.result.cacDinhDaTao.length;
        const soLuongDaGop = conn.result.cacDinhDaGop.length;
        if (soLuongDaTao > 0 || soLuongDaGop > 0) {
          this.hienThongBao(
            `✂️ Đã tự tách/gộp phẳng (${soLuongDaTao} giao lộ mới, ${soLuongDaGop} điểm gộp ≤12px)`,
            'success'
          );
        }
        st.maDinhBatDauDuong = st.cheDoNoiTiep ? maDinhDaGiaiQuyet : -1;
      }
      this.capNhatGiaoDien();
      return;
    }

    // 7) Xóa (X)
    if (st.tool === 'delete') {
      if (dinhVaCham !== -1) {
        const lbl = st.doThi.dinh(dinhVaCham)?.label;
        st.xoaDinhTheoMa(dinhVaCham, true);
        this.hienThongBao(`🗑️ Đã xóa đỉnh ${lbl}`, 'info');
        this.capNhatGiaoDien();
      } else if (canhVaCham !== -1) {
        st.xoaCanhTheoMa(canhVaCham);
        this.hienThongBao('🗑️ Đã xóa đoạn đường', 'info');
        this.capNhatGiaoDien();
      }
    }
  }

  ganPhimTat() {
    window.addEventListener('keydown', (suKien) => {
      if (suKien.code === 'Space' && !this.laONhapLieu(suKien.target)) {
        this.pointer.phimCachDangNhan = true;
        this.capNhatKieuConTro();
      }

      // Hủy thao tác đang thực hiện khi nhấn Escape.
      if (suKien.key === 'Escape') {
        if (this.trangThai.maDinhBatDauDuong !== -1) {
          this.trangThai.maDinhBatDauDuong = -1;
          this.capNhatGiaoDien();
          return;
        }
        if (this.trangThai.dsMaDinhDangChon.size > 0 || this.trangThai.maCanhDangChon !== -1) {
          this.trangThai.dsMaDinhDangChon.clear();
          this.trangThai.maCanhDangChon = -1;
          this.capNhatGiaoDien();
        }
        return;
      }

      if (this.laONhapLieu(suKien.target)) return;

      // Hoàn tác Ctrl+Z / Cmd+Z (khóa khi xe đang chạy)
      if ((suKien.ctrlKey || suKien.metaKey) && suKien.key.toLowerCase() === 'z') {
        suKien.preventDefault();
        if (this.trangThai.doThiDangKhoa()) {
          this.hienThongBao('🔒 Đang chạy cứu hộ — không thể hoàn tác chỉnh sửa bản đồ', 'warn');
          return;
        }
        if (this.trangThai.hoanTac()) {
          this.hienThongBao('↩ Đã hoàn tác (Ctrl+Z)', 'info');
          this.capNhatGiaoDien();
        }
        return;
      }

      if (suKien.ctrlKey || suKien.metaKey || suKien.altKey) return;

      const k = suKien.key.toLowerCase();
      if (k === 'v') this.thanhCongCu.datCongCu('select');
      else if (k === 'n') this.thanhCongCu.datCongCu('add_node');
      else if (k === 's') this.thanhCongCu.datCongCu('station');
      else if (k === 'a') this.thanhCongCu.datCongCu('accident');
      else if (k === 'e') this.thanhCongCu.datCongCu('add_road');
      else if (k === 'x') this.thanhCongCu.datCongCu('delete');
      else if (k === 'f') {
        this.gocNhin.canKhungTheoCacDinh(this.trangThai.doThi.danhSachDinh(), 95);
        this.capNhatThongTinPhong();
      } else if (suKien.key === 'Delete' || suKien.key === 'Backspace') {
        if (this.trangThai.doThiDangKhoa()) return;
        if (this.trangThai.dsMaDinhDangChon.size > 0) {
          const n = this.trangThai.xoaCacDinhDangChon();
          this.hienThongBao(`🗑️ Đã xóa ${n} đỉnh đã chọn`, 'info');
          this.capNhatGiaoDien();
        }
      }
    });

    window.addEventListener('keyup', (suKien) => {
      if (suKien.code === 'Space') {
        this.pointer.phimCachDangNhan = false;
        this.capNhatKieuConTro();
      }
    });
  }

  laONhapLieu(phanTu) {
    if (!phanTu) return false;
    const tag = phanTu.tenThe?.toLowerCase();
    return tag === 'input' || tag === 'textarea' || tag === 'select' || phanTu.isContentEditable;
  }

  vongLapMoPhong(nowMs) {
    const thoiGianGiay = Math.min(0.08, Math.max(0, (nowMs - this.thoiGianKhungTruocMs) / 1000));
    this.thoiGianKhungTruocMs = nowMs;

    if (this.trangThai.moPhong.dangChay && !this.trangThai.moPhong.tamDung) {
      const buocThoiGianMoPhongPhut = thoiGianGiay * SO_PHUT_MO_PHONG_MOI_GIAY_THUC * this.trangThai.heSoTocDo;
      const events = capNhatKhungMoPhongMotLuot(buocThoiGianMoPhongPhut, this.trangThai);

      if (events.length > 0) {
        for (const suKien of events) {
          let cat = 'info';
          if (suKien.type === 'vehicle_arrived' || suKien.type === 'patient_loaded') {
            cat = 'dispatch';
          } else if (suKien.type === 'rescue_complete') {
            cat = 'success';
            this.hienThongBao(suKien.thongBao, 'success');
          } else if (suKien.type === 'mission_complete') {
            cat = 'success';
            this.hienThongBao(suKien.thongBao, 'success');
          }
          this.trangThai.themNhatKy(suKien.thongBao, cat);
        }
        this.capNhatGiaoDien();
      } else {
        // Cập nhật đồng hồ giải cứu: dừng ngay khi nạn nhân cuối cùng được đưa tới bệnh viện
        this.bangDieuKhien.dongBoChiSoHieuQua();
      }
    }

    this.boVe.veKhungHinh(this.trangThai, nowMs);
    requestAnimationFrame(this.vongLapMoPhong);
  }
}

window.addEventListener('DOMContentLoaded', () => {
  window.ungDungCuuThuong = new UngDungMoPhongCapCuu();
});
