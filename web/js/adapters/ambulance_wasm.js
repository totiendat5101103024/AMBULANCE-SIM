// ambulance_wasm.js — Adapter duy nhất giữa Web và lõi C++ biên dịch WebAssembly.
//
// Quy tắc của bản rút gọn:
//   - Mọi kết quả Dijkstra / K-Center Exact / Greedy Dispatch đều đến từ C++.
//   - JavaScript không có fallback thuật toán. WASM lỗi thì ném Error và UI báo rõ.
//   - Adapter chỉ chuyển JSON của C++ thành cấu trúc render được (legs/geometry)
//     dựa trên edge ID do C++ trả về.

let loiHuaModule = null;
let dichVuLoiCuuThuong = null;
let chuKyDaNap = '';
let maTranCuoi = null;
let chuKyMaTranCuoi = '';

function yeuCauLoiCuuThuong() {
  if (!dichVuLoiCuuThuong) {
    throw new Error('Lõi WASM chưa sẵn sàng. Hãy chờ quá trình nạp hoàn tất.');
  }
  return dichVuLoiCuuThuong;
}

function phanTichPhanHoi(duLieuTho, tenPhuongThuc) {
  let duLieu;
  try {
    duLieu = JSON.parse(duLieuTho);
  } catch (_) {
    throw new Error(`WASM trả về JSON không hợp lệ ở ${tenPhuongThuc}().`);
  }
  if (!duLieu || duLieu.ok !== true) {
    throw new Error(duLieu?.error || `WASM báo lỗi không xác định ở ${tenPhuongThuc}().`);
  }
  return duLieu;
}

// Nạp module Emscripten đúng một lần. Promise được cache để tránh nạp lặp.
export function khoiTaoLoiCuuThuong() {
  if (!loiHuaModule) {
    loiHuaModule = (async () => {
      const moduleDaNhap = await import('../../wasm/ambulance.js');
      const hamTaoModule = moduleDaNhap.default || moduleDaNhap.createAmbulanceModule;
      if (typeof hamTaoModule !== 'function') {
        throw new Error('Không tìm thấy hàm khởi tạo module WASM.');
      }
      const module = await hamTaoModule();
      if (typeof module.CoreApi !== 'function') {
        throw new Error('Module WASM thiếu lớp CoreApi. Hãy build lại web/wasm/ambulance.js.');
      }
      dichVuLoiCuuThuong = new module.CoreApi();
      return dichVuLoiCuuThuong;
    })().catch((loi) => {
      loiHuaModule = null;
      dichVuLoiCuuThuong = null;
      throw loi;
    });
  }
  return loiHuaModule;
}

export function loiDaSanSang() {
  return dichVuLoiCuuThuong !== null;
}

export function nhanNenTang() {
  return dichVuLoiCuuThuong ? 'wasm-cpp' : 'wasm-loading';
}

function taoDuLieuDinh(doThi) {
  return doThi.danhSachDinh().map((dinh) => ({
    id: dinh.id,
    x: dinh.x,
    y: dinh.y,
    label: dinh.label || `N${dinh.id}`,
    isIntersection: Boolean(dinh.laGiaoLo),
  }));
}

function taoDuLieuCanh(doThi) {
  return doThi.danhSachCanh().map((canh) => ({
    id: canh.id,
    u: canh.u,
    v: canh.v,
    lengthKm: Number(canh.lengthKm),
    timeMin: Number(canh.timeMin),
    roadType: canh.tenLoaiDuong || 'local',
  }));
}

function taoChuKyDoThi(doThi) {
  const nodes = doThi.danhSachDinh().map((n) => `${n.id}:${n.x.toFixed(6)}:${n.y.toFixed(6)}`).join(',');
  const edges = doThi.danhSachCanh()
    .map((e) => `${e.id}:${e.u}:${e.v}:${Number(e.timeMin).toFixed(9)}:${Number(e.lengthKm).toFixed(9)}`)
    .join(',');
  return `${nodes}|${edges}`;
}

// Đồng bộ đồ thị hiện tại sang C++. Nếu đồ thị đổi (vẽ, xoá, tách cạnh tai nạn),
// lần gọi kế tiếp sẽ nạp lại để tránh kết quả cũ.
export function damBaoDoThiDaNap(doThi) {
  const api = yeuCauLoiCuuThuong();
  const chuKy = taoChuKyDoThi(doThi);
  if (chuKy === chuKyDaNap) return api;
  const duLieuDauVao = JSON.stringify({ nodes: taoDuLieuDinh(doThi), edges: taoDuLieuCanh(doThi) });
  phanTichPhanHoi(api.loadGraph(duLieuDauVao), 'loadGraph');
  chuKyDaNap = chuKy;
  maTranCuoi = null;
  chuKyMaTranCuoi = '';
  return api;
}

function layHinhHocCanh(doThi, canh, maDinhDau) {
  const dinhDau = doThi.dinh(maDinhDau);
  const maDinhCuoi = canh.u === maDinhDau ? canh.v : canh.u;
  const dinhCuoi = doThi.dinh(maDinhCuoi);
  if (!dinhDau || !dinhCuoi) return null;

  let danhSachDiem = Array.isArray(canh.geometry) && canh.geometry.length >= 2
    ? canh.geometry.map((diem) => ({ x: Number(diem.x), y: Number(diem.y) }))
    : [{ x: dinhDau.x, y: dinhDau.y }, { x: dinhCuoi.x, y: dinhCuoi.y }];

  const first = danhSachDiem[0];
  const last = danhSachDiem[danhSachDiem.length - 1];
  const khoangCachTuDiemDau = Math.hypot(first.x - dinhDau.x, first.y - dinhDau.y);
  const khoangCachTuDiemCuoi = Math.hypot(last.x - dinhDau.x, last.y - dinhDau.y);
  if (khoangCachTuDiemCuoi < khoangCachTuDiemDau) danhSachDiem = danhSachDiem.slice().reverse();
  return danhSachDiem;
}

// Chuyển kết quả C++ (nodes/edges/timeMin) thành cấu trúc renderer đang dùng.
export function taoDuongDiDeVe(doThi, duLieuDauVao) {
  if (!duLieuDauVao.reachable) {
    return { reachable: false, timeMin: null, thoiGianGio: null, lengthKm: 0, nodes: [], edges: [], path: [], legs: [], geometryPath: [] };
  }

  const danhSachMaDinh = Array.isArray(duLieuDauVao.nodes) ? duLieuDauVao.nodes : [];
  const danhSachMaCanh = Array.isArray(duLieuDauVao.edges) ? duLieuDauVao.edges : [];
  const legs = [];
  const geometryPath = [];
  let tongThoiGianPhutTichLuy = 0;
  let lengthKm = 0;

  for (let i = 0; i < danhSachMaCanh.length; i += 1) {
    const maCanh = danhSachMaCanh[i];
    const canh = doThi.canh(maCanh);
    const maDinhDau = danhSachMaDinh[i];
    const maDinhCuoi = danhSachMaDinh[i + 1];
    if (!canh || maDinhDau === undefined || maDinhCuoi === undefined) continue;

    const danhSachDiem = layHinhHocCanh(doThi, canh, maDinhDau);
    if (!danhSachDiem) continue;
    const thoiGianChang = Number(canh.timeMin);
    tongThoiGianPhutTichLuy += thoiGianChang;
    lengthKm += Number(canh.lengthKm);
    legs.push({
      maCanh,
      timeMin: thoiGianChang,
      tongThoiGianPhutTichLuy,
      geometry: danhSachDiem,
      toaDoDau: danhSachDiem[0],
      toaDoCuoi: danhSachDiem[danhSachDiem.length - 1],
    });
    for (let p = 0; p < danhSachDiem.length; p += 1) {
      if (geometryPath.length > 0 && p === 0) continue;
      geometryPath.push(danhSachDiem[p]);
    }
  }

  const duongDi = danhSachMaDinh
    .map((id) => doThi.dinh(id))
    .filter(Boolean)
    .map((dinh) => ({ x: dinh.x, y: dinh.y }));

  const timeMin = Number(duLieuDauVao.timeMin);
  return {
    reachable: true,
    timeMin,
    thoiGianGio: timeMin / 60,
    lengthKm: Number(duLieuDauVao.lengthKm ?? lengthKm),
    nodes: danhSachMaDinh,
    edges: danhSachMaCanh,
    duongDi,
    legs,
    geometryPath,
  };
}

export async function timDuongDiNganNhat(doThi, maDinhNguon, maDinhDich) {
  const api = damBaoDoThiDaNap(doThi);
  const phanHoi = phanTichPhanHoi(api.shortestPath(maDinhNguon, maDinhDich), 'shortestPath');
  return taoDuongDiDeVe(doThi, phanHoi);
}

export async function lapMaTranKhoangCach(doThi) {
  const api = damBaoDoThiDaNap(doThi);
  const chuKy = taoChuKyDoThi(doThi);
  if (maTranCuoi && chuKyMaTranCuoi === chuKy) return maTranCuoi;

  const phanHoi = phanTichPhanHoi(api.distanceMatrix(), 'distanceMatrix');
  const viTriTheoMaDinh = new Map();
  phanHoi.nodeIds.forEach((id, index) => viTriTheoMaDinh.set(id, index));
  maTranCuoi = {
    nodeIds: phanHoi.nodeIds,
    viTriTheoMaDinh,
    timeMin: phanHoi.timeMin,
    chuKy,
  };
  chuKyMaTranCuoi = chuKy;
  return maTranCuoi;
}

export async function datTramChinhXac(doThi, k) {
  const api = damBaoDoThiDaNap(doThi);
  const phanHoi = phanTichPhanHoi(api.placeStationsExact(k), 'placeStationsExact');
  const phanCongTheoDinh = new Map(
    phanHoi.assignments.map((item) => [
      item.nodeId,
      {
        maTram: item.stationNodeId,
        timeMin: item.timeMin,
      },
    ])
  );
  return {
    exact: true,
    objective: 'k-center',
    k: phanHoi.k,
    danhSachMaTram: phanHoi.stationNodeIds,
    maxTimeMin: phanHoi.maxTimeMin,
    danhSachPhanCong: phanHoi.assignments,
    phanCongTheoDinh,

  };
}

// payload accidents: [{ incident, maDinhLoTrinh, totalPatients, rescuedCount, assignedCount }]
export async function chayDieuPhoiThamLam(doThiDieuPhoi, danhSachTram, danhSachTaiNan) {
  const api = damBaoDoThiDaNap(doThiDieuPhoi);

  const duLieuTram = danhSachTram.map((tram) => ({
    nodeId: tram.maDinh,
    number: tram.number,
    capacity: tram.sucChua,
    available: tram.available,
  }));

  const duLieuTaiNan = danhSachTaiNan.map((item) => ({
    nodeId: item.maDinhLoTrinh,
    totalPatients: item.tongSoBenhNhan,
    rescuedCount: item.soBenhNhanDaCuu,
    assignedCount: item.soBenhNhanDaPhanCong,
  }));

  const phanHoi = phanTichPhanHoi(
    api.runGreedyDispatch(JSON.stringify({ stations: duLieuTram, accidents: duLieuTaiNan })),
    'runGreedyDispatch'
  );

  const danhSachLoTrinh = phanHoi.routes.map((loTrinh) => {
    const taiNanTuongUng = danhSachTaiNan.find(
      (item) => item.maDinhLoTrinh === loTrinh.accidentNodeId
    );

    return {
      maXe: loTrinh.vehicleId,
      maTram: loTrinh.stationNodeId,
      maDinhTaiNan: loTrinh.accidentNodeId,
      taiNan: taiNanTuongUng?.taiNan || null,
      duongDi: taoDuongDiDeVe(doThiDieuPhoi, loTrinh),
    };
  });

  const danhSachKetQuaTaiNan = phanHoi.accidents.map((ketQua, index) => ({
    maDinh: ketQua.nodeId,
    soBenhNhanDuocPhanCong: ketQua.assigned,
    tongSoBenhNhanDaPhanCong: ketQua.assignedTotal,
    soBenhNhanChuaPhucVu: ketQua.unserved,
    trangThai: ketQua.status,
    taiNan: danhSachTaiNan[index]?.taiNan || null,
    maDinhTuyen: danhSachTaiNan[index]?.maDinhLoTrinh ?? ketQua.nodeId,
  }));

  const capNhatTram = phanHoi.stationUpdates.map((capNhat) => ({
    maDinh: capNhat.nodeId,
    available: capNhat.available,
  }));

  return {
    danhSachLoTrinh,
    danhSachTaiNan: danhSachKetQuaTaiNan,
    capNhatTram,
    thieuXe: Boolean(phanHoi.shortage),
    tongSoBenhNhan: phanHoi.totalVictims,
    tongSoXeDuocDieuPhoi: phanHoi.totalDispatched,
    tongThoiGianPhut: phanHoi.totalTimeMin,
    thoiGianLonNhatPhut: phanHoi.maxTimeMin,
    danhSachCanhBao: phanHoi.warnings || [],
  };
}
