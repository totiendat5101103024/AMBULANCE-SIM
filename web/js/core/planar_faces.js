// planar_faces.js — Nhận diện tự động các vùng đa giác khép kín (Closed Faces) trên đồ thị phẳng
// Sử dụng cấu trúc Half-Edge (DCEL) sắp xếp theo góc cực quanh từng đỉnh; renderer tô block bằng tông trung tính.

export const BANG_MAU_VUNG_KHEP = {
  light: '#f7f7f4',
  neutral: '#f1f3f3',
  warm: '#f8f7f2',
};

/**
 * Trích xuất tất cả các miền đa giác khép kín hữu hạn (bounded interior faces)
 * từ đồ thị phẳng G = (V, E) bằng thuật toán duyệt Half-Edge (DCEL).
 */
export function trichXuatMatKhep(doThi) {
  if (!doThi || doThi.cacCanh.size < 3 || doThi.cacDinh.size < 3) return [];

  // 1) Xây dựng danh sách nửa cạnh (half-edges) đi ra từ mỗi đỉnh, sắp theo góc atan2 tăng dần
  const outgoing = new Map(); // nodeId -> Array<{ key, u, v, angle }>
  for (const n of doThi.cacDinh.values()) {
    outgoing.set(n.id, []);
  }

  for (const e of doThi.cacCanh.values()) {
    const nu = doThi.dinh(e.u);
    const nv = doThi.dinh(e.v);
    if (!nu || !nv || e.u === e.v) continue;

    const gocUV = Math.atan2(nv.y - nu.y, nv.x - nu.x);
    const gocVU = Math.atan2(nu.y - nv.y, nu.x - nv.x);
    outgoing.get(e.u).push({ key: `${e.u}->${e.v}`, u: e.u, v: e.v, gocNghieng: gocUV });
    outgoing.get(e.v).push({ key: `${e.v}->${e.u}`, u: e.v, v: e.u, gocNghieng: gocVU });
  }

  // Sắp xếp theo góc tăng dần và lập chỉ mục tra cứu nhanh
  const banDoChiSo = new Map(); // "u->v" -> index trong outgoing.get(u)
  for (const [nid, list] of outgoing.entries()) {
    list.sort((a, b) => a.gocNghieng - b.gocNghieng);
    list.forEach((he, idx) => {
      banDoChiSo.set(he.key, idx);
    });
  }

  // 2) Duyệt mọi nửa cạnh chưa thăm để tìm các chu trình miền (face cycles)
  const visited = new Set();
  const cacMatGoc = [];

  for (const list of outgoing.values()) {
    for (const nuaCanhBatDau of list) {
      if (visited.has(nuaCanhBatDau.key)) continue;

      const danhSachMaDinhChuTrinh = [];
      let cur = nuaCanhBatDau;
      let guard = 0;
      const soBuocToiDa = doThi.cacCanh.size * 2 + 4;
      let closed = false;

      while (cur && guard++ < soBuocToiDa) {
        if (visited.has(cur.key)) {
          if (cur.key === nuaCanhBatDau.key) closed = true;
          break;
        }
        visited.add(cur.key);
        danhSachMaDinhChuTrinh.push(cur.u);

        // Tại đỉnh đích cur.v, tìm cạnh ngược (cur.v -> cur.u) rồi rẽ sang cạnh kế tiếp theo chiều âm
        // (trong hệ tọa độ Canvas Y-hướng-xuống, bước (idx - 1 + deg) % deg bao quanh miền trong với diện tích dương)
        const danhSachCanhXuatPhat = outgoing.get(cur.v);
        if (!danhSachCanhXuatPhat || danhSachCanhXuatPhat.length === 0) break;
        const khoaCanhNguoc = `${cur.v}->${cur.u}`;
        const chiSoCanhNguoc = banDoChiSo.get(khoaCanhNguoc);
        if (chiSoCanhNguoc === undefined) break;

        const chiSoCanhTiepTheo = (chiSoCanhNguoc - 1 + danhSachCanhXuatPhat.length) % danhSachCanhXuatPhat.length;
        cur = danhSachCanhXuatPhat[chiSoCanhTiepTheo];
      }

      if (!closed || danhSachMaDinhChuTrinh.length < 3) continue;

      // Tính diện tích có dấu theo công thức Shoelace
      const pts = [];
      for (const nid of danhSachMaDinhChuTrinh) {
        const n = doThi.dinh(nid);
        if (n) pts.push({ x: n.x, y: n.y, id: nid });
      }
      if (pts.length < 3) continue;

      let haiLanDienTichCoDau = 0;
      let cx = 0;
      let cy = 0;
      for (let i = 0; i < pts.length; i++) {
        const p1 = pts[i];
        const p2 = pts[(i + 1) % pts.length];
        const cross = p1.x * p2.y - p2.x * p1.y;
        haiLanDienTichCoDau += cross;
        cx += (p1.x + p2.x) * cross;
        cy += (p1.y + p2.y) * cross;
      }

      const dienTichCoDau = haiLanDienTichCoDau * 0.5;
      // Loại miền ngoài vô hạn (signedArea <= 0) và các vòng suy biến quá nhỏ
      if (dienTichCoDau <= 120) continue;

      const soLuongDuyNhat = new Set(danhSachMaDinhChuTrinh).size;
      if (soLuongDuyNhat < 3) continue;

      const trongTamX = cx / (3 * haiLanDienTichCoDau);
      const trongTamY = cy / (3 * haiLanDienTichCoDau);
      cacMatGoc.push({
        nodeIds: danhSachMaDinhChuTrinh,
        danhSachDiem: pts,
        area: dienTichCoDau,
        centroid: { x: trongTamX, y: trongTamY },
        color: BANG_MAU_VUNG_KHEP.light,
      });
    }
  }

  if (cacMatGoc.length === 0) return [];

  // 3) Phân bổ sắc độ trung tính theo diện tích & vị trí ổn định
  const sapXepTheoDienTich = [...cacMatGoc].sort((a, b) => b.area - a.area);
  const chiSoNguongLon = Math.max(0, Math.floor(sapXepTheoDienTich.length * 0.32) - 1);
  const lanCatVungLon = sapXepTheoDienTich[chiSoNguongLon]?.area ?? Infinity;

  // Sắp theo tọa độ tâm để phân bổ xen kẽ ổn định, tránh nhảy màu khi vẽ
  cacMatGoc.sort((a, b) => Math.round(a.centroid.y / 60) - Math.round(b.centroid.y / 60) || a.centroid.x - b.centroid.x);

  cacMatGoc.forEach((face, idx) => {
    if (face.area >= lanCatVungLon && cacMatGoc.length >= 3) {
      face.color = BANG_MAU_VUNG_KHEP.neutral; // Ô lớn / vùng đệm
    } else if (idx % 3 === 1) {
      face.color = BANG_MAU_VUNG_KHEP.warm; // Điểm nhấn trung tính xen kẽ
    } else {
      face.color = BANG_MAU_VUNG_KHEP.light; // Ô tiêu chuẩn
    }
  });

  return cacMatGoc;
}
