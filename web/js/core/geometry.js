// geometry.js — Hình học phẳng 2D, quy đổi tỉ lệ (60px = 1km), 3 cấp đường và tìm giao điểm đoạn thẳng.

export const EPS = 1e-6;
export const SO_PIXEL_MOI_KM = 60.0;
export const SO_KM_MOI_PIXEL = 1.0 / SO_PIXEL_MOI_KM;
export const SO_PHUT_MOI_GIO = 60.0;

export const BAN_KINH_GOP = 12.0;   // Bán kính gộp giao điểm & đỉnh gần nhau (12px)
export const BAN_KINH_NGA_BA = 10.0;   // Bán kính tự tách ngã ba khi bấm gần thân cạnh (10px)
export const KICH_THUOC_LUOI_PHU = 25;
export const KICH_THUOC_LUOI_CHINH = 100;

export const CAC_LOAI_DUONG = {
  highway: {
    code: 2,
    key: 'highway',
    nhanTiengViet: 'Cao tốc',
    nhanNgan: 'Cao tốc 80',
    speedKmh: 80,
    color: '#E8D69B',       // Vàng kem ấm (Warm Cream/Sand Yellow)
  },
  main: {
    code: 1,
    key: 'main',
    nhanTiengViet: 'Đường chính',
    nhanNgan: 'Chính 50',
    speedKmh: 50,
    color: '#cbd5e1',
  },
  local: {
    code: 0,
    key: 'local',
    nhanTiengViet: 'Đường nhánh',
    nhanNgan: 'Nhánh 30',
    speedKmh: 30,
    color: '#64748b',
  },
};

export function layThongSoLoaiDuong(maKhoaHoacMa) {
  if (typeof maKhoaHoacMa === 'number') {
    if (maKhoaHoacMa === 2) return CAC_LOAI_DUONG.highway;
    if (maKhoaHoacMa === 1) return CAC_LOAI_DUONG.main;
    return CAC_LOAI_DUONG.local;
  }
  const key = String(maKhoaHoacMa || 'main');
  if (key === 'highway') return CAC_LOAI_DUONG.highway;
  if (key === 'main') return CAC_LOAI_DUONG.main;
  if (key === 'local') return CAC_LOAI_DUONG.local;
  return CAC_LOAI_DUONG.local;
}

export function khoangCach(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function cungMotDiem(a, b, eps = EPS) {
  return khoangCach(a, b) < eps;
}

export function tichCoHuongBaDiem(o, a, b) {
  return (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
}

export function khoangCachCoDauToiDuongThang(a, b, p) {
  const len = khoangCach(a, b);
  if (len < EPS) return khoangCach(a, p);
  return tichCoHuongBaDiem(a, b, p) / len;
}

export function thamSoHinhChieu(a, b, p) {
  const abx = b.x - a.x;
  const aby = b.y - a.y;
  const len2 = abx * abx + aby * aby;
  if (len2 < EPS * EPS) return 0;
  return ((p.x - a.x) * abx + (p.y - a.y) * aby) / len2;
}

// Chiếu vuông góc P lên đoạn AB (kẹp lambda trong [0, 1]) — phục vụ tách ngã ba <= 10px & hit-test.
export function diemGanNhatTrenDoan(a, b, p) {
  const tTho = thamSoHinhChieu(a, b, p);
  const lambda = Math.max(0, Math.min(1, tTho));
  const diem = {
    x: a.x + (b.x - a.x) * lambda,
    y: a.y + (b.y - a.y) * lambda,
  };
  return {
    diem,
    lambda,
    lambdaTho: tTho,
    dist: khoangCach(p, diem),
  };
}

export function chieuDaiDuongGhep(danhSachDiem) {
  if (!Array.isArray(danhSachDiem) || danhSachDiem.length < 2) return 0;
  let tong = 0;
  for (let i = 1; i < danhSachDiem.length; i += 1) tong += khoangCach(danhSachDiem[i - 1], danhSachDiem[i]);
  return tong;
}

// Chieu diem len polyline; fraction la ti le theo chieu dai hinh hoc tu dau den cuoi.
export function diemGanNhatTrenDuongGhep(danhSachDiem, diem) {
  if (!Array.isArray(danhSachDiem) || danhSachDiem.length < 2) return null;
  const tongChieuDai = chieuDaiDuongGhep(danhSachDiem);
  if (tongChieuDai < EPS) return null;

  let quangDuongDaDi = 0;
  let best = null;
  for (let i = 1; i < danhSachDiem.length; i += 1) {
    const a = danhSachDiem[i - 1];
    const b = danhSachDiem[i];
    const chieuDaiDoan = khoangCach(a, b);
    const projection = diemGanNhatTrenDoan(a, b, diem);
    if (!best || projection.dist < best.dist) {
      best = {
        diem: projection.diem,
        dist: projection.dist,
        tiLe: (quangDuongDaDi + chieuDaiDoan * projection.lambda) / tongChieuDai,
        chiSoDoan: i - 1,
      };
    }
    quangDuongDaDi += chieuDaiDoan;
  }
  return best;
}

export function diemTaiTiLeDuongGhep(danhSachDiem, tiLe) {
  if (!Array.isArray(danhSachDiem) || danhSachDiem.length < 2) return null;
  const tongChieuDai = chieuDaiDuongGhep(danhSachDiem);
  if (tongChieuDai < EPS) return { ...danhSachDiem[0] };
  const dich = Math.max(0, Math.min(1, Number(tiLe))) * tongChieuDai;
  let quangDuongDaDi = 0;
  for (let i = 1; i < danhSachDiem.length; i += 1) {
    const a = danhSachDiem[i - 1];
    const b = danhSachDiem[i];
    const chieuDaiDoan = khoangCach(a, b);
    if (quangDuongDaDi + chieuDaiDoan >= dich || i === danhSachDiem.length - 1) {
      const ratio = chieuDaiDoan > EPS ? (dich - quangDuongDaDi) / chieuDaiDoan : 0;
      return { x: a.x + (b.x - a.x) * ratio, y: a.y + (b.y - a.y) * ratio };
    }
    quangDuongDaDi += chieuDaiDoan;
  }
  return { ...danhSachDiem[danhSachDiem.length - 1] };
}

export function diemNamTrongLongDoan(a, b, p, tol = EPS) {
  const len = khoangCach(a, b);
  if (len < EPS) return { daBatDuoc: false, lambda: 0 };
  if (Math.abs(khoangCachCoDauToiDuongThang(a, b, p)) > tol) return { daBatDuoc: false, lambda: 0 };
  const lambda = thamSoHinhChieu(a, b, p);
  if (lambda * len <= tol || (1 - lambda) * len <= tol) return { daBatDuoc: false, lambda: 0 };
  return { daBatDuoc: true, lambda };
}

export function diemNamTrenDoan(a, b, p, tol = EPS) {
  if (cungMotDiem(a, p, tol) || cungMotDiem(b, p, tol)) return true;
  return diemNamTrongLongDoan(a, b, p, tol).daBatDuoc;
}

function traiDauRoRang(u, v) {
  return (u > EPS && v < -EPS) || (u < -EPS && v > EPS);
}

// Kiểm tra quan hệ giao cắt giữa 2 đoạn thẳng AB và CD trong O(1).
export function giaoHaiDuongThang(a, b, c, d) {
  const lenAB = khoangCach(a, b);
  const lenCD = khoangCach(c, d);
  if (lenAB < EPS || lenCD < EPS) {
    return { quanHe: 'khongGiao', diem: { x: 0, y: 0 }, lambda: 0, mu: 0 };
  }

  const d1 = khoangCachCoDauToiDuongThang(a, b, c);
  const d2 = khoangCachCoDauToiDuongThang(a, b, d);
  const d3 = khoangCachCoDauToiDuongThang(c, d, a);
  const d4 = khoangCachCoDauToiDuongThang(c, d, b);

  // Thẳng hàng
  if (Math.abs(d1) <= EPS && Math.abs(d2) <= EPS) {
    const t1 = thamSoHinhChieu(a, b, c);
    const t2 = thamSoHinhChieu(a, b, d);
    const lo = Math.max(0, Math.min(t1, t2));
    const hi = Math.min(1, Math.max(t1, t2));
    const chieuDaiChongLan = (hi - lo) * lenAB;
    if (chieuDaiChongLan > EPS) {
      return { quanHe: 'chongLan', diem: { x: 0, y: 0 }, lambda: lo, mu: 0 };
    }
    if (chieuDaiChongLan >= -EPS) {
      return {
        quanHe: 'chamDauMut',
        diem: { x: a.x + (b.x - a.x) * lo, y: a.y + (b.y - a.y) * lo },
        lambda: lo,
        mu: 0,
      };
    }
    return { quanHe: 'khongGiao', diem: { x: 0, y: 0 }, lambda: 0, mu: 0 };
  }

  // Cắt chéo thật sự tại phần trong của cả 2 đoạn (chữ X)
  if (traiDauRoRang(d1, d2) && traiDauRoRang(d3, d4)) {
    const mu = d1 / (d1 - d2);
    const lambda = d3 / (d3 - d4);
    return {
      quanHe: 'catTrong',
      diem: { x: a.x + (b.x - a.x) * lambda, y: a.y + (b.y - a.y) * lambda },
      lambda,
      mu,
    };
  }

  // Chạm nhau tại đầu mút (chữ T / chữ V)
  if (diemNamTrenDoan(a, b, c)) return { quanHe: 'chamDauMut', diem: { ...c }, lambda: thamSoHinhChieu(a, b, c), mu: 0 };
  if (diemNamTrenDoan(a, b, d)) return { quanHe: 'chamDauMut', diem: { ...d }, lambda: thamSoHinhChieu(a, b, d), mu: 1 };
  if (diemNamTrenDoan(c, d, a)) return { quanHe: 'chamDauMut', diem: { ...a }, lambda: 0, mu: thamSoHinhChieu(c, d, a) };
  if (diemNamTrenDoan(c, d, b)) return { quanHe: 'chamDauMut', diem: { ...b }, lambda: 1, mu: thamSoHinhChieu(c, d, b) };

  return { quanHe: 'khongGiao', diem: { x: 0, y: 0 }, lambda: 0, mu: 0 };
}

export function doiPixelSangKm(khoangCachPx) {
  return khoangCachPx * SO_KM_MOI_PIXEL;
}

export function tinhThoiGianDiGio(lengthKm, speedKmh) {
  return lengthKm / speedKmh;
}

export function tinhThoiGianDiPhut(lengthKm, speedKmh) {
  return (lengthKm / speedKmh) * SO_PHUT_MOI_GIO;
}

export function batDiemTheoLuoi(x, y, step = KICH_THUOC_LUOI_PHU) {
  return {
    x: Math.round(x / step) * step,
    y: Math.round(y / step) * step,
  };
}
