// planar_insert.js — Đồ thị phẳng G=(V,E), tách ngã ba <= 10px & tự tách/gộp giao điểm phẳng bán kính 12px
// Chuyển ngữ logic từ C++ sang JavaScript; một số chi tiết triển khai khác nhau.

import {
  EPS,
  BAN_KINH_GOP,
  BAN_KINH_NGA_BA,
  layThongSoLoaiDuong,
  khoangCach,
  chieuDaiDuongGhep,
  cungMotDiem,
  thamSoHinhChieu,
  diemGanNhatTrenDoan,
  diemNamTrongLongDoan,
  giaoHaiDuongThang,
  doiPixelSangKm,
  tinhThoiGianDiGio,
  tinhThoiGianDiPhut,
} from './geometry.js';


function tachDuongGhepTheoTiLe(danhSachDiem, tiLe) {
  if (!Array.isArray(danhSachDiem) || danhSachDiem.length < 2) {
    throw new Error('Cạnh không có hình học hợp lệ để đặt tai nạn.');
  }

  const tong = chieuDaiDuongGhep(danhSachDiem);
  if (tong <= EPS) throw new Error('Không thể đặt tai nạn trên cạnh có độ dài bằng 0.');

  const dich = Math.max(0, Math.min(1, tiLe)) * tong;
  let quangDuongDaDi = 0;
  for (let i = 1; i < danhSachDiem.length; i += 1) {
    const a = danhSachDiem[i - 1];
    const b = danhSachDiem[i];
    const chieuDaiDoan = khoangCach(a, b);
    if (quangDuongDaDi + chieuDaiDoan >= dich || i === danhSachDiem.length - 1) {
      const local = chieuDaiDoan > EPS ? (dich - quangDuongDaDi) / chieuDaiDoan : 0;
      const diem = {
        x: a.x + (b.x - a.x) * local,
        y: a.y + (b.y - a.y) * local,
      };
      const left = danhSachDiem.slice(0, i).map((p) => ({ ...p }));
      left.push(diem);
      const right = [diem, ...danhSachDiem.slice(i).map((p) => ({ ...p }))];
      return { left, right, diem, tongChieuDai: tong, chieuDaiDaTach: dich };
    }
    quangDuongDaDi += chieuDaiDoan;
  }

  throw new Error('Không tìm được vị trí chia cạnh.');
}

export function taoNhanKieuExcel(index) {
  let s = '';
  let n = index + 1;
  while (n > 0) {
    const r = (n - 1) % 26;
    s = String.fromCharCode(65 + r) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}

export class DoThiPhang {
  constructor() {
    this.cacDinh = new Map(); // id -> { id, label, x, y, isIntersection }
    this.cacCanh = new Map(); // id -> { id, u, v, type, tenLoaiDuong, speedKmh, lengthKm, thoiGianGio, timeMin }
    this.danhSachKe = new Map();   // nodeId -> Set<edgeId>
    this.maDinhTiepTheo = 0;
    this.maCanhTiepTheo = 0;
    this.soThuTuNhanTuDong = 0;
    this.soThuTuGiaoLo = 0;
  }

  nhanTuDongTiepTheo() {
    while (true) {
      const label = taoNhanKieuExcel(this.soThuTuNhanTuDong++);
      if (label === 'I') continue; // Tránh trùng ký hiệu giao lộ I1, I2...
      let used = false;
      for (const n of this.cacDinh.values()) {
        if (n.label === label) {
          used = true;
          break;
        }
      }
      if (!used) return label;
    }
  }

  nhanGiaoLoTiepTheo() {
    this.soThuTuGiaoLo += 1;
    return `I${this.soThuTuGiaoLo}`;
  }

  coDinh(id) {
    return this.cacDinh.has(id);
  }

  coCanh(id) {
    return this.cacCanh.has(id);
  }

  dinh(id) {
    return this.cacDinh.get(id) || null;
  }

  canh(id) {
    return this.cacCanh.get(id) || null;
  }

  bacDinh(maDinh) {
    const s = this.danhSachKe.get(maDinh);
    return s ? s.size : 0;
  }

  danhSachCanhLienKe(maDinh) {
    const s = this.danhSachKe.get(maDinh);
    return s ? Array.from(s) : [];
  }

  danhSachDinh() {
    return Array.from(this.cacDinh.values()).sort((a, b) => a.id - b.id);
  }

  danhSachCanh() {
    return Array.from(this.cacCanh.values()).sort((a, b) => a.id - b.id);
  }

  timCanh(u, v) {
    const taiNan = this.danhSachKe.get(u);
    if (!taiNan) return -1;
    for (const eid of taiNan) {
      const e = this.cacCanh.get(eid);
      if (e && ((e.u === u && e.v === v) || (e.u === v && e.v === u))) {
        return eid;
      }
    }
    return -1;
  }

  timDinhGan(p, banKinh = BAN_KINH_GOP, danhSachMaBoQua = null) {
    let maTotNhat = -1;
    let khoangCachTotNhat = banKinh;
    for (const n of this.cacDinh.values()) {
      if (danhSachMaBoQua && danhSachMaBoQua.has(n.id)) continue;
      const d = khoangCach(n, p);
      if (d <= khoangCachTotNhat) {
        khoangCachTotNhat = d;
        maTotNhat = n.id;
      }
    }
    return maTotNhat;
  }

  themDinh(x, y, label = null, laGiaoLo = false) {
    if (!Number.isFinite(x) || !Number.isFinite(y)) {
      throw new Error('Tọa độ đỉnh không hợp lệ');
    }
    for (const n of this.cacDinh.values()) {
      if (cungMotDiem(n, { x, y }, 0.5)) {
        throw new Error(`Đã có đỉnh '${n.label}' tại vị trí này`);
      }
    }
    const id = this.maDinhTiepTheo++;
    const nodeObj = {
      id,
      label: label || this.nhanTuDongTiepTheo(),
      x: Math.round(x * 100) / 100,
      y: Math.round(y * 100) / 100,
      laGiaoLo: Boolean(laGiaoLo),
    };
    this.cacDinh.set(id, nodeObj);
    this.danhSachKe.set(id, new Set());
    return id;
  }

  diChuyenDinh(maDinh, x, y, tinhLaiCacCanh = true) {
    const n = this.cacDinh.get(maDinh);
    if (!n) throw new Error(`Không tồn tại đỉnh id ${maDinh}`);
    if (!Number.isFinite(x) || !Number.isFinite(y)) {
      throw new Error('Tọa độ X, Y không hợp lệ');
    }
    n.x = Math.round(x * 100) / 100;
    n.y = Math.round(y * 100) / 100;
    if (tinhLaiCacCanh) {
      const taiNan = this.danhSachKe.get(maDinh);
      if (taiNan) {
        for (const eid of taiNan) {
          const e = this.cacCanh.get(eid);
          if (!e) continue;
          const nu = this.cacDinh.get(e.u);
          const nv = this.cacDinh.get(e.v);
          const khoangCachPx = khoangCach(nu, nv);
          e.lengthKm = Math.max(0.01, doiPixelSangKm(khoangCachPx));
          e.thoiGianGio = tinhThoiGianDiGio(e.lengthKm, e.speedKmh);
          e.timeMin = tinhThoiGianDiPhut(e.lengthKm, e.speedKmh);
        }
      }
    }
  }

  xoaDinh(maDinh) {
    if (!this.cacDinh.has(maDinh)) return 0;
    const taiNan = Array.from(this.danhSachKe.get(maDinh) || []);
    for (const eid of taiNan) {
      this.xoaCanh(eid);
    }
    this.danhSachKe.delete(maDinh);
    this.cacDinh.delete(maDinh);
    return taiNan.length;
  }

  themCanh(u, v, khoaLoaiDuong = 'main', lengthKm = 0, speedKmh = 0, tenDuong = '') {
    if (!this.cacDinh.has(u) || !this.cacDinh.has(v)) {
      throw new Error('Đỉnh đầu hoặc đỉnh cuối không tồn tại');
    }
    if (u === v) {
      throw new Error('Không thể nối một đỉnh với chính nó');
    }
    const existing = this.timCanh(u, v);
    if (existing !== -1) {
      throw new Error(`Đã có đoạn đường nối ${this.dinh(u).label} – ${this.dinh(v).label}`);
    }
    const spec = layThongSoLoaiDuong(khoaLoaiDuong);
    const spd = speedKmh > 0 ? speedKmh : spec.speedKmh;
    const nu = this.cacDinh.get(u);
    const nv = this.cacDinh.get(v);
    const km = lengthKm > 0 ? lengthKm : Math.max(0.01, doiPixelSangKm(khoangCach(nu, nv)));

    const id = this.maCanhTiepTheo++;
    const doiTuongCanh = {
      id,
      u,
      v,
      type: spec.code,
      tenLoaiDuong: spec.key,
      nhanTiengViet: spec.nhanTiengViet,
      tenDuong: String(tenDuong || '').trim(),
      speedKmh: spd,
      lengthKm: km,
      thoiGianGio: tinhThoiGianDiGio(km, spd),
      timeMin: tinhThoiGianDiPhut(km, spd),
    };
    this.cacCanh.set(id, doiTuongCanh);
    this.danhSachKe.get(u).add(id);
    this.danhSachKe.get(v).add(id);
    return id;
  }


  // Tao mot dinh ao tai mot vi tri tren hinh hoc cua canh.
  // Dung trong do thi dinh tuyen cho tai nan nam giua duong; graph goc khong bi sua.
  tachCanhTheoTiLe(maCanh, tiLe, label = 'ACC') {
    const canh = this.cacCanh.get(maCanh);
    if (!canh) throw new Error(`Khong ton tai canh ${maCanh}.`);

    const dinhU = this.cacDinh.get(canh.u);
    const dinhV = this.cacDinh.get(canh.v);
    if (!dinhU || !dinhV) throw new Error('Canh khong co dinh dau/cuoi hop le.');

    let danhSachDiem = Array.isArray(canh.geometry) && canh.geometry.length >= 2
      ? canh.geometry.map((diem) => ({ x: diem.x, y: diem.y }))
      : [{ x: dinhU.x, y: dinhU.y }, { x: dinhV.x, y: dinhV.y }];

    // Chuan hoa huong geometry tu u den v de pathFromTree co the dao chieu chinh xac.
    if (khoangCach(danhSachDiem[0], dinhU) > khoangCach(danhSachDiem[danhSachDiem.length - 1], dinhU)) {
      danhSachDiem.reverse();
    }

    const tiLeAnToan = Math.max(0.02, Math.min(0.98, Number(tiLe)));
    const split = tachDuongGhepTheoTiLe(danhSachDiem, tiLeAnToan);
    const tiLeHinhHoc = split.chieuDaiDaTach / split.tongChieuDai;
    const maDinh = this.themDinh(split.diem.x, split.diem.y, label, true);
    this.cacDinh.get(maDinh).hideLabel = true;
    this.cacDinh.get(maDinh).laDiemTaiNanTrenCanh = true;

    const chieuDaiTraiKm = Number(canh.lengthKm || 0) * tiLeHinhHoc;
    const chieuDaiPhaiKm = Number(canh.lengthKm || 0) - chieuDaiTraiKm;
    const thoiGianTrai = Number(canh.timeMin || 0) * tiLeHinhHoc;
    const thoiGianPhai = Number(canh.timeMin || 0) - thoiGianTrai;

    this.xoaCanh(maCanh);
    const maTrai = this.themCanh(canh.u, maDinh, canh.tenLoaiDuong, chieuDaiTraiKm, canh.speedKmh, canh.tenDuong || '');
    const maPhai = this.themCanh(maDinh, canh.v, canh.tenLoaiDuong, chieuDaiPhaiKm, canh.speedKmh, canh.tenDuong || '');

    const canhTrai = this.cacCanh.get(maTrai);
    const canhPhai = this.cacCanh.get(maPhai);
    Object.assign(canhTrai, {
      ...canh,
      id: maTrai,
      u: canh.u,
      v: maDinh,
      lengthKm: chieuDaiTraiKm,
      timeMin: thoiGianTrai,
      thoiGianGio: thoiGianTrai / 60,
      geometry: split.left,
    });
    Object.assign(canhPhai, {
      ...canh,
      id: maPhai,
      u: maDinh,
      v: canh.v,
      lengthKm: chieuDaiPhaiKm,
      timeMin: thoiGianPhai,
      thoiGianGio: thoiGianPhai / 60,
      geometry: split.right,
    });

    return {
      maDinh,
      diem: split.diem,
      maCanhBenTrai: maTrai,
      maCanhBenPhai: maPhai,
      leftLengthKm: chieuDaiTraiKm,
      rightLengthKm: chieuDaiPhaiKm,
    };
  }

  datTenCanh(maCanh, tenDuong = '') {
    const e = this.cacCanh.get(maCanh);
    if (!e) return false;
    e.tenDuong = String(tenDuong || '').trim();
    return true;
  }

  datLoaiDuongCanh(maCanh, khoaLoaiDuong) {
    const e = this.cacCanh.get(maCanh);
    if (!e) return false;
    const spec = layThongSoLoaiDuong(khoaLoaiDuong);
    e.type = spec.code;
    e.tenLoaiDuong = spec.key;
    e.nhanTiengViet = spec.nhanTiengViet;
    e.speedKmh = spec.speedKmh;
    e.thoiGianGio = tinhThoiGianDiGio(e.lengthKm, e.speedKmh);
    e.timeMin = tinhThoiGianDiPhut(e.lengthKm, e.speedKmh);
    return true;
  }

  datChieuDaiCanhKm(maCanh, lengthKm) {
    const e = this.cacCanh.get(maCanh);
    if (!e) return false;
    const km = Number(lengthKm);
    if (!Number.isFinite(km) || km <= 0) return false;
    e.lengthKm = Math.max(0.01, Math.round(km * 1000) / 1000);
    e.chieuDaiTuyChinh = true;
    e.thoiGianGio = tinhThoiGianDiGio(e.lengthKm, e.speedKmh);
    e.timeMin = tinhThoiGianDiPhut(e.lengthKm, e.speedKmh);
    return true;
  }

  // Tìm chuỗi các cạnh liên tiếp cùng loại đường & gần thẳng hàng để đặt tên cho cả tuyến
  layDanhSachMaCanhTheoTuyen(maCanhBatDau) {
    const canhBatDau = this.cacCanh.get(maCanhBatDau);
    if (!canhBatDau) return [];
    const result = new Set([maCanhBatDau]);
    const queue = [maCanhBatDau];

    const huongCanh = (eid, maDinhDau) => {
      const e = this.cacCanh.get(eid);
      const maKhac = e.u === maDinhDau ? e.v : e.u;
      const a = this.cacDinh.get(maDinhDau);
      const b = this.cacDinh.get(maKhac);
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len = Math.hypot(dx, dy) || 1;
      return { x: dx / len, y: dy / len };
    };

    while (queue.length > 0) {
      const maHienTai = queue.shift();
      const cur = this.cacCanh.get(maHienTai);
      for (const maDinhTrungGian of [cur.u, cur.v]) {
        const huongDen = huongCanh(maHienTai, maDinhTrungGian); // hướng đi ra khỏi pivot về cạnh hiện tại
        let buocTiepTheoTotNhat = -1;
        let canLeTotNhat = 0.72; // cos(~44°) — ưu tiên đoạn thẳng hàng nhất cùng loại đường
        for (const maPhuongAn of this.cacCanhLienKe(maDinhTrungGian)) {
          if (maPhuongAn === maHienTai || result.has(maPhuongAn)) continue;
          const cand = this.cacCanh.get(maPhuongAn);
          if (!cand || cand.tenLoaiDuong !== cur.tenLoaiDuong) continue;
          const huongDi = huongCanh(maPhuongAn, maDinhTrungGian);
          // Thẳng hàng ngược chiều với huongDen => dot gần -1
          const doThangHang = -(huongDen.x * huongDi.x + huongDen.y * huongDi.y);
          if (doThangHang > canLeTotNhat) {
            canLeTotNhat = doThangHang;
            buocTiepTheoTotNhat = maPhuongAn;
          }
        }
        if (buocTiepTheoTotNhat !== -1) {
          result.add(buocTiepTheoTotNhat);
          queue.push(buocTiepTheoTotNhat);
        }
      }
    }
    return Array.from(result);
  }

  xoaCanh(maCanh) {
    const e = this.cacCanh.get(maCanh);
    if (!e) return false;
    if (this.danhSachKe.has(e.u)) this.danhSachKe.get(e.u).delete(maCanh);
    if (this.danhSachKe.has(e.v)) this.danhSachKe.get(e.v).delete(maCanh);
    this.cacCanh.delete(maCanh);
    return true;
  }

  tachCanhTaiDinh(maCanh, maDinh, tinhLaiTuToaDo = true) {
    const e = this.cacCanh.get(maCanh);
    if (!e) return [-1, -1];
    if (maDinh === e.u || maDinh === e.v) return [maCanh, -1];

    const c = this.cacDinh.get(e.u);
    const d = this.cacDinh.get(e.v);
    const x = this.cacDinh.get(maDinh);
    const lenCX = khoangCach(c, x);
    const lenXD = khoangCach(x, d);

    let s1;
    let s2;
    if (tinhLaiTuToaDo || lenCX + lenXD < EPS) {
      s1 = Math.max(0.01, doiPixelSangKm(lenCX));
      s2 = Math.max(0.01, doiPixelSangKm(lenXD));
    } else {
      s1 = Math.max(0.005, (e.lengthKm * lenCX) / (lenCX + lenXD));
      s2 = Math.max(0.005, e.lengthKm - s1);
    }

    this.xoaCanh(maCanh);
    const e1 = this.timCanh(e.u, maDinh) === -1
      ? this.themCanh(e.u, maDinh, e.tenLoaiDuong, s1, e.speedKmh, e.tenDuong || '')
      : this.timCanh(e.u, maDinh);
    const e2 = this.timCanh(maDinh, e.v) === -1
      ? this.themCanh(maDinh, e.v, e.tenLoaiDuong, s2, e.speedKmh, e.tenDuong || '')
      : this.timCanh(maDinh, e.v);
    return [e1, e2];
  }

  clear() {
    this.cacDinh.clear();
    this.cacCanh.clear();
    this.danhSachKe.clear();
    this.maDinhTiepTheo = 0;
    this.maCanhTiepTheo = 0;
    this.soThuTuNhanTuDong = 0;
    this.soThuTuGiaoLo = 0;
  }

  dongGoiDuLieu() {
    return {
      maDinhTiepTheo: this.maDinhTiepTheo,
      maCanhTiepTheo: this.maCanhTiepTheo,
      soThuTuNhanTuDong: this.soThuTuNhanTuDong,
      soThuTuGiaoLo: this.soThuTuGiaoLo,
      nodes: this.danhSachDinh().map((n) => ({ ...n })),
      edges: this.danhSachCanh().map((e) => ({ ...e, geometry: Array.isArray(e.geometry) ? e.geometry.map((p) => ({ ...p })) : e.geometry })),
    };
  }

  khoiPhucDuLieu(snap) {
    this.clear();
    this.maDinhTiepTheo = snap.maDinhTiepTheo ?? 0;
    this.maCanhTiepTheo = snap.maCanhTiepTheo ?? 0;
    this.soThuTuNhanTuDong = snap.soThuTuNhanTuDong ?? 0;
    this.soThuTuGiaoLo = snap.soThuTuGiaoLo ?? 0;
    for (const n of snap.nodes || []) {
      this.cacDinh.set(n.id, { ...n });
      this.danhSachKe.set(n.id, new Set());
    }
    for (const e of snap.edges || []) {
      this.cacCanh.set(e.id, { ...e, geometry: Array.isArray(e.geometry) ? e.geometry.map((p) => ({ ...p })) : e.geometry });
      this.danhSachKe.get(e.u)?.add(e.id);
      this.danhSachKe.get(e.v)?.add(e.id);
    }
  }
}

// Tìm điểm chiếu vuông góc trên cạnh gần nhất trong bán kính <= 10px (phục vụ tự tách ngã ba)
export function timCanhGan(doThi, p, banKinhToiDa = BAN_KINH_NGA_BA, banKinhBoQuaDauMut = BAN_KINH_GOP) {
  let best = { daBatDuoc: false, maCanh: -1, diem: { x: p.x, y: p.y }, lambda: 0, khoangCachPx: banKinhToiDa + 1 };
  for (const e of doThi.cacCanh.values()) {
    const a = doThi.dinh(e.u);
    const b = doThi.dinh(e.v);
    if (!a || !b) continue;
    const diemGanNhat = diemGanNhatTrenDoan(a, b, p);
    if (diemGanNhat.dist > banKinhToiDa) continue;
    if (khoangCach(diemGanNhat.diem, a) <= banKinhBoQuaDauMut || khoangCach(diemGanNhat.diem, b) <= banKinhBoQuaDauMut) {
      continue;
    }
    if (diemGanNhat.dist < best.khoangCachPx) {
      best = {
        daBatDuoc: true,
        maCanh: e.id,
        diem: diemGanNhat.diem,
        lambda: diemGanNhat.lambda,
        khoangCachPx: diemGanNhat.dist,
      };
    }
  }
  return best;
}

// Thêm đỉnh mới có tự bắt vào đỉnh gần <= 12px hoặc tách ngã ba khi cách thân cạnh <= 10px
export function themDinhCoBatCanh(doThi, x, y, tuyChon = {}) {
  const banKinhGop = tuyChon.banKinhGop ?? BAN_KINH_GOP;
  const banKinhGiaoChuT = tuyChon.banKinhGiaoChuT ?? BAN_KINH_NGA_BA;
  const tuDongTachDuong = tuyChon.tuDongTachDuong !== false;

  const p = { x, y };
  const maGan = doThi.timDinhGan(p, banKinhGop);
  if (maGan !== -1) {
    return {
      maDinh: maGan,
      created: false,
      dungLaiDinhDaCo: true,
      daBatVaoCanh: false,
      splitEdgeId: -1,
      cacCanhDaTao: [],
    };
  }

  if (tuDongTachDuong) {
    const snap = timCanhGan(doThi, p, banKinhGiaoChuT, banKinhGop);
    if (snap.daBatDuoc) {
      const nid = doThi.themDinh(snap.diem.x, snap.diem.y, null, false);
      const [e1, e2] = doThi.tachCanhTaiDinh(snap.maCanh, nid, true);
      const cacCanhDaTao = [];
      if (e1 !== -1) cacCanhDaTao.push(e1);
      if (e2 !== -1) cacCanhDaTao.push(e2);
      return {
        maDinh: nid,
        created: true,
        dungLaiDinhDaCo: false,
        daBatVaoCanh: true,
        splitEdgeId: snap.maCanh,
        cacCanhDaTao,
      };
    }
  }

  const nid = doThi.themDinh(x, y, null, false);
  return {
    maDinh: nid,
    created: true,
    dungLaiDinhDaCo: false,
    daBatVaoCanh: false,
    splitEdgeId: -1,
    cacCanhDaTao: [],
  };
}

// Xem trước (không sửa đồ thị) khoảng cách, thời gian & các điểm cắt/gộp dự kiến khi đang kéo nối đường
export function xemTruocChenDuongPhang(doThi, maA, diemMucTieu, maDinhMucTieu = -1, khoaLoaiDuong = 'main', tuyChon = {}) {
  const a = doThi.dinh(maA);
  if (!a) return null;
  const spec = layThongSoLoaiDuong(khoaLoaiDuong);
  const b = maDinhMucTieu !== -1 && doThi.coDinh(maDinhMucTieu) ? doThi.dinh(maDinhMucTieu) : diemMucTieu;
  const khoangCachPx = khoangCach(a, b);
  const lengthKm = doiPixelSangKm(khoangCachPx);
  const timeMin = tinhThoiGianDiPhut(lengthKm, spec.speedKmh);
  const banKinhGop = tuyChon.banKinhGop ?? BAN_KINH_GOP;
  const tuDongTachDuong = tuyChon.tuDongTachDuong !== false;

  const cacDiemCatXemTruoc = [];
  let lyDoBiChan = null;

  if (maDinhMucTieu === maA || khoangCachPx < 2) {
    lyDoBiChan = 'Chọn điểm đích khác điểm đầu';
  } else if (maDinhMucTieu !== -1 && doThi.timCanh(maA, maDinhMucTieu) !== -1) {
    lyDoBiChan = `Đã có đường ${a.label} – ${doThi.dinh(maDinhMucTieu).label}`;
  }

  if (tuDongTachDuong && khoangCachPx >= 2) {
    const cacDiemCatGoc = [];
    for (const e of doThi.cacCanh.values()) {
      if (e.u === maA || e.v === maA || e.u === maDinhMucTieu || e.v === maDinhMucTieu) continue;
      const c = doThi.dinh(e.u);
      const d = doThi.dinh(e.v);
      const inter = giaoHaiDuongThang(a, b, c, d);
      if (inter.quanHe === 'chongLan') {
        lyDoBiChan = `Chồng lấn thẳng hàng với đường ${c.label} – ${d.label}`;
      } else if (inter.quanHe === 'catTrong') {
        if (khoangCach(inter.diem, a) <= banKinhGop || khoangCach(inter.diem, b) <= banKinhGop) continue;
        const dinhGan = doThi.timDinhGan(inter.diem, banKinhGop);
        if (dinhGan !== -1) {
          const nn = doThi.dinh(dinhGan);
          cacDiemCatGoc.push({ x: nn.x, y: nn.y, maDinhDaGop: dinhGan });
        } else {
          cacDiemCatGoc.push({ x: inter.diem.x, y: inter.diem.y, maDinhDaGop: -1 });
        }
      }
    }
    // Gộp các điểm cắt gần nhau <= 12px
    for (const rc of cacDiemCatGoc) {
      const existing = cacDiemCatXemTruoc.find((pc) => khoangCach(pc, rc) <= banKinhGop);
      if (existing) {
        if (existing.maDinhDaGop === -1 && rc.maDinhDaGop !== -1) {
          existing.x = rc.x;
          existing.y = rc.y;
          existing.maDinhDaGop = rc.maDinhDaGop;
        } else if (existing.maDinhDaGop === -1 && rc.maDinhDaGop === -1) {
          existing.x = (existing.x + rc.x) * 0.5;
          existing.y = (existing.y + rc.y) * 0.5;
        }
        existing.clustered = true;
      } else {
        cacDiemCatXemTruoc.push({ ...rc, clustered: false });
      }
    }
  }

  return {
    khoangCachPx,
    lengthKm,
    timeMin,
    speedKmh: spec.speedKmh,
    thongSoDuong: spec,
    cuts: cacDiemCatXemTruoc,
    lyDoBiChan,
  };
}

// Chèn đoạn đường mới trên đồ thị phẳng: tự phát hiện giao điểm, gộp trong BAN_KINH_GOP = 12px & tách cạnh.
// Độ phức tạp: O(V + E + k log k) với k là số giao điểm dọc theo đoạn AB.
export function chenDuongPhang(doThi, maA, maB, khoaLoaiDuong = 'main', tuyChon = {}) {
  if (!doThi.coDinh(maA) || !doThi.coDinh(maB)) {
    throw new Error('Điểm đầu hoặc điểm cuối không tồn tại');
  }
  if (maA === maB) {
    throw new Error('Không thể nối một điểm với chính nó');
  }
  if (doThi.timCanh(maA, maB) !== -1) {
    throw new Error(`Đã có đoạn đường nối ${doThi.dinh(maA).label} – ${doThi.dinh(maB).label}`);
  }

  const tuDongTachDuong = tuyChon.tuDongTachDuong !== false;
  const banKinhGop = Math.max(EPS, tuyChon.banKinhGop ?? BAN_KINH_GOP);
  const spec = layThongSoLoaiDuong(khoaLoaiDuong);
  const tocDo = tuyChon.speedKmh > 0 ? tuyChon.speedKmh : spec.speedKmh;

  const A = doThi.dinh(maA);
  const B = doThi.dinh(maB);

  if (!tuDongTachDuong) {
    const eid = doThi.themCanh(maA, maB, spec.key, 0, tocDo);
    return {
      cacCanhDaTao: [eid],
      cacDinhDaTao: [],
      cacDinhDaGop: [],
      cacCanhDaXoa: [],
      cacDiemNoiBat: [],
    };
  }

  const danhSachDiem = [];
  const cacLanTachTaiDauMut = [];

  // 1) Các đỉnh có sẵn nằm dọc phần trong đoạn AB
  for (const p of doThi.cacDinh.values()) {
    if (p.id === maA || p.id === maB) continue;
    const check = diemNamTrongLongDoan(A, B, p, 2.5);
    if (check.daBatDuoc && khoangCach(A, p) > banKinhGop && khoangCach(B, p) > banKinhGop) {
      danhSachDiem.push({
        lambda: check.lambda,
        maDinh: p.id,
        pos: { x: p.x, y: p.y },
        cacCanhGiaoCat: [],
      });
    }
  }

  // 2) Dò giao điểm với mọi cạnh đang có
  for (const e of doThi.cacCanh.values()) {
    const C = doThi.dinh(e.u);
    const D = doThi.dinh(e.v);
    const inter = giaoHaiDuongThang(A, B, C, D);

    if (inter.quanHe === 'chongLan') {
      throw new Error(`Đường mới chồng lấn thẳng hàng lên đường ${C.label} – ${D.label}`);
    }

    const chungDinhDauCuoi = e.u === maA || e.u === maB || e.v === maA || e.v === maB;
    if (chungDinhDauCuoi) continue;

    if (inter.quanHe === 'catTrong') {
      if (khoangCach(inter.diem, A) <= banKinhGop) {
        cacLanTachTaiDauMut.push({ maCanh: e.id, maDinh: maA });
        continue;
      }
      if (khoangCach(inter.diem, B) <= banKinhGop) {
        cacLanTachTaiDauMut.push({ maCanh: e.id, maDinh: maB });
        continue;
      }
      const dinhGan = doThi.timDinhGan(inter.diem, banKinhGop);
      if (dinhGan !== -1) {
        const nn = doThi.dinh(dinhGan);
        danhSachDiem.push({
          lambda: Math.max(0, Math.min(1, thamSoHinhChieu(A, B, nn))),
          maDinh: dinhGan,
          pos: { x: nn.x, y: nn.y },
          cacCanhGiaoCat: [e.id],
        });
      } else {
        danhSachDiem.push({
          lambda: inter.lambda,
          maDinh: -1,
          pos: { x: inter.diem.x, y: inter.diem.y },
          cacCanhGiaoCat: [e.id],
        });
      }
    } else if (inter.quanHe === 'chamDauMut') {
      if (diemNamTrongLongDoan(C, D, A, 1.5).daBatDuoc) cacLanTachTaiDauMut.push({ maCanh: e.id, maDinh: maA });
      if (diemNamTrongLongDoan(C, D, B, 1.5).daBatDuoc) cacLanTachTaiDauMut.push({ maCanh: e.id, maDinh: maB });
    }
  }

  // 3) Sắp theo lambda & gộp các giao điểm nằm gần nhau <= BAN_KINH_GOP (12px) thành 1 đỉnh giao lộ duy nhất
  danhSachDiem.sort((p, q) => p.lambda - q.lambda);
  const merged = [];
  for (const sp of danhSachDiem) {
    let grouped = false;
    for (const ex of merged) {
      if (khoangCach(ex.pos, sp.pos) <= banKinhGop) {
        if (ex.maDinh === -1 && sp.maDinh !== -1) {
          ex.maDinh = sp.maDinh;
          ex.pos = { ...sp.pos };
          ex.lambda = sp.lambda;
        } else if (ex.maDinh === -1 && sp.maDinh === -1) {
          ex.pos = { x: (ex.pos.x + sp.pos.x) * 0.5, y: (ex.pos.y + sp.pos.y) * 0.5 };
          ex.lambda = Math.max(0, Math.min(1, thamSoHinhChieu(A, B, ex.pos)));
        }
        ex.cacCanhGiaoCat.push(...sp.cacCanhGiaoCat);
        grouped = true;
        break;
      }
    }
    if (!grouped) {
      merged.push({
        lambda: sp.lambda,
        maDinh: sp.maDinh,
        pos: { ...sp.pos },
        cacCanhGiaoCat: [...sp.cacCanhGiaoCat],
      });
    }
  }

  // Sau khi tính trung điểm cụm, kiểm tra lại với đỉnh có sẵn trong bán kính 12px
  for (const sp of merged) {
    if (sp.maDinh === -1) {
      const near = doThi.timDinhGan(sp.pos, banKinhGop);
      if (near !== -1 && near !== maA && near !== maB) {
        const nn = doThi.dinh(near);
        sp.maDinh = near;
        sp.pos = { x: nn.x, y: nn.y };
        sp.lambda = Math.max(0, Math.min(1, thamSoHinhChieu(A, B, sp.pos)));
      }
    }
  }
  merged.sort((p, q) => p.lambda - q.lambda);

  // 4) Thực thi tạo đỉnh giao lộ, tách cạnh bị cắt và nối chuỗi cạnh mới
  const result = {
    cacCanhDaTao: [],
    cacDinhDaTao: [],
    cacDinhDaGop: [],
    cacCanhDaXoa: [],
    cacDiemNoiBat: [],
  };

  const daTachCanh = new Set();
  for (const sp of merged) {
    if (sp.maDinh === -1) {
      sp.maDinh = doThi.themDinh(sp.pos.x, sp.pos.y, doThi.nhanGiaoLoTiepTheo(), true);
      result.cacDinhDaTao.push(sp.maDinh);
      const nObj = doThi.dinh(sp.maDinh);
      result.cacDiemNoiBat.push({ x: nObj.x, y: nObj.y, label: nObj.label, merged: sp.cacCanhGiaoCat.length > 1 });
    } else if (sp.cacCanhGiaoCat.length > 0) {
      result.cacDinhDaGop.push(sp.maDinh);
      const nObj = doThi.dinh(sp.maDinh);
      result.cacDiemNoiBat.push({ x: nObj.x, y: nObj.y, label: nObj.label, merged: true });
    }

    for (const eid of sp.cacCanhGiaoCat) {
      if (daTachCanh.has(eid) || !doThi.coCanh(eid)) continue;
      const ce = doThi.canh(eid);
      if (sp.maDinh === ce.u || sp.maDinh === ce.v) continue;
      const [e1, e2] = doThi.tachCanhTaiDinh(eid, sp.maDinh, true);
      daTachCanh.add(eid);
      result.cacCanhDaXoa.push(eid);
      if (e1 !== -1) result.cacCanhDaTao.push(e1);
      if (e2 !== -1) result.cacCanhDaTao.push(e2);
    }
  }

  for (const es of cacLanTachTaiDauMut) {
    if (daTachCanh.has(es.maCanh) || !doThi.coCanh(es.maCanh)) continue;
    const ce = doThi.canh(es.maCanh);
    if (es.maDinh === ce.u || es.maDinh === ce.v) continue;
    const [e1, e2] = doThi.tachCanhTaiDinh(es.maCanh, es.maDinh, true);
    daTachCanh.add(es.maCanh);
    result.cacCanhDaXoa.push(es.maCanh);
    result.cacDinhDaGop.push(es.maDinh);
    const nObj = doThi.dinh(es.maDinh);
    result.cacDiemNoiBat.push({ x: nObj.x, y: nObj.y, label: nObj.label, merged: true });
    if (e1 !== -1) result.cacCanhDaTao.push(e1);
    if (e2 !== -1) result.cacCanhDaTao.push(e2);
  }

  // Nối chuỗi aId -> sp_1 -> ... -> sp_m -> bId
  const tenDuong = String(tuyChon.tenDuong || '').trim();
  const chieuDaiKmTuyChinh = Number(tuyChon.lengthKm) > 0 ? Number(tuyChon.lengthKm) : 0;
  const cacCapCanhMoi = [];
  let prev = maA;
  for (const sp of merged) {
    if (sp.maDinh === prev || sp.maDinh === maB) continue;
    if (doThi.timCanh(prev, sp.maDinh) === -1) {
      cacCapCanhMoi.push([prev, sp.maDinh]);
    }
    prev = sp.maDinh;
  }
  if (prev !== maB && doThi.timCanh(prev, maB) === -1) {
    cacCapCanhMoi.push([prev, maB]);
  }

  let tongChieuDaiChuoiPixel = 0;
  if (chieuDaiKmTuyChinh > 0) {
    for (const [u, v] of cacCapCanhMoi) {
      tongChieuDaiChuoiPixel += khoangCach(doThi.dinh(u), doThi.dinh(v));
    }
  }
  for (const [u, v] of cacCapCanhMoi) {
    let chieuDaiDoanKm = 0;
    if (chieuDaiKmTuyChinh > 0 && tongChieuDaiChuoiPixel > EPS) {
      chieuDaiDoanKm = Math.max(0.01, (chieuDaiKmTuyChinh * khoangCach(doThi.dinh(u), doThi.dinh(v))) / tongChieuDaiChuoiPixel);
    }
    const eid = doThi.themCanh(u, v, spec.key, chieuDaiDoanKm, tocDo, tenDuong);
    if (chieuDaiKmTuyChinh > 0 && doThi.coCanh(eid)) {
      doThi.canh(eid).chieuDaiTuyChinh = true;
    }
    result.cacCanhDaTao.push(eid);
  }

  return result;
}
