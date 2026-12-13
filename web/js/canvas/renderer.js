// renderer.js — Bộ dựng hình Canvas 2D: lưới tọa độ, đồ thị phẳng, lộ trình RTB và hoạt ảnh xe cứu thương

import {
  KICH_THUOC_LUOI_PHU,
  KICH_THUOC_LUOI_CHINH,
  BAN_KINH_GOP,
  BAN_KINH_NGA_BA,
  layThongSoLoaiDuong,
  batDiemTheoLuoi,
} from '../core/geometry.js';
import { timCanhGan, xemTruocChenDuongPhang } from '../core/planar_insert.js';
import { GIAI_DOAN_XE, TRANG_THAI_TAI_NAN } from '../core/dispatch.js';

const BANG_MAU_TRAM = [
  '#2563eb',
  '#0891b2',
  '#7c3aed',
  '#d97706',
  '#64748b',
];

function layCacDiemTrenCanh(canh, doThi) {
  if (Array.isArray(canh.geometry) && canh.geometry.length >= 2) return canh.geometry;
  const a = doThi.dinh(canh.u);
  const b = doThi.dinh(canh.v);
  return a && b ? [a, b] : [];
}

function diemGiuaDuongGhep(danhSachDiem) {
  if (!danhSachDiem || danhSachDiem.length < 2) return null;
  const lengths = [];
  let tong = 0;
  for (let i = 1; i < danhSachDiem.length; i++) {
    const length = Math.hypot(danhSachDiem[i].x - danhSachDiem[i - 1].x, danhSachDiem[i].y - danhSachDiem[i - 1].y);
    lengths.push(length);
    tong += length;
  }
  if (tong <= 1e-9) return { ...danhSachDiem[0], gocNghieng: 0 };
  let dich = tong * 0.5;
  for (let i = 0; i < lengths.length; i++) {
    const length = lengths[i];
    if (dich <= length || i === lengths.length - 1) {
      const t = length > 1e-9 ? dich / length : 0;
      const a = danhSachDiem[i];
      const b = danhSachDiem[i + 1];
      let gocNghieng = Math.atan2(b.y - a.y, b.x - a.x);
      if (gocNghieng > Math.PI * 0.5 || gocNghieng < -Math.PI * 0.5) gocNghieng += Math.PI;
      return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, gocNghieng };
    }
    dich -= length;
  }
  return null;
}

function veDuongGhep(nguCanhVe, danhSachDiem) {
  if (!danhSachDiem || danhSachDiem.length < 2) return false;
  nguCanhVe.moveTo(danhSachDiem[0].x, danhSachDiem[0].y);
  for (let i = 1; i < danhSachDiem.length; i++) nguCanhVe.lineTo(danhSachDiem[i].x, danhSachDiem[i].y);
  return true;
}

function layMauNhanTheoGiaoDien(mauChu, mauNen, mauVien) {
  const giaoDienToi = document.documentElement.dataset.theme === 'dark';
  const nenDaChuanHoa = String(mauNen || '').replace(/\s+/g, '').toLowerCase();
  const laNenSang = nenDaChuanHoa === '#fff' ||
    nenDaChuanHoa === '#ffffff' ||
    nenDaChuanHoa.startsWith('rgba(255,255,255,');

  if (!giaoDienToi || !laNenSang) {
    return { mauChu, mauNen, mauVien };
  }

  return {
    mauChu: '#e6edf7',
    mauNen: 'rgba(23, 35, 56, 0.97)',
    mauVien: 'rgba(91, 116, 146, 0.88)',
  };
}

export class CanvasRenderer {
  constructor(khungVe, gocNhin) {
    this.khungVe = khungVe;
    this.nguCanhVe = khungVe.getContext('2d');
    this.gocNhin = gocNhin;
  }

  veKhungHinh(trangThai, nowMs = performance.now()) {
    const nguCanhVe = this.nguCanhVe;
    const gocNhin = this.gocNhin;
    const dpr = gocNhin.dpr;

    nguCanhVe.save();
    nguCanhVe.setTransform(dpr, 0, 0, dpr, 0, 0);

    const giaoDienToi = document.documentElement.dataset.theme === 'dark';
    nguCanhVe.fillStyle = giaoDienToi ? '#101827' : '#f3f5f7';
    nguCanhVe.fillRect(0, 0, gocNhin.chieuRongVungHienThi, gocNhin.chieuCaoVungHienThi);

    // Áp ma trận Camera cho các lớp tương tác/thuật toán.
    nguCanhVe.save();
    nguCanhVe.translate(gocNhin.offsetX, gocNhin.offsetY);
    nguCanhVe.scale(gocNhin.scale, gocNhin.scale);

    this.veLuoiToanKhung(nguCanhVe, gocNhin);
    if (trangThai.duLieuBanDo?.mapType === 'schematic') {
      // Sơ đồ HCMUE dùng nhà giản lược dọc hai bên đường; không vẽ face bằng dây cung thẳng.
      this.veToaNhaVenDuong(nguCanhVe, trangThai);
    } else {
      // Bản đồ mẫu vẫn dùng các miền khép kín để minh họa block phố.
      this.veCacMatKhep(nguCanhVe, trangThai);
    }
    if (trangThai.duLieuBanDo?.centerWorld) {
      this.veTamDuLieu(nguCanhVe, trangThai);
    }

    // 4b) Vùng phục vụ của các trạm (nếu bật, dùng màu xanh dương/tím rất nhạt)
    if (trangThai.hienVungVoronoi && trangThai.ketQuaDatTram && trangThai.danhSachTram.length > 0) {
      this.veVungVoronoi(nguCanhVe, trangThai);
    }

    // 5) Các tuyến đường trong sơ đồ, kèm nhãn tên và thời gian di chuyển
    this.veCacCanh(nguCanhVe, gocNhin, trangThai);

    // 6) Đường đi ngắn nhất A -> B (Dijkstra)
    if (trangThai.truyVanDuongDi.result && trangThai.truyVanDuongDi.result.reachable) {
      this.veNoiBatDuongDiNganNhat(nguCanhVe, gocNhin, trangThai.truyVanDuongDi.result, nowMs);
    }

    // 7) Tuyến điều phối và tuyến xe quay về trạm (nét đứt có hướng)
    this.veLoTrinhXeDangHoatDong(nguCanhVe, gocNhin, trangThai, nowMs);

    // 8) Xem trước thao tác chuột (Tách ngã ba <= 10px, Nối đường + Điểm cắt dự kiến)
    this.veXemTruocTuongTac(nguCanhVe, gocNhin, trangThai, nowMs);

    // 9) Đỉnh giao lộ, Trạm cứu thương & Điểm bị thương
    this.veCacDinh(nguCanhVe, gocNhin, trangThai, nowMs);
    this.veTaiNanTrenCanh(nguCanhVe, gocNhin, trangThai, nowMs);

    // 10) Hiệu ứng vòng sáng vàng thông báo tự tách / gộp giao điểm phẳng
    this.veCacVongNoiBat(nguCanhVe, gocNhin, trangThai, nowMs);

    // 11) Đội xe cứu thương chuyển động thời gian thực
    this.veDoiXe(nguCanhVe, gocNhin, trangThai, nowMs);

    // 12) Khung quét chọn nhiều điểm (Shift + Kéo chuột)
    if (trangThai.vungChonKeo) {
      this.veVungChon(nguCanhVe, gocNhin, trangThai.vungChonKeo);
    }

    nguCanhVe.khoiPhucDuLieu();

    // 13) Thanh thước tọa độ gọn nhẹ sát mép trên & trái khung nhìn + Tooltip cạnh
    this.veThuocCanhManHinh(nguCanhVe, gocNhin);
    if (trangThai.maCanhDangTro !== -1 && trangThai.congCu !== 'add_road') {
      this.veThongTinCanhDangTro(nguCanhVe, gocNhin, trangThai);
    }

    nguCanhVe.khoiPhucDuLieu();
  }

  veLuoiToanKhung(nguCanhVe, gocNhin) {
    const b = gocNhin.layGioiHanTheGioi();
    const tiLeNghich = 1 / gocNhin.scale;

    // Lưới phụ 25px (ẩn tự động nếu zoom quá nhỏ < 0.38 để không rối mắt)
    if (gocNhin.scale >= 0.38) {
      const xLuoiPhuBatDau = Math.floor(b.bienTraiTheGioi / KICH_THUOC_LUOI_PHU) * KICH_THUOC_LUOI_PHU;
      const xCuoiLuoiPhu = Math.ceil(b.bienPhaiTheGioi / KICH_THUOC_LUOI_PHU) * KICH_THUOC_LUOI_PHU;
      const yLuoiPhuBatDau = Math.floor(b.bienTrenTheGioi / KICH_THUOC_LUOI_PHU) * KICH_THUOC_LUOI_PHU;
      const yCuoiLuoiPhu = Math.ceil(b.bienDuoiTheGioi / KICH_THUOC_LUOI_PHU) * KICH_THUOC_LUOI_PHU;

      const doMoLuoiPhu = Math.min(0.20, (gocNhin.scale - 0.32) * 0.28);
      nguCanhVe.beginPath();
      nguCanhVe.strokeStyle = document.documentElement.dataset.theme === 'dark'
        ? `rgba(148, 163, 184, ${(doMoLuoiPhu * 0.85).toFixed(3)})`
        : `rgba(148, 163, 184, ${doMoLuoiPhu.toFixed(3)})`;
      nguCanhVe.lineWidth = tiLeNghich;

      for (let x = xLuoiPhuBatDau; x <= xCuoiLuoiPhu; x += KICH_THUOC_LUOI_PHU) {
        if (x % KICH_THUOC_LUOI_CHINH === 0) continue;
        nguCanhVe.moveTo(x, b.bienTrenTheGioi);
        nguCanhVe.lineTo(x, b.bienDuoiTheGioi);
      }
      for (let y = yLuoiPhuBatDau; y <= yCuoiLuoiPhu; y += KICH_THUOC_LUOI_PHU) {
        if (y % KICH_THUOC_LUOI_CHINH === 0) continue;
        nguCanhVe.moveTo(b.bienTraiTheGioi, y);
        nguCanhVe.lineTo(b.bienPhaiTheGioi, y);
      }
      nguCanhVe.stroke();
    }

    // Lưới chính 100px luôn phủ kín 100% ở mọi mức zoom
    const buocLuoiChinh = gocNhin.scale < 0.3 ? KICH_THUOC_LUOI_CHINH * 2 : KICH_THUOC_LUOI_CHINH;
    const xLuoiChinhBatDau = Math.floor(b.bienTraiTheGioi / buocLuoiChinh) * buocLuoiChinh;
    const xCuoiLuoiChinh = Math.ceil(b.bienPhaiTheGioi / buocLuoiChinh) * buocLuoiChinh;
    const yLuoiChinhBatDau = Math.floor(b.bienTrenTheGioi / buocLuoiChinh) * buocLuoiChinh;
    const yCuoiLuoiChinh = Math.ceil(b.bienDuoiTheGioi / buocLuoiChinh) * buocLuoiChinh;

    nguCanhVe.beginPath();
    nguCanhVe.strokeStyle = document.documentElement.dataset.theme === 'dark'
      ? 'rgba(148, 163, 184, 0.13)'
      : 'rgba(148, 163, 184, 0.22)';
    nguCanhVe.lineWidth = 1.15 * tiLeNghich;
    for (let x = xLuoiChinhBatDau; x <= xCuoiLuoiChinh; x += buocLuoiChinh) {
      nguCanhVe.moveTo(x, b.bienTrenTheGioi);
      nguCanhVe.lineTo(x, b.bienDuoiTheGioi);
    }
    for (let y = yLuoiChinhBatDau; y <= yCuoiLuoiChinh; y += buocLuoiChinh) {
      nguCanhVe.moveTo(b.bienTraiTheGioi, y);
      nguCanhVe.lineTo(b.bienPhaiTheGioi, y);
    }
    nguCanhVe.stroke();

    // Trục gốc (0, 0) nhẹ nhàng để định hướng không gian
    if (b.bienTraiTheGioi <= 0 && b.bienPhaiTheGioi >= 0) {
      nguCanhVe.beginPath();
      nguCanhVe.strokeStyle = document.documentElement.dataset.theme === 'dark'
        ? 'rgba(148, 163, 184, 0.18)'
        : 'rgba(100, 116, 139, 0.12)';
      nguCanhVe.lineWidth = 1.4 * tiLeNghich;
      nguCanhVe.moveTo(0, b.bienTrenTheGioi);
      nguCanhVe.lineTo(0, b.bienDuoiTheGioi);
      nguCanhVe.stroke();
    }
    if (b.bienTrenTheGioi <= 0 && b.bienDuoiTheGioi >= 0) {
      nguCanhVe.beginPath();
      nguCanhVe.strokeStyle = document.documentElement.dataset.theme === 'dark'
        ? 'rgba(148, 163, 184, 0.18)'
        : 'rgba(100, 116, 139, 0.12)';
      nguCanhVe.lineWidth = 1.4 * tiLeNghich;
      nguCanhVe.moveTo(b.bienTraiTheGioi, 0);
      nguCanhVe.lineTo(b.bienPhaiTheGioi, 0);
      nguCanhVe.stroke();
    }
  }

  veThuocCanhManHinh(nguCanhVe, gocNhin) {
    const b = gocNhin.layGioiHanTheGioi();
    const step = gocNhin.scale < 0.45 ? 200 : 100;

    const giaoDienToi = document.documentElement.dataset.theme === 'dark';
    nguCanhVe.save();
    nguCanhVe.font = '10px "JetBrains Mono", Consolas, monospace';
    nguCanhVe.fillStyle = giaoDienToi ? 'rgba(177, 193, 213, 0.58)' : 'rgba(100, 116, 139, 0.52)';

    const xBatDau = Math.ceil(b.bienTraiTheGioi / step) * step;
    for (let wx = xBatDau; wx <= b.bienPhaiTheGioi; wx += step) {
      const sx = wx * gocNhin.scale + gocNhin.offsetX;
      if (sx < 36 || sx > gocNhin.chieuRongVungHienThi - 24) continue;
      nguCanhVe.fillText(`${wx}`, sx + 3, 12);
    }

    const yBatDau = Math.ceil(b.bienTrenTheGioi / step) * step;
    for (let wy = yBatDau; wy <= b.bienDuoiTheGioi; wy += step) {
      const sy = wy * gocNhin.scale + gocNhin.offsetY;
      if (sy < 22 || sy > gocNhin.chieuCaoVungHienThi - 36) continue;
      nguCanhVe.fillText(`${wy}`, 5, sy - 3);
    }
    nguCanhVe.khoiPhucDuLieu();
  }

  veVungVoronoi(nguCanhVe, trangThai) {
    const assignment = trangThai.ketQuaDatTram.assignment;
    if (!assignment) return;

    const bangMauTram = new Map();
    trangThai.danhSachTram.forEach((s, idx) => {
      bangMauTram.set(s.maDinh, BANG_MAU_TRAM[idx % BANG_MAU_TRAM.length]);
    });

    nguCanhVe.save();
    for (const n of trangThai.doThi.cacDinh.values()) {
      const info = assignment.get(n.id);
      if (!info || info.maTram == null) continue;
      const color = bangMauTram.get(info.maTram);
      if (!color) continue;

      const grad = nguCanhVe.createRadialGradient(n.x, n.y, 4, n.x, n.y, 58);
      grad.addColorStop(0, `${color}22`);
      grad.addColorStop(1, `${color}00`);
      nguCanhVe.fillStyle = grad;
      nguCanhVe.beginPath();
      nguCanhVe.arc(n.x, n.y, 58, 0, Math.PI * 2);
      nguCanhVe.fill();
    }
    nguCanhVe.khoiPhucDuLieu();
  }

  diemNamTrongDaGiac(diem, daGiac) {
    let inside = false;
    for (let i = 0, j = daGiac.length - 1; i < daGiac.length; j = i++) {
      const a = daGiac[i];
      const b = daGiac[j];
      const crosses = (a.y > diem.y) !== (b.y > diem.y);
      if (!crosses) continue;
      const xTaiY = ((b.x - a.x) * (diem.y - a.y)) / (b.y - a.y || 1e-9) + a.x;
      if (diem.x < xTaiY) inside = !inside;
    }
    return inside;
  }

  khoangCachDenBienDaGiac(diem, daGiac) {
    let khoangCachNhoNhat = Infinity;
    for (let i = 0; i < daGiac.length; i++) {
      const a = daGiac[i];
      const b = daGiac[(i + 1) % daGiac.length];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const chieuDaiBinhPhuong = dx * dx + dy * dy;
      const t = chieuDaiBinhPhuong > 0
        ? Math.max(0, Math.min(1, ((diem.x - a.x) * dx + (diem.y - a.y) * dy) / chieuDaiBinhPhuong))
        : 0;
      const xGanNhat = a.x + t * dx;
      const yGanNhat = a.y + t * dy;
      khoangCachNhoNhat = Math.min(khoangCachNhoNhat, Math.hypot(diem.x - xGanNhat, diem.y - yGanNhat));
    }
    return khoangCachNhoNhat;
  }

  veTamDuLieu(nguCanhVe, trangThai) {
    const tam = trangThai.duLieuBanDo?.centerWorld;
    if (!tam || !Number.isFinite(tam.x) || !Number.isFinite(tam.y)) return;

    // The campus marker is a geographic landmark, not a vertex of the graph.
    nguCanhVe.save();
    nguCanhVe.translate(tam.x, tam.y);
    nguCanhVe.shadowColor = 'rgba(37, 99, 235, 0.24)';
    nguCanhVe.shadowBlur = 8;
    nguCanhVe.beginPath();
    nguCanhVe.arc(0, 0, 10, 0, Math.PI * 2);
    nguCanhVe.fillStyle = '#2563eb';
    nguCanhVe.fill();
    nguCanhVe.shadowBlur = 0;
    const giaoDienToi = document.documentElement.dataset.theme === 'dark';
    nguCanhVe.lineWidth = 2.5;
    nguCanhVe.strokeStyle = giaoDienToi ? '#101827' : '#ffffff';
    nguCanhVe.stroke();
    nguCanhVe.fillStyle = '#ffffff';
    nguCanhVe.font = 'bold 11px Inter, Arial, sans-serif';
    nguCanhVe.textAlign = 'center';
    nguCanhVe.textBaseline = 'middle';
    nguCanhVe.fillText('H', 0, 0.5);
    nguCanhVe.font = '600 10px Inter, Arial, sans-serif';
    nguCanhVe.textBaseline = 'bottom';
    nguCanhVe.lineWidth = 3;
    nguCanhVe.strokeStyle = giaoDienToi ? 'rgba(16, 24, 39, 0.96)' : 'rgba(255,255,255,0.96)';
    nguCanhVe.strokeText('HCMUE', 0, -14);
    nguCanhVe.fillStyle = giaoDienToi ? '#bfdbfe' : '#174ea6';
    nguCanhVe.fillText('HCMUE', 0, -14);
    nguCanhVe.khoiPhucDuLieu();
  }

  veToaNha(nguCanhVe, tam, width, height, gocNghieng, chiSoBangMau, tiLeNghich, giaoDienToi = false) {
    const cos = Math.cos(gocNghieng);
    const sin = Math.sin(gocNghieng);
    const toaDoTheGioi = (x, y) => ({
      x: tam.x + x * cos - y * sin,
      y: tam.y + x * sin + y * cos,
    });
    const veHinhChuNhat = (cx, cy, w, h, fill, stroke, lineWidth = 0.8) => {
      const corners = [
        toaDoTheGioi(cx - w * 0.5, cy - h * 0.5),
        toaDoTheGioi(cx + w * 0.5, cy - h * 0.5),
        toaDoTheGioi(cx + w * 0.5, cy + h * 0.5),
        toaDoTheGioi(cx - w * 0.5, cy + h * 0.5),
      ];
      nguCanhVe.beginPath();
      nguCanhVe.moveTo(corners[0].x, corners[0].y);
      for (let i = 1; i < corners.length; i++) nguCanhVe.lineTo(corners[i].x, corners[i].y);
      nguCanhVe.closePath();
      nguCanhVe.fillStyle = fill;
      nguCanhVe.fill();
      nguCanhVe.strokeStyle = stroke;
      nguCanhVe.lineWidth = lineWidth * tiLeNghich;
      nguCanhVe.stroke();
    };

    const roofs = giaoDienToi
      ? ['#26364b', '#2a3b52', '#233349', '#2b3d54', '#25364c', '#2d4058']
      : ['#e5e7e8', '#e9e7e1', '#dfe5e8', '#e8e9e6', '#e2e4e1', '#ece9e3'];
    const roof = roofs[chiSoBangMau % roofs.length];

    // Shadow, main footprint and a smaller rooftop inset imitate simple map building footprints.
    if (giaoDienToi) {
      veHinhChuNhat(1.2 * tiLeNghich, 1.6 * tiLeNghich, width, height, 'rgba(0, 0, 0, 0.24)', 'rgba(0, 0, 0, 0.18)', 0.6);
      veHinhChuNhat(0, 0, width, height, roof, '#526780', 0.9);
      veHinhChuNhat(-0.4 * tiLeNghich, -0.2 * tiLeNghich, width * 0.68, height * 0.62, '#1b2a3e', '#41566f', 0.55);
    } else {
      veHinhChuNhat(1.2 * tiLeNghich, 1.6 * tiLeNghich, width, height, 'rgba(71, 85, 105, 0.10)', 'rgba(71, 85, 105, 0.08)', 0.6);
      veHinhChuNhat(0, 0, width, height, roof, '#c7cdd1', 0.9);
      veHinhChuNhat(-0.4 * tiLeNghich, -0.2 * tiLeNghich, width * 0.68, height * 0.62, '#f3f3f0', '#d4d8d8', 0.55);
    }

    // A small darker service/roof section gives some buildings a recognizable footprint.
    if (chiSoBangMau % 3 !== 0) {
      veHinhChuNhat(
        width * 0.27,
        height * 0.25,
        width * 0.18,
        height * 0.18,
        giaoDienToi ? '#3a4f68' : '#d5dadd',
        giaoDienToi ? 'rgba(132, 154, 181, 0.58)' : 'rgba(155, 166, 173, 0.55)',
        0.45,
      );
    }
  }

  veToaNhaVenDuong(nguCanhVe, trangThai) {
    const doThi = trangThai.doThi;
    if (!doThi || doThi.cacCanh.size === 0) return;

    const giaoDienToi = document.documentElement.dataset.theme === 'dark';
    const mapBounds = trangThai.duLieuBanDo?.mapBounds || {
      minX: 0,
      minY: 0,
      maxX: 600,
      maxY: 600,
    };
    const danhSachCanhDuong = [...doThi.cacCanh.values()];
    const danhSachDoanDuong = [];

    for (const canh of danhSachCanhDuong) {
      const danhSachDiem = layCacDiemTrenCanh(canh, doThi);
      for (let i = 1; i < danhSachDiem.length; i++) {
        danhSachDoanDuong.push({ a: danhSachDiem[i - 1], b: danhSachDiem[i] });
      }
    }

    const khoangCachDenDoanThang = (diem, a, b) => {
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const chieuDaiBinhPhuong = dx * dx + dy * dy;
      const t = chieuDaiBinhPhuong > 0
        ? Math.max(0, Math.min(1, ((diem.x - a.x) * dx + (diem.y - a.y) * dy) / chieuDaiBinhPhuong))
        : 0;
      return Math.hypot(diem.x - (a.x + t * dx), diem.y - (a.y + t * dy));
    };

    const placed = [];
    const spacing = 64;
    let hatGiongToaNha = 1;

    for (const canh of danhSachCanhDuong) {
      const danhSachDiem = layCacDiemTrenCanh(canh, doThi);
      if (danhSachDiem.length < 2) continue;

      let tongChieuDai = 0;
      const danhSachChieuDaiDoan = [];
      for (let i = 1; i < danhSachDiem.length; i++) {
        const length = Math.hypot(danhSachDiem[i].x - danhSachDiem[i - 1].x, danhSachDiem[i].y - danhSachDiem[i - 1].y);
        danhSachChieuDaiDoan.push(length);
        tongChieuDai += length;
      }
      if (tongChieuDai < 90) continue;

      for (let khoangCach = 30; khoangCach < tongChieuDai - 24; khoangCach += spacing) {
        let conLai = khoangCach;
        let chiSoDoan = 0;
        while (chiSoDoan < danhSachChieuDaiDoan.length - 1 && conLai > danhSachChieuDaiDoan[chiSoDoan]) {
          conLai -= danhSachChieuDaiDoan[chiSoDoan];
          chiSoDoan++;
        }

        const chieuDaiDoan = danhSachChieuDaiDoan[chiSoDoan];
        if (chieuDaiDoan < 1) continue;
        const a = danhSachDiem[chiSoDoan];
        const b = danhSachDiem[chiSoDoan + 1];
        const t = conLai / chieuDaiDoan;
        const x = a.x + (b.x - a.x) * t;
        const y = a.y + (b.y - a.y) * t;
        const gocNghieng = Math.atan2(b.y - a.y, b.x - a.x);
        const phapTuyenX = -(b.y - a.y) / chieuDaiDoan;
        const phapTuyenY = (b.x - a.x) / chieuDaiDoan;

        for (const side of [-1, 1]) {
          const seed = canh.id * 1009 + Math.round(khoangCach) * 7 + (side < 0 ? 13 : 29);
          hatGiongToaNha++;
          // Tạo khoảng trống ngẫu nhiên nhưng ổn định để nhà không xếp thành hàng quá dày.
          if (Math.abs(seed) % 7 === 0) continue;

          const width = 10 + (Math.abs(seed) % 4);
          const height = 7 + (Math.abs(seed * 3) % 3);
          const offset = 16 + (Math.abs(seed) % 3);
          const tam = {
            x: x + phapTuyenX * offset * side,
            y: y + phapTuyenY * offset * side,
          };

          const margin = Math.max(width, height) * 0.6 + 2;
          if (tam.x < mapBounds.minX + margin || tam.x > mapBounds.maxX - margin ||
              tam.y < mapBounds.minY + margin || tam.y > mapBounds.maxY - margin) {
            continue;
          }

          // Không đặt nhà sát giao lộ hoặc chồng lên một tuyến đường khác.
          const giaoLoGan = [...doThi.cacDinh.values()].some((dinh) =>
            Math.hypot(tam.x - dinh.x, tam.y - dinh.y) < 22
          );
          if (giaoLoGan) continue;

          const duongGanNhat = danhSachDoanDuong.reduce((best, segment) =>
            Math.min(best, khoangCachDenDoanThang(tam, segment.a, segment.b)), Infinity);
          if (duongGanNhat < height * 0.5 + 5) continue;

          const banKinh = Math.hypot(width * 0.5, height * 0.5);
          const chongLanToaNha = placed.some((building) =>
            Math.hypot(tam.x - building.x, tam.y - building.y) < banKinh + building.banKinh + 3
          );
          if (chongLanToaNha) continue;

          this.veToaNha(nguCanhVe, tam, width, height, gocNghieng, hatGiongToaNha, 1, giaoDienToi);
          placed.push({ x: tam.x, y: tam.y, banKinh });
        }
      }
    }
  }

  veCacMatKhep(nguCanhVe, trangThai) {
    const faces = trangThai.layCacMatKhep();
    if (!faces || faces.length === 0) return;

    const giaoDienToi = document.documentElement.dataset.theme === 'dark';
    const cacLanToMau = giaoDienToi
      ? ['#142136', '#17263b', '#19283d', '#15243a']
      : ['#f7f7f4', '#f3f5f5', '#f8f7f2', '#f1f3f3'];
    const netVien = giaoDienToi ? 'rgba(88, 111, 140, 0.62)' : 'rgba(203, 210, 214, 0.7)';
    nguCanhVe.save();
    for (let chiSoMatKhep = 0; chiSoMatKhep < faces.length; chiSoMatKhep++) {
      const face = faces[chiSoMatKhep];
      const danhSachDiem = face.danhSachDiem;
      if (!danhSachDiem || danhSachDiem.length < 3 || face.area < 500) continue;

      // The closed face is the city block. Buildings are placed strictly inside it,
      // so they cannot overlap the road edges that will be drawn afterwards.
      nguCanhVe.beginPath();
      nguCanhVe.moveTo(danhSachDiem[0].x, danhSachDiem[0].y);
      for (let i = 1; i < danhSachDiem.length; i++) nguCanhVe.lineTo(danhSachDiem[i].x, danhSachDiem[i].y);
      nguCanhVe.closePath();
      nguCanhVe.fillStyle = cacLanToMau[chiSoMatKhep % cacLanToMau.length];
      nguCanhVe.fill();
      nguCanhVe.strokeStyle = netVien;
      nguCanhVe.lineWidth = 0.8;
      nguCanhVe.stroke();

      // Find the dominant block orientation from its longest side.
      let longest = null;
      for (let i = 0; i < danhSachDiem.length; i++) {
        const a = danhSachDiem[i];
        const b = danhSachDiem[(i + 1) % danhSachDiem.length];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const length = Math.hypot(dx, dy);
        if (!longest || length > longest.length) longest = { dx, dy, length };
      }
      if (!longest || longest.length < 24) continue;

      let gocNghieng = Math.atan2(longest.dy, longest.dx);
      if (gocNghieng > Math.PI * 0.5) gocNghieng -= Math.PI;
      if (gocNghieng < -Math.PI * 0.5) gocNghieng += Math.PI;
      const cos = Math.cos(gocNghieng);
      const sin = Math.sin(gocNghieng);
      const doiSangToaDoCucBo = (p) => ({ x: p.x * cos + p.y * sin, y: -p.x * sin + p.y * cos });
      const toaDoTheGioi = (p) => ({ x: p.x * cos - p.y * sin, y: p.x * sin + p.y * cos });
      const cacDiemCucBo = danhSachDiem.map(doiSangToaDoCucBo);
      const minX = Math.min(...cacDiemCucBo.map((p) => p.x));
      const maxX = Math.max(...cacDiemCucBo.map((p) => p.x));
      const minY = Math.min(...cacDiemCucBo.map((p) => p.y));
      const maxY = Math.max(...cacDiemCucBo.map((p) => p.y));
      if (maxX - minX < 25 || maxY - minY < 22) continue;

      // Deterministic pseudo-random layout: redraws do not make buildings jump around.
      const hatGiongGoc = Math.abs(Math.floor((face.centroid?.x || 0) * 17 + (face.centroid?.y || 0) * 31 + chiSoMatKhep * 997));
      const placed = [];
      const buocX = 28;
      const buocY = 23;
      let chiSoToaNha = 0;

      for (let y = minY + 14; y <= maxY - 10 && chiSoToaNha < 60; y += buocY) {
        for (let x = minX + 15; x <= maxX - 10 && chiSoToaNha < 60; x += buocX) {
          const hash = (hatGiongGoc + Math.round(x * 13) + Math.round(y * 29)) >>> 0;
          const rand1 = ((hash * 1664525 + 1013904223) >>> 0) / 4294967296;
          const rand2 = (((hash + 7919) * 1103515245 + 12345) >>> 0) / 4294967296;
          if (rand1 < 0.16) continue;

          const cx = x + (rand1 - 0.5) * 7;
          const cy = y + (rand2 - 0.5) * 6;
          const width = 13 + rand2 * 8;
          const height = 10 + rand1 * 7;
          const cacGocCucBo = [
            { x: cx - width * 0.5, y: cy - height * 0.5 },
            { x: cx + width * 0.5, y: cy - height * 0.5 },
            { x: cx + width * 0.5, y: cy + height * 0.5 },
            { x: cx - width * 0.5, y: cy + height * 0.5 },
          ];
          const cacGocTheGioi = cacGocCucBo.map(toaDoTheGioi);
          const tamTheGioi = toaDoTheGioi({ x: cx, y: cy });
          const cacMauTheGioi = [
            ...cacGocTheGioi,
            toaDoTheGioi({ x: cx, y: cy - height * 0.5 }),
            toaDoTheGioi({ x: cx + width * 0.5, y: cy }),
            toaDoTheGioi({ x: cx, y: cy + height * 0.5 }),
            toaDoTheGioi({ x: cx - width * 0.5, y: cy }),
            tamTheGioi,
          ];
          const namBenTrongAnToan = cacMauTheGioi.every((diem) =>
            this.diemNamTrongDaGiac(diem, danhSachDiem) && this.khoangCachDenBienDaGiac(diem, danhSachDiem) >= 3.5
          );
          if (!namBenTrongAnToan) continue;

          // Keep a small gap between adjacent footprints.
          const overlaps = placed.some((r) =>
            Math.abs(cx - r.x) < (width + r.width) * 0.5 + 2 &&
            Math.abs(cy - r.y) < (height + r.height) * 0.5 + 2
          );
          if (overlaps) continue;

          this.veToaNha(nguCanhVe, tamTheGioi, width, height, gocNghieng, hatGiongGoc + chiSoToaNha, 1, giaoDienToi);
          placed.push({ x: cx, y: cy, width, height });
          chiSoToaNha++;
        }
      }

      // Very small blocks receive a single modest footprint when there is room.
      if (chiSoToaNha === 0 && face.area > 1100) {
        const tam = face.centroid && this.diemNamTrongDaGiac(face.centroid, danhSachDiem) ? face.centroid : toaDoTheGioi({ x: (minX + maxX) * 0.5, y: (minY + maxY) * 0.5 });
        if (this.diemNamTrongDaGiac(tam, danhSachDiem)) this.veToaNha(nguCanhVe, tam, 13, 10, gocNghieng, hatGiongGoc, 1, giaoDienToi);
      }
    }
    nguCanhVe.khoiPhucDuLieu();
  }

  veCacCanh(nguCanhVe, gocNhin, trangThai) {
    const tiLeNghich = 1 / gocNhin.scale;
    const giaoDienToi = document.documentElement.dataset.theme === 'dark';
    const danhSachCanhSapXep = [...trangThai.doThi.cacCanh.values()].sort((a, b) => a.type - b.type);

    const layKieuCho = (key) => {
      if (giaoDienToi) {
        if (key === 'highway') return { color: '#b8cbe2', casing: '#0b1220', width: 3.0 };
        if (key === 'main') return { color: '#9fb6d1', casing: '#0b1220', width: 2.7 };
        return { color: '#829bb8', casing: '#0b1220', width: 2.25 };
      }
      if (key === 'highway') return { color: '#7D91A8', casing: '#FFFFFF', width: 3.0 };
      if (key === 'main') return { color: '#8296AD', casing: '#FFFFFF', width: 2.7 };
      return { color: '#9AA9B8', casing: '#FFFFFF', width: 2.25 };
    };

    for (const canh of danhSachCanhSapXep) {
      const danhSachDiem = layCacDiemTrenCanh(canh, trangThai.doThi);
      if (danhSachDiem.length < 2) continue;

      const dangChon = canh.id === trangThai.maCanhDangChon;
      const hovered = canh.id === trangThai.maCanhDangTro;
      const spec = layThongSoLoaiDuong(canh.tenLoaiDuong || canh.type);
      const road = layKieuCho(spec.key);
      const tiLeChieuRong = Math.min(1.15, Math.max(0.88, tiLeNghich));
      const width = road.width * tiLeChieuRong;
      const color = dangChon ? '#2563EB' : hovered ? '#0F766E' : road.color;

      nguCanhVe.save();
      nguCanhVe.lineCap = 'round';
      nguCanhVe.lineJoin = 'round';
      nguCanhVe.beginPath();
      veDuongGhep(nguCanhVe, danhSachDiem);
      nguCanhVe.strokeStyle = dangChon || hovered ? 'rgba(37, 99, 235, 0.12)' : road.casing;
      nguCanhVe.lineWidth = width + (dangChon || hovered ? 4.2 : 2.0) * tiLeChieuRong;
      nguCanhVe.stroke();

      nguCanhVe.beginPath();
      veDuongGhep(nguCanhVe, danhSachDiem);
      nguCanhVe.strokeStyle = color;
      nguCanhVe.lineWidth = width + (dangChon || hovered ? 0.45 : 0);
      nguCanhVe.setLineDash([]);
      nguCanhVe.stroke();
      nguCanhVe.khoiPhucDuLieu();

      const duLieuNhan = {
        tenDuong: canh.tenDuong || '',
        roadType: spec.key,
        lengthKm: Number(canh.lengthKm || 0),
        timeMin: Number(canh.timeMin || 0),
        geometry: danhSachDiem,
      };
      this.veNhanTenDuongTrenLoTrinh(nguCanhVe, gocNhin, duLieuNhan, dangChon);
    }
  }

  veNhanTenDuongTrenLoTrinh(nguCanhVe, gocNhin, nhomDuong, dangChon = false) {
    const danhSachDiem = nhomDuong.geometry;
    if (!danhSachDiem || danhSachDiem.length < 2) return;
    const mid = diemGiuaDuongGhep(danhSachDiem);
    if (!mid) return;
    const chieuDaiManHinh = danhSachDiem.slice(1).reduce((sum, diem, index) =>
      sum + Math.hypot(diem.x - danhSachDiem[index].x, diem.y - danhSachDiem[index].y) * gocNhin.scale, 0);
    if (chieuDaiManHinh < 72 || gocNhin.scale < 0.34) return;
    const tiLeNghich = 1 / gocNhin.scale;
    const giaoDienToi = document.documentElement.dataset.theme === 'dark';
    const maxWidth = Math.min(180, chieuDaiManHinh - 12);
    const detail = `${nhomDuong.lengthKm.toFixed(2)} km · ${nhomDuong.timeMin.toFixed(1)} phút`;
    nguCanhVe.save();
    nguCanhVe.translate(mid.x, mid.y);
    nguCanhVe.rotate(mid.gocNghieng);
    nguCanhVe.scale(tiLeNghich, tiLeNghich);
    nguCanhVe.textAlign = 'center';
    nguCanhVe.textBaseline = 'middle';
    nguCanhVe.lineJoin = 'round';
    nguCanhVe.font = '650 9.4px "Be Vietnam Pro", Inter, sans-serif';
    nguCanhVe.lineWidth = 2.6;
    nguCanhVe.strokeStyle = giaoDienToi ? 'rgba(15, 23, 42, 0.96)' : 'rgba(255,255,255,0.97)';
    nguCanhVe.strokeText(nhomDuong.tenDuong || '', 0, -2, maxWidth);
    nguCanhVe.fillStyle = dangChon ? '#60a5fa' : (giaoDienToi ? '#c3d1e2' : '#425466');
    nguCanhVe.fillText(nhomDuong.tenDuong || '', 0, -2, maxWidth);
    nguCanhVe.font = '550 8px "JetBrains Mono", Consolas, monospace';
    nguCanhVe.strokeStyle = giaoDienToi ? 'rgba(15, 23, 42, 0.96)' : 'rgba(255,255,255,0.97)';
    nguCanhVe.strokeText(detail, 0, 9, maxWidth);
    nguCanhVe.fillStyle = giaoDienToi ? '#9fb0c6' : '#687789';
    nguCanhVe.fillText(detail, 0, 9, maxWidth);
    nguCanhVe.khoiPhucDuLieu();
  }

  veNoiBatDuongDiNganNhat(nguCanhVe, gocNhin, ketQuaDuongDi, nowMs) {
    const cacDiemLoTrinh = ketQuaDuongDi.geometryPath?.length >= 2 ? ketQuaDuongDi.geometryPath : ketQuaDuongDi.duongDi;
    if (!cacDiemLoTrinh || cacDiemLoTrinh.length < 2) return;
    const giaoDienToi = document.documentElement.dataset.theme === 'dark';
    const tiLeNghich = 1 / gocNhin.scale;

    nguCanhVe.save();
    nguCanhVe.lineJoin = 'round';
    nguCanhVe.lineCap = 'round';
    nguCanhVe.beginPath();
    for (let i = 0; i < cacDiemLoTrinh.length; i++) {
      const diem = cacDiemLoTrinh[i];
      if (i === 0) nguCanhVe.moveTo(diem.x, diem.y);
      else nguCanhVe.lineTo(diem.x, diem.y);
    }
    nguCanhVe.strokeStyle = giaoDienToi ? 'rgba(15, 23, 42, 0.96)' : 'rgba(255, 255, 255, 0.98)';
    nguCanhVe.lineWidth = 9 * tiLeNghich;
    nguCanhVe.stroke();

    nguCanhVe.beginPath();
    for (let i = 0; i < cacDiemLoTrinh.length; i++) {
      const diem = cacDiemLoTrinh[i];
      if (i === 0) nguCanhVe.moveTo(diem.x, diem.y);
      else nguCanhVe.lineTo(diem.x, diem.y);
    }
    nguCanhVe.strokeStyle = '#315FC6';
    nguCanhVe.lineWidth = 5.0 * tiLeNghich;
    nguCanhVe.setLineDash([]);
    nguCanhVe.stroke();
    nguCanhVe.khoiPhucDuLieu();
  }

  veLoTrinhXeDangHoatDong(nguCanhVe, gocNhin, trangThai, nowMs) {
    const tiLeNghich = 1 / gocNhin.scale;

    for (const xe of trangThai.doiXe) {
      if (!xe.loTrinhDangChay || !xe.loTrinhDangChay.legs || xe.loTrinhDangChay.legs.length === 0) continue;

      const legs = xe.loTrinhDangChay.legs;
      const dangTaiHienTruong = xe.giaiDoan === GIAI_DOAN_XE.TAI_HIEN_TRUONG;
      const dangQuayVe = xe.giaiDoan === GIAI_DOAN_XE.DANG_QUAY_VE;
      const mauLoTrinh = dangTaiHienTruong ? '#d97706' : (dangQuayVe ? '#0f8b8d' : '#315FC6');
      const doPhatSangLoTrinh = dangTaiHienTruong
        ? 'rgba(217, 119, 6, 0.18)'
        : (dangQuayVe ? 'rgba(15, 139, 141, 0.18)' : 'rgba(49, 95, 198, 0.18)');

      nguCanhVe.save();
      const hinhHocLoTrinh = [];
      for (const leg of legs) {
        const danhSachDiem = leg.geometry || [leg.toaDoDau, leg.toaDoCuoi];
        for (let chiSoDiem = 0; chiSoDiem < danhSachDiem.length; chiSoDiem++) {
          if (hinhHocLoTrinh.length > 0 && chiSoDiem === 0) continue;
          hinhHocLoTrinh.push(danhSachDiem[chiSoDiem]);
        }
      }
      nguCanhVe.beginPath();
      veDuongGhep(nguCanhVe, hinhHocLoTrinh);
      nguCanhVe.strokeStyle = document.documentElement.dataset.theme === 'dark'
        ? 'rgba(15, 23, 42, 0.96)'
        : 'rgba(255, 255, 255, 0.98)';
      nguCanhVe.lineWidth = 9 * tiLeNghich;
      nguCanhVe.lineCap = 'round';
      nguCanhVe.lineJoin = 'round';
      nguCanhVe.stroke();

      nguCanhVe.beginPath();
      veDuongGhep(nguCanhVe, hinhHocLoTrinh);
      nguCanhVe.strokeStyle = doPhatSangLoTrinh;
      nguCanhVe.lineWidth = 7 * tiLeNghich;
      nguCanhVe.stroke();

      nguCanhVe.beginPath();
      veDuongGhep(nguCanhVe, hinhHocLoTrinh);
      nguCanhVe.strokeStyle = mauLoTrinh;
      nguCanhVe.lineWidth = 3.1 * tiLeNghich;
      // Tuyến đang chạy: đi đến hiện trường hoặc quay về bệnh viện gốc.
      nguCanhVe.setLineDash([]);
      nguCanhVe.lineDashOffset = 0;
      nguCanhVe.stroke();

      // Mũi tên chuyển động nhỏ theo chiều xe đang đi.
      nguCanhVe.fillStyle = mauLoTrinh;
      for (const leg of legs) {
        const danhSachDiem = leg.geometry || [leg.toaDoDau, leg.toaDoCuoi];
        const mid = diemGiuaDuongGhep(danhSachDiem);
        if (!mid) continue;
        nguCanhVe.save();
        nguCanhVe.translate(mid.x, mid.y);
        nguCanhVe.rotate(mid.gocNghieng);
        const size = 5.3 * tiLeNghich;
        nguCanhVe.beginPath();
        nguCanhVe.moveTo(size, 0);
        nguCanhVe.lineTo(-size, -size * 0.72);
        nguCanhVe.lineTo(-size * 0.55, 0);
        nguCanhVe.lineTo(-size, size * 0.72);
        nguCanhVe.closePath();
        nguCanhVe.fill();
        nguCanhVe.khoiPhucDuLieu();
      }
      nguCanhVe.khoiPhucDuLieu();
    }
  }

  veXemTruocTuongTac(nguCanhVe, gocNhin, trangThai) {
    if (!trangThai.conTroTrongKhungVe) return;
    const tiLeNghich = 1 / gocNhin.scale;

    let viTriDich = { ...trangThai.viTriConTroTheGioi };
    if (trangThai.batLuoi) {
      viTriDich = batDiemTheoLuoi(viTriDich.x, viTriDich.y, KICH_THUOC_LUOI_PHU);
    }

    // Kiểm tra bắt ngã ba <= 10px cho chế độ Thêm điểm (N) và Nối đường (E)
    if (trangThai.congCu === 'add_node' || trangThai.congCu === 'add_road') {
      const dinhGan = trangThai.doThi.timDinhGan(trangThai.viTriConTroTheGioi, BAN_KINH_GOP);
      let ketQuaBatCanh = null;
      if (dinhGan === -1 && trangThai.tuDongTachDuong) {
        ketQuaBatCanh = timCanhGan(trangThai.doThi, trangThai.viTriConTroTheGioi, BAN_KINH_NGA_BA, BAN_KINH_GOP);
        if (ketQuaBatCanh.daBatDuoc) {
          viTriDich = ketQuaBatCanh.diem;
        }
      } else if (dinhGan !== -1) {
        const nn = trangThai.doThi.dinh(dinhGan);
        viTriDich = { x: nn.x, y: nn.y };
      }

      // Hiển thị điểm bắt ngã ba vuông góc
      if (ketQuaBatCanh && ketQuaBatCanh.daBatDuoc) {
        nguCanhVe.save();
        nguCanhVe.beginPath();
        nguCanhVe.arc(ketQuaBatCanh.diem.x, ketQuaBatCanh.diem.y, 7 * tiLeNghich, 0, Math.PI * 2);
        nguCanhVe.strokeStyle = '#d97706';
        nguCanhVe.lineWidth = 2 * tiLeNghich;
        nguCanhVe.stroke();
        nguCanhVe.fillStyle = 'rgba(217, 119, 6, 0.16)';
        nguCanhVe.fill();

        nguCanhVe.translate(ketQuaBatCanh.diem.x, ketQuaBatCanh.diem.y - 16 * tiLeNghich);
        nguCanhVe.scale(tiLeNghich, tiLeNghich);
        this.veNhanDangVien(nguCanhVe, 'Tách giao lộ', '#92400e', '#fffbeb', '#fbbf24');
        nguCanhVe.khoiPhucDuLieu();
      } else if (trangThai.congCu === 'add_node' && dinhGan === -1) {
        nguCanhVe.save();
        nguCanhVe.beginPath();
        nguCanhVe.arc(viTriDich.x, viTriDich.y, 5.5 * tiLeNghich, 0, Math.PI * 2);
        nguCanhVe.strokeStyle = '#2563eb';
        nguCanhVe.lineWidth = 1.6 * tiLeNghich;
        nguCanhVe.setLineDash([3 * tiLeNghich, 3 * tiLeNghich]);
        nguCanhVe.stroke();
        nguCanhVe.khoiPhucDuLieu();
      }

      // Xem trước đoạn đường đang nối từ roadStartNodeId -> con trỏ
      if (trangThai.congCu === 'add_road' && trangThai.maDinhBatDauDuong !== -1 && trangThai.doThi.coDinh(trangThai.maDinhBatDauDuong)) {
        const dinhBatDau = trangThai.doThi.dinh(trangThai.maDinhBatDauDuong);
        const preview = xemTruocChenDuongPhang(
          trangThai.doThi,
          trangThai.maDinhBatDauDuong,
          viTriDich,
          dinhGan,
          trangThai.loaiDuong,
          { tuDongTachDuong: trangThai.tuDongTachDuong, banKinhGop: BAN_KINH_GOP }
        );

        if (preview) {
          nguCanhVe.save();
          nguCanhVe.beginPath();
          nguCanhVe.moveTo(dinhBatDau.x, dinhBatDau.y);
          nguCanhVe.lineTo(viTriDich.x, viTriDich.y);
          nguCanhVe.strokeStyle = preview.lyDoBiChan ? '#ef4444' : preview.thongSoDuong.color;
          nguCanhVe.lineWidth = preview.thongSoDuong.width * tiLeNghich;
          nguCanhVe.setLineDash([7 * tiLeNghich, 5 * tiLeNghich]);
          nguCanhVe.stroke();
          nguCanhVe.setLineDash([]);

          // Vẽ các điểm cắt phẳng dự kiến ngay trên đường kéo
          for (const cut of preview.cuts) {
            nguCanhVe.beginPath();
            nguCanhVe.arc(cut.x, cut.y, 6.5 * tiLeNghich, 0, Math.PI * 2);
            nguCanhVe.fillStyle = 'rgba(251, 191, 36, 0.32)';
            nguCanhVe.fill();
            nguCanhVe.strokeStyle = '#d97706';
            nguCanhVe.lineWidth = 2 * tiLeNghich;
            nguCanhVe.stroke();
          }

          // Nhãn thông tin xem trước ngay trên con trỏ
          nguCanhVe.translate(viTriDich.x + 14 * tiLeNghich, viTriDich.y - 14 * tiLeNghich);
          nguCanhVe.scale(tiLeNghich, tiLeNghich);
          let label = `${preview.lengthKm.toFixed(2)} km · ${preview.timeMin.toFixed(2)} phút`;
          if (preview.cuts.length > 0) label += ` · ✂️ ${preview.cuts.length} giao điểm`;
          if (preview.lyDoBiChan) label = `⚠ ${preview.lyDoBiChan}`;
          this.veNhanDangVien(
            nguCanhVe,
            label,
            preview.lyDoBiChan ? '#b91c1c' : '#334155',
            'rgba(255, 255, 255, 0.98)',
            preview.lyDoBiChan ? '#ef4444' : preview.thongSoDuong.color
          );
          nguCanhVe.khoiPhucDuLieu();
        }
      }
    }
  }

  veCacDinh(nguCanhVe, gocNhin, trangThai, nowMs) {
    const tiLeNghich = 1 / gocNhin.scale;
    const giaoDienToi = document.documentElement.dataset.theme === 'dark';
    const pulse = (Math.sin(nowMs * 0.0055) + 1) * 0.5;

    for (const dinh of trangThai.doThi.cacDinh.values()) {
      const dangDuocChon = trangThai.dsMaDinhDangChon.has(dinh.id);
      const dangDuocTro = trangThai.maDinhDangTro === dinh.id;
      const laDiemBatDauDuong = trangThai.maDinhBatDauDuong === dinh.id;
      const laDiemDauDuongDi = trangThai.truyVanDuongDi.maDinhNguon === dinh.id;
      const laDiemCuoiDuongDi = trangThai.truyVanDuongDi.maDinhDich === dinh.id;
      const tram = trangThai.layTram(dinh.id);
      const taiNan = trangThai.layTaiNan(dinh.id);

      // Vòng cảnh báo đỏ dạng pulse tại điểm tai nạn.
      if (taiNan) {
        const resolved = taiNan.trangThai === TRANG_THAI_TAI_NAN.DA_GIAI_QUYET;
        const banKinh = (14 + pulse * 11) * tiLeNghich;
        nguCanhVe.save();
        nguCanhVe.beginPath();
        nguCanhVe.arc(dinh.x, dinh.y, banKinh, 0, Math.PI * 2);
        nguCanhVe.fillStyle = resolved ? 'rgba(16, 185, 129, 0.08)' : `rgba(220, 38, 38, ${(0.16 * (1 - pulse * 0.55)).toFixed(3)})`;
        nguCanhVe.fill();
        nguCanhVe.strokeStyle = resolved ? 'rgba(16, 185, 129, 0.36)' : `rgba(220, 38, 38, ${(0.58 * (1 - pulse * 0.45)).toFixed(3)})`;
        nguCanhVe.lineWidth = 1.5 * tiLeNghich;
        nguCanhVe.stroke();
        nguCanhVe.khoiPhucDuLieu();
      }

      if (dangDuocChon || dangDuocTro || laDiemBatDauDuong || laDiemDauDuongDi || laDiemCuoiDuongDi) {
        nguCanhVe.save();
        nguCanhVe.beginPath();
        nguCanhVe.arc(dinh.x, dinh.y, 14 * tiLeNghich, 0, Math.PI * 2);
        nguCanhVe.strokeStyle = laDiemBatDauDuong ? '#0f766e' : laDiemDauDuongDi || laDiemCuoiDuongDi ? '#d97706' : '#2563eb';
        nguCanhVe.lineWidth = 2.2 * tiLeNghich;
        nguCanhVe.stroke();
        nguCanhVe.khoiPhucDuLieu();
      }

      // Trạm: vòng định vị xanh và dấu thập y tế, tương tự ký hiệu trên bản đồ.
      if (tram) {
        const size = 10.5 * tiLeNghich;
        nguCanhVe.save();
        nguCanhVe.beginPath();
        nguCanhVe.arc(dinh.x, dinh.y, 18 * tiLeNghich, 0, Math.PI * 2);
        nguCanhVe.fillStyle = 'rgba(37, 99, 235, 0.07)';
        nguCanhVe.fill();
        nguCanhVe.strokeStyle = 'rgba(37, 99, 235, 0.28)';
        nguCanhVe.lineWidth = 1.15 * tiLeNghich;
        nguCanhVe.stroke();

        nguCanhVe.beginPath();
        nguCanhVe.arc(dinh.x, dinh.y, size, 0, Math.PI * 2);
        nguCanhVe.fillStyle = '#2563eb';
        nguCanhVe.fill();
        nguCanhVe.strokeStyle = '#ffffff';
        nguCanhVe.lineWidth = 2.4 * tiLeNghich;
        nguCanhVe.stroke();

        nguCanhVe.fillStyle = '#ffffff';
        const arm = 5.4 * tiLeNghich;
        const thick = 2.25 * tiLeNghich;
        nguCanhVe.fillRect(dinh.x - arm, dinh.y - thick * 0.5, arm * 2, thick);
        nguCanhVe.fillRect(dinh.x - thick * 0.5, dinh.y - arm, thick, arm * 2);

        const dotGap = 5.5 * tiLeNghich;
        const toaDoChamDauX = dinh.x - ((tram.sucChua - 1) * dotGap) * 0.5;
        for (let i = 0; i < tram.sucChua; i++) {
          nguCanhVe.beginPath();
          nguCanhVe.arc(toaDoChamDauX + i * dotGap, dinh.y + size + 4.4 * tiLeNghich, 2.0 * tiLeNghich, 0, Math.PI * 2);
          nguCanhVe.fillStyle = i < tram.available ? '#0f766e' : '#cbd5e1';
          nguCanhVe.fill();
        }
        nguCanhVe.khoiPhucDuLieu();
      } else if (taiNan) {
        // Tai nạn: tâm đỏ và hai vòng cảnh báo mảnh để dễ nhận biết trên nền sáng.
        const resolved = taiNan.trangThai === TRANG_THAI_TAI_NAN.DA_GIAI_QUYET;
        const banKinh = 9.2 * tiLeNghich;
        nguCanhVe.save();
        for (const banKinhVong of [14.5, 19]) {
          nguCanhVe.beginPath();
          nguCanhVe.arc(dinh.x, dinh.y, banKinhVong * tiLeNghich, 0, Math.PI * 2);
          nguCanhVe.strokeStyle = resolved ? 'rgba(15, 118, 110, 0.20)' : 'rgba(220, 38, 38, 0.22)';
          nguCanhVe.lineWidth = 1.15 * tiLeNghich;
          nguCanhVe.stroke();
        }
        nguCanhVe.beginPath();
        nguCanhVe.arc(dinh.x, dinh.y, banKinh, 0, Math.PI * 2);
        nguCanhVe.fillStyle = resolved ? '#0f766e' : '#dc2626';
        nguCanhVe.fill();
        nguCanhVe.strokeStyle = '#ffffff';
        nguCanhVe.lineWidth = 2.3 * tiLeNghich;
        nguCanhVe.stroke();
        nguCanhVe.fillStyle = '#ffffff';
        if (resolved) {
          nguCanhVe.font = `800 ${11 * tiLeNghich}px system-ui, sans-serif`;
          nguCanhVe.textAlign = 'center';
          nguCanhVe.textBaseline = 'middle';
          nguCanhVe.fillText('✓', dinh.x, dinh.y + 0.5 * tiLeNghich);
        } else {
          const arm = 4.7 * tiLeNghich;
          const thick = 2.0 * tiLeNghich;
          nguCanhVe.fillRect(dinh.x - arm, dinh.y - thick * 0.5, arm * 2, thick);
          nguCanhVe.fillRect(dinh.x - thick * 0.5, dinh.y - arm, thick, arm);
        }
        nguCanhVe.khoiPhucDuLieu();
      } else if (dinh.laGiaoLo) {
        const banKinh = 5.7 * tiLeNghich;
        nguCanhVe.save();
        nguCanhVe.beginPath();
        nguCanhVe.arc(dinh.x, dinh.y, banKinh, 0, Math.PI * 2);
        nguCanhVe.fillStyle = giaoDienToi ? '#26364c' : '#ffffff';
        nguCanhVe.fill();
        nguCanhVe.strokeStyle = giaoDienToi ? '#9aabc0' : '#64748b';
        nguCanhVe.lineWidth = 1.8 * tiLeNghich;
        nguCanhVe.stroke();
        nguCanhVe.khoiPhucDuLieu();
      } else {
        const banKinh = 5.2 * tiLeNghich;
        nguCanhVe.save();
        nguCanhVe.beginPath();
        nguCanhVe.arc(dinh.x, dinh.y, banKinh, 0, Math.PI * 2);
        nguCanhVe.fillStyle = dangDuocChon ? '#2563eb' : (giaoDienToi ? '#1b2a40' : '#ffffff');
        nguCanhVe.fill();
        nguCanhVe.strokeStyle = dangDuocChon ? '#ffffff' : (giaoDienToi ? '#a8b9cf' : '#475569');
        nguCanhVe.lineWidth = 1.7 * tiLeNghich;
        nguCanhVe.stroke();
        nguCanhVe.khoiPhucDuLieu();
      }

      if (gocNhin.scale < 0.34) continue;
      nguCanhVe.save();
      nguCanhVe.translate(dinh.x, dinh.y);
      nguCanhVe.scale(tiLeNghich, tiLeNghich);

      if (tram) {
        this.veNhanTaiViTri(nguCanhVe, 0, -23, `TRẠM ${tram.number} · ${dinh.label}`, '#ffffff', '#2563eb', '#1d4ed8');
      } else if (taiNan) {
        const resolved = taiNan.trangThai === TRANG_THAI_TAI_NAN.DA_GIAI_QUYET;
        let label = resolved
          ? `ĐÃ CỨU ${taiNan.soBenhNhanDaCuu}/${taiNan.tongSoBenhNhan}`
          : `${taiNan.soBenhNhanConLai} NGƯỜI BỊ THƯƠNG`;
        if (taiNan.nguon === 'random') label = `🎲 ${label}`;
        if (!resolved && taiNan.soBenhNhanDangCho > 0) label += ` · CHỜ ${taiNan.soBenhNhanDangCho}`;
        this.veNhanTaiViTri(nguCanhVe, 0, -22, label, '#ffffff', resolved ? '#0f766e' : '#dc2626', resolved ? '#0f766e' : '#b91c1c');
      } else if (!dinh.hideLabel) {
        const mauNhan = dinh.laGiaoLo ? '#92400e' : '#344054';
        this.veNhanTaiViTri(nguCanhVe, 0, -12, dinh.label, mauNhan, 'rgba(255,255,255,0.96)', '#cbd5e1');
      }

      if (laDiemDauDuongDi || laDiemCuoiDuongDi) {
        this.veNhanTaiViTri(nguCanhVe, 0, tram ? -43 : taiNan ? -42 : -30,
          laDiemDauDuongDi ? 'ĐIỂM ĐẦU' : 'ĐIỂM ĐÍCH', '#ffffff', '#d97706', '#b45309');
      }
      nguCanhVe.khoiPhucDuLieu();
    }
  }

  veTaiNanTrenCanh(nguCanhVe, gocNhin, trangThai, nowMs) {
    const tiLeNghich = 1 / gocNhin.scale;
    const pulse = (Math.sin(nowMs * 0.0055) + 1) * 0.5;

    for (const taiNan of trangThai.danhSachTaiNan) {
      if (taiNan.loaiViTri !== 'edge' || !taiNan.position) continue;
      const { x, y } = taiNan.position;
      const resolved = taiNan.trangThai === TRANG_THAI_TAI_NAN.DA_GIAI_QUYET;
      const color = resolved ? '#0f766e' : '#dc2626';

      nguCanhVe.save();
      nguCanhVe.beginPath();
      nguCanhVe.arc(x, y, (17 + pulse * 7) * tiLeNghich, 0, Math.PI * 2);
      nguCanhVe.fillStyle = resolved ? 'rgba(15, 118, 110, 0.07)' : `rgba(220, 38, 38, ${(0.15 * (1 - pulse * 0.45)).toFixed(3)})`;
      nguCanhVe.fill();
      nguCanhVe.strokeStyle = resolved ? 'rgba(15, 118, 110, 0.30)' : 'rgba(220, 38, 38, 0.42)';
      nguCanhVe.lineWidth = 1.4 * tiLeNghich;
      nguCanhVe.stroke();

      nguCanhVe.beginPath();
      nguCanhVe.arc(x, y, 8.8 * tiLeNghich, 0, Math.PI * 2);
      nguCanhVe.fillStyle = color;
      nguCanhVe.fill();
      nguCanhVe.strokeStyle = '#ffffff';
      nguCanhVe.lineWidth = 2.2 * tiLeNghich;
      nguCanhVe.stroke();
      nguCanhVe.fillStyle = '#ffffff';
      if (resolved) {
        nguCanhVe.font = `800 ${11 * tiLeNghich}px system-ui, sans-serif`;
        nguCanhVe.textAlign = 'center';
        nguCanhVe.textBaseline = 'middle';
        nguCanhVe.fillText('✓', x, y + 0.5 * tiLeNghich);
      } else {
        nguCanhVe.fillRect(x - 4.6 * tiLeNghich, y - 1.1 * tiLeNghich, 9.2 * tiLeNghich, 2.2 * tiLeNghich);
        nguCanhVe.fillRect(x - 1.1 * tiLeNghich, y - 4.6 * tiLeNghich, 2.2 * tiLeNghich, 9.2 * tiLeNghich);
      }
      nguCanhVe.khoiPhucDuLieu();

      if (gocNhin.scale < 0.34) continue;
      const label = resolved
        ? `ĐÃ CỨU ${taiNan.soBenhNhanDaCuu}/${taiNan.tongSoBenhNhan}`
        : `${taiNan.soBenhNhanConLai} NGƯỜI · TRÊN ĐƯỜNG`;
      this.veNhanTaiViTri(
        nguCanhVe,
        x,
        y - 23 * tiLeNghich,
        label,
        '#ffffff',
        resolved ? '#0f766e' : '#dc2626',
        resolved ? '#0f766e' : '#b91c1c'
      );
    }
  }

  veCacVongNoiBat(nguCanhVe, gocNhin, trangThai, nowMs) {
    if (trangThai.cacVongNoiBat.length === 0) return;
    const tiLeNghich = 1 / gocNhin.scale;

    trangThai.cacVongNoiBat = trangThai.cacVongNoiBat.filter((r) => nowMs - r.thoiDiemTao < r.thoiLuongMs);
    for (const ring of trangThai.cacVongNoiBat) {
      const t = (nowMs - ring.thoiDiemTao) / ring.thoiLuongMs;
      const ease = 1 - Math.pow(1 - t, 3);
      const banKinh = (8 + ease * 28) * tiLeNghich;
      const alpha = Math.max(0, 1 - t);

      nguCanhVe.save();
      nguCanhVe.beginPath();
      nguCanhVe.arc(ring.x, ring.y, banKinh, 0, Math.PI * 2);
      nguCanhVe.strokeStyle = `rgba(251, 191, 36, ${(alpha * 0.95).toFixed(3)})`;
      nguCanhVe.lineWidth = 2.6 * tiLeNghich;
      nguCanhVe.stroke();

      nguCanhVe.beginPath();
      nguCanhVe.arc(ring.x, ring.y, banKinh * 0.55, 0, Math.PI * 2);
      nguCanhVe.fillStyle = `rgba(251, 191, 36, ${(alpha * 0.25).toFixed(3)})`;
      nguCanhVe.fill();
      nguCanhVe.khoiPhucDuLieu();
    }
  }

  veDoiXe(nguCanhVe, gocNhin, trangThai, nowMs) {
    const tiLeNghich = 1 / gocNhin.scale;
    const flash = Math.floor(nowMs / 170) % 2 === 0;
    const cacXeDangHienThi = trangThai.doiXe.filter((xe) => xe.giaiDoan !== GIAI_DOAN_XE.SAN_SANG);
    const occupied = [];

    cacXeDangHienThi.forEach((xe) => {
      const taiHienTruong = xe.giaiDoan === GIAI_DOAN_XE.TAI_HIEN_TRUONG;
      const dangQuayVe = xe.giaiDoan === GIAI_DOAN_XE.DANG_QUAY_VE;
      const mauLoTrinh = taiHienTruong ? '#d97706' : (dangQuayVe ? '#0f8b8d' : '#315fc6');

      let x = xe.x;
      let y = xe.y;
      let overlap = 0;
      for (const other of occupied) {
        if (Math.hypot(other.x - x, other.y - y) < 25 * tiLeNghich) overlap++;
      }
      if (overlap) {
        const side = overlap % 2 ? 1 : -1;
        const shift = Math.ceil(overlap / 2) * 8 * tiLeNghich * side;
        x += Math.cos(xe.gocNghieng + Math.PI * 0.5) * shift;
        y += Math.sin(xe.gocNghieng + Math.PI * 0.5) * shift;
      }
      occupied.push({ x, y });

      nguCanhVe.save();
      nguCanhVe.translate(x, y);

      // Glow nhẹ và vòng tiến độ sơ cứu.
      nguCanhVe.beginPath();
      nguCanhVe.arc(0, 0, 15 * tiLeNghich, 0, Math.PI * 2);
      nguCanhVe.fillStyle = `${mauLoTrinh}18`;
      nguCanhVe.fill();
      if (taiHienTruong) {
        const progress = Math.min(1, xe.thoiGianTaiHienTruongPhut / 0.35);
        nguCanhVe.beginPath();
        nguCanhVe.arc(0, 0, 17 * tiLeNghich, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * progress);
        nguCanhVe.strokeStyle = xe.nhiemVuHoanTat ? '#0f766e' : '#d97706';
        nguCanhVe.lineWidth = 2.5 * tiLeNghich;
        nguCanhVe.stroke();
      }

      // Xe cứu thương nhìn từ trên xuống: thân trắng, viền đỏ, dấu thập y tế và đèn nhấp nháy.
      nguCanhVe.save();
      nguCanhVe.rotate(xe.gocNghieng);
      const w = 24 * tiLeNghich;
      const h = 14 * tiLeNghich;
      nguCanhVe.shadowColor = 'rgba(15, 23, 42, 0.22)';
      nguCanhVe.shadowBlur = 5 * tiLeNghich;
      this.veHinhChuNhatGocTron(nguCanhVe, -w * 0.5, -h * 0.5, w, h, 3.2 * tiLeNghich);
      nguCanhVe.fillStyle = '#ffffff';
      nguCanhVe.fill();
      nguCanhVe.shadowColor = 'transparent';
      nguCanhVe.strokeStyle = '#2563eb';
      nguCanhVe.lineWidth = 1.8 * tiLeNghich;
      nguCanhVe.stroke();

      // Cabin/windshield phía đầu xe.
      this.veHinhChuNhatGocTron(nguCanhVe, w * 0.15, -h * 0.34, w * 0.25, h * 0.68, 1.5 * tiLeNghich);
      nguCanhVe.fillStyle = '#bfdbfe';
      nguCanhVe.fill();
      nguCanhVe.strokeStyle = '#64748b';
      nguCanhVe.lineWidth = 0.7 * tiLeNghich;
      nguCanhVe.stroke();

      // Dấu thập đỏ trên thân xe.
      nguCanhVe.fillStyle = '#2563eb';
      const arm = 3.4 * tiLeNghich;
      const thick = 1.55 * tiLeNghich;
      nguCanhVe.fillRect(-w * 0.22 - arm, -thick * 0.5, arm * 2, thick);
      nguCanhVe.fillRect(-w * 0.22 - thick * 0.5, -arm, thick, arm * 2);

      // Đèn nóc xanh/đỏ nhấp nháy.
      nguCanhVe.fillStyle = flash ? '#ef4444' : '#2563eb';
      this.veHinhChuNhatGocTron(nguCanhVe, -w * 0.08, -h * 0.52, w * 0.18, 2.5 * tiLeNghich, 1 * tiLeNghich);
      nguCanhVe.fill();
      nguCanhVe.fillStyle = flash ? '#2563eb' : '#ef4444';
      this.veHinhChuNhatGocTron(nguCanhVe, w * 0.10, -h * 0.52, w * 0.18, 2.5 * tiLeNghich, 1 * tiLeNghich);
      nguCanhVe.fill();
      nguCanhVe.khoiPhucDuLieu();

      let tag = `${xe.id} → ${xe.nhanTaiNanDich || ''}`;
      if (taiHienTruong) tag = `${xe.id} · TIẾP NHẬN BỆNH NHÂN`;
      if (dangQuayVe) tag = `${xe.id} · VỀ BỆNH VIỆN S${xe.soThuTuTramGoc}`;
      this.veNhanTaiViTri(nguCanhVe, 0, overlap % 2 ? 21 : -20, tag, '#1f2937', 'rgba(255,255,255,0.97)', mauLoTrinh);
      nguCanhVe.khoiPhucDuLieu();
    });
  }

  veVungChon(nguCanhVe, gocNhin, vungChon) {
    const tiLeNghich = 1 / gocNhin.scale;
    const x = Math.min(vungChon.x1, vungChon.x2);
    const y = Math.min(vungChon.y1, vungChon.y2);
    const w = Math.abs(vungChon.x2 - vungChon.x1);
    const h = Math.abs(vungChon.y2 - vungChon.y1);

    nguCanhVe.save();
    nguCanhVe.fillStyle = 'rgba(56, 189, 248, 0.12)';
    nguCanhVe.strokeStyle = '#2563eb';
    nguCanhVe.lineWidth = 1.4 * tiLeNghich;
    nguCanhVe.setLineDash([5 * tiLeNghich, 4 * tiLeNghich]);
    nguCanhVe.fillRect(x, y, w, h);
    nguCanhVe.strokeRect(x, y, w, h);
    nguCanhVe.khoiPhucDuLieu();
  }

  veThongTinCanhDangTro(nguCanhVe, gocNhin, trangThai) {
    const e = trangThai.doThi.canh(trangThai.maCanhDangTro);
    if (!e) return;
    const u = trangThai.doThi.dinh(e.u);
    const v = trangThai.doThi.dinh(e.v);
    if (!u || !v) return;

    const spec = layThongSoLoaiDuong(e.tenLoaiDuong);
    const tamManHinh = gocNhin.doiToaDoTheGioiSangManHinh((u.x + v.x) * 0.5, (u.y + v.y) * 0.5);
    const noiDung = `${u.label} – ${v.label} · ${spec.nhanTiengViet} (${e.speedKmh} km/h) · ${e.lengthKm.toFixed(2)} km · ${e.timeMin.toFixed(2)} phút`;

    nguCanhVe.save();
    nguCanhVe.translate(tamManHinh.x, tamManHinh.y - 22);
    this.veNhanDangVien(nguCanhVe, noiDung, '#1f2937', 'rgba(255,255,255,0.98)', spec.color);
    nguCanhVe.khoiPhucDuLieu();
  }

  veNhanDangVien(nguCanhVe, noiDung, mauChu, mauNen, mauVien = 'rgba(148, 163, 184, 0.4)') {
    const colors = layMauNhanTheoGiaoDien(mauChu, mauNen, mauVien);
    mauChu = colors.mauChu;
    mauNen = colors.mauNen;
    mauVien = colors.mauVien;
    nguCanhVe.font = '600 11px "Be Vietnam Pro", Inter, sans-serif';
    const tw = nguCanhVe.measureText(noiDung).width;
    const pw = tw + 14;
    const ph = 22;
    nguCanhVe.fillStyle = mauNen;
    nguCanhVe.strokeStyle = mauVien;
    nguCanhVe.lineWidth = 1.2;
    this.veHinhChuNhatGocTron(nguCanhVe, 0, -ph * 0.5, pw, ph, 6);
    nguCanhVe.fill();
    nguCanhVe.stroke();
    nguCanhVe.fillStyle = mauChu;
    nguCanhVe.textAlign = 'left';
    nguCanhVe.textBaseline = 'middle';
    nguCanhVe.fillText(noiDung, 7, 0.5);
  }

  veNhanTaiViTri(nguCanhVe, cx, cy, noiDung, mauChu, mauNen, mauVien) {
    const colors = layMauNhanTheoGiaoDien(mauChu, mauNen, mauVien);
    mauChu = colors.mauChu;
    mauNen = colors.mauNen;
    mauVien = colors.mauVien;
    nguCanhVe.font = '600 10.5px "Be Vietnam Pro", Inter, sans-serif';
    const tw = nguCanhVe.measureText(noiDung).width;
    const pw = tw + 12;
    const ph = 18;
    nguCanhVe.save();
    nguCanhVe.shadowColor = 'rgba(15, 23, 42, 0.14)';
    nguCanhVe.shadowBlur = 4;
    nguCanhVe.shadowOffsetY = 1;
    nguCanhVe.fillStyle = mauNen;
    nguCanhVe.strokeStyle = mauVien;
    nguCanhVe.lineWidth = 1.1;
    this.veHinhChuNhatGocTron(nguCanhVe, cx - pw * 0.5, cy - ph * 0.5, pw, ph, 5);
    nguCanhVe.fill();
    nguCanhVe.stroke();
    nguCanhVe.fillStyle = mauChu;
    nguCanhVe.textAlign = 'center';
    nguCanhVe.textBaseline = 'middle';
    nguCanhVe.fillText(noiDung, cx, cy + 0.5);
    nguCanhVe.khoiPhucDuLieu();
  }

  veHinhChuNhatGocTron(nguCanhVe, x, y, w, h, r) {
    const rad = Math.min(r, w * 0.5, h * 0.5);
    nguCanhVe.beginPath();
    nguCanhVe.moveTo(x + rad, y);
    nguCanhVe.arcTo(x + w, y, x + w, y + h, rad);
    nguCanhVe.arcTo(x + w, y + h, x, y + h, rad);
    nguCanhVe.arcTo(x, y + h, x, y, rad);
    nguCanhVe.arcTo(x, y, x + w, y, rad);
    nguCanhVe.closePath();
  }
}
