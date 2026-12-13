// state.js — Quản lý trạng thái toàn cục AMBULANCE-SIM, vòng đời sự cố ACTIVE/RESOLVED & lịch sử Undo (Ctrl+Z)

import { SO_PIXEL_MOI_KM, BAN_KINH_GOP, BAN_KINH_NGA_BA, CAC_LOAI_DUONG, khoangCach, diemGanNhatTrenDuongGhep, diemTaiTiLeDuongGhep } from './core/geometry.js';
import { DoThiPhang, themDinhCoBatCanh, chenDuongPhang } from './core/planar_insert.js';
import { trichXuatMatKhep } from './core/planar_faces.js';
import * as loiCuuThuong from './adapters/ambulance_wasm.js';
import {
  SO_XE_TOI_DA_MOI_TRAM,
  TRANG_THAI_TAI_NAN,
  GIAI_DOAN_XE,
  taoTaiNan,
  dongBoThongSoTaiNan,
  taoDoiXeTuDanhSachTram,
  apDungKeHoachDieuPhoi,
  tinhLaiSoXeSanSangCuaTram,
} from './core/dispatch.js';

const SO_LAN_HOAN_TAC_TOI_DA = 50;

// Thông điệp dùng chung cho mọi đường thêm tai nạn khi Demo đang chạy.
export const THONG_BAO_KHOA_CHINH_SUA_TAI_NAN =
  'Không thể thêm tai nạn khi Demo đang chạy. Vui lòng kết thúc hoặc Reset Demo để thiết lập lại danh sách tai nạn.';


function layHinhHocCanhTheoChieuUV(doThi, canh) {
  const dinhU = doThi.dinh(canh.u);
  const dinhV = doThi.dinh(canh.v);
  const danhSachDiem = Array.isArray(canh.geometry) && canh.geometry.length >= 2
    ? canh.geometry.map((diem) => ({ x: diem.x, y: diem.y }))
    : [{ x: dinhU.x, y: dinhU.y }, { x: dinhV.x, y: dinhV.y }];

  if (khoangCach(danhSachDiem[0], dinhU) > khoangCach(danhSachDiem[danhSachDiem.length - 1], dinhU)) {
    danhSachDiem.reverse();
  }
  return danhSachDiem;
}

export class TrangThaiUngDung {
  constructor() {
    this.doThi = new DoThiPhang();
    this.duLieuBanDo = null; // metadata của bộ bản đồ mẫu đang nạp
    this.doThiChiDoc = false; // sơ đồ HCMUE tham chiếu được khóa; mạng lưới demo vẫn chỉnh sửa được
    this.danhSachTram = [];   // { nodeId, number, sucChua, available }
    this.danhSachTaiNan = [];  // Tai nan co the o dinh hoac tai mot vi tri tren canh.
    this.doThiDieuPhoi = null; // Do thi phu co dinh ao tai cac vi tri tai nan tren duong.
    this.maTaiNanTiepTheo = 1;
    this.doiXe = [];
    // Token phiên cho các thao tác tai nạn bất đồng bộ (ví dụ Random):
    // mỗi lần gọi lấy một số tăng dần, lần cũ hơn sẽ tự hủy sau await.
    this.soThuTuTacVuTaiNan = 0;

    this.congCu = 'select';
    this.loaiDuong = 'highway';
    this.chieuDaiDuongTuyChinhKm = 0;
    this.batLuoi = false;
    this.tuDongTachDuong = true;
    this.cheDoNoiTiep = false;

    this.dsMaDinhDangChon = new Set();
    this.maCanhDangChon = -1;
    this.maDinhDangTro = -1;
    this.maCanhDangTro = -1;
    this.viTriConTroTheGioi = { x: 0, y: 0 };
    this.conTroTrongKhungVe = false;
    this.maDinhBatDauDuong = -1;
    this.vungChonKeo = null;

    this.truyVanDuongDi = {
      maDinhNguon: -1,
      maDinhDich: -1,
      result: null,
    };

    this.ketQuaDatTram = null;
    this.hienVungVoronoi = true;

    this.heSoTocDo = 1;


    this.moPhong = {
      dangChay: false,
      tamDung: false,
      hoanTat: false,
      timeMin: 0,
      thoiDiemKetThucCuuPhut: null,
      tongSoBenhNhanDaCuu: 0,
    };

    this.loiThuatToan = null;
    this.boNhoDemKhaNangTiepCan = null;

    // Lưu lịch sử tổng số lần bị thương theo từng điểm qua các đợt (sau khi xóa nhãn Đã cứu cũ khỏi map)
    this.thongKeThuongTichDaLuu = new Map(); // nodeId -> { tongSoBenhNhan, roundsCount }

    this.cacVongNoiBat = [];
    this.nhatKy = [];
    this.lichSuHoanTac = [];
    this.boNhoDemMatKhep = null;

    this.bangBenTraiDaThuGon = false;
    this.giaoDien = 'light';
  }

  huyHieuLucPhanTich() {
    this.huyHieuLucDoThiDieuPhoi();
    this.boNhoDemMatKhep = null;
    this.boNhoDemKhaNangTiepCan = null;
    if (this.maCanhDangChon !== -1 && !this.doThi.coCanh(this.maCanhDangChon)) {
      this.maCanhDangChon = -1;
    }
    if (this.truyVanDuongDi.maDinhNguon !== -1 && this.truyVanDuongDi.maDinhDich !== -1) {
      if (this.doThi.coDinh(this.truyVanDuongDi.maDinhNguon) && this.doThi.coDinh(this.truyVanDuongDi.maDinhDich)) {
        this.truyVanDuongDiNganNhat(this.truyVanDuongDi.maDinhNguon, this.truyVanDuongDi.maDinhDich).catch(() => {
          this.truyVanDuongDi.result = null;
        });
      } else {
        this.xoaTruyVanDuongDi();
      }
    }
  }

  // Gọi Dijkstra trong C++/WASM. Không fallback sang JavaScript.
  async truyVanDuongDiNganNhat(maDinhNguon, maDinhDich) {
    const result = await loiCuuThuong.timDuongDiNganNhat(this.doThi, maDinhNguon, maDinhDich);
    this.truyVanDuongDi.result = result;
    return result;
  }

  // Ma trận khoảng cách do C++ tính, dùng cho kiểm tra vùng tiếp cận của UI.
  async capNhatKhaNangKetNoi() {
    const matrix = await loiCuuThuong.lapMaTranKhoangCach(this.doThi);
    const danhSachChiSoTram = this.danhSachTram
      .map((tram) => matrix.viTriTheoMaDinh.get(tram.maDinh))
      .filter((index) => index !== undefined);
    const reachable = new Set();
    matrix.nodeIds.forEach((maDinh, chiSoDinh) => {
      if (danhSachChiSoTram.some((chiSoTram) => Number.isFinite(matrix.timeMin[chiSoTram][chiSoDinh]))) {
        reachable.add(maDinh);
      }
    });
    this.boNhoDemKhaNangTiepCan = reachable;
    return reachable;
  }

  huyHieuLucDoThiDieuPhoi() {
    this.doThiDieuPhoi = null;
  }

  // Tao ban sao do thi chi dung cho tinh duong dieu phoi.
  // Moi tai nan tren canh duoc chuyen thanh mot dinh ao bang cach chia canh thanh hai doan.
  // Dijkstra va cac thuat toan chinh khong can sua doi.
  layDoThiDieuPhoi() {
    if (this.doThiDieuPhoi) return this.doThiDieuPhoi;

    const doThiDieuPhoiTam = new DoThiPhang();
    doThiDieuPhoiTam.khoiPhucDuLieu(this.doThi.dongGoiDuLieu());
    const danhSachTaiNanTrenCanh = this.danhSachTaiNan
      .filter((taiNan) => taiNan.loaiViTri === 'edge')
      .sort((a, b) => a.maCanh - b.maCanh || a.tiLeTrenCanh - b.tiLeTrenCanh || a.id.localeCompare(b.id));

    const maCanhHienTaiTheoCanhGoc = new Map();
    const tiLeTruocTheoCanhGoc = new Map();
    let soThuTuDiemTrungGian = 1;

    for (const taiNan of danhSachTaiNanTrenCanh) {
      if (!doThiDieuPhoiTam.coCanh(maCanhHienTaiTheoCanhGoc.get(taiNan.maCanh) ?? taiNan.maCanh)) {
        throw new Error(`Không thể tạo tuyến đến tai nạn trên cạnh ${taiNan.maCanh}.`);
      }
      const maCanhGoc = taiNan.maCanh;
      const maCanhHienTai = maCanhHienTaiTheoCanhGoc.get(maCanhGoc) ?? maCanhGoc;
      const tiLeTruocDo = tiLeTruocTheoCanhGoc.get(maCanhGoc) ?? 0;
      const tiLeConLai = Math.max(0.02, 1 - tiLeTruocDo);
      const tiLeNoiBo = Math.max(0.02, Math.min(0.98, (taiNan.tiLeTrenCanh - tiLeTruocDo) / tiLeConLai));
      const split = doThiDieuPhoiTam.tachCanhTheoTiLe(
        maCanhHienTai,
        tiLeNoiBo,
        `ACC-${soThuTuDiemTrungGian++}`
      );
      taiNan.maDinhLoTrinh = split.maDinh;
      taiNan.viTriLoTrinh = { ...split.diem };
      maCanhHienTaiTheoCanhGoc.set(maCanhGoc, split.maCanhBenPhai);
      tiLeTruocTheoCanhGoc.set(maCanhGoc, taiNan.tiLeTrenCanh);
    }

    this.doThiDieuPhoi = doThiDieuPhoiTam;
    return this.doThiDieuPhoi;
  }

  layCacMatKhep() {
    if (!this.boNhoDemMatKhep) {
      this.boNhoDemMatKhep = trichXuatMatKhep(this.doThi);
    }
    return this.boNhoDemMatKhep;
  }

  datTenCanhTuongTac(maCanh, tenDuong, apDungChoTuyen = false) {
    if (!this.doThi.coCanh(maCanh)) return 0;
    this.luuLichSuHoanTac();
    const tenDaLamSach = String(tenDuong || '').trim();
    const ids = apDungChoTuyen ? this.doThi.layDanhSachMaCanhTheoTuyen(maCanh) : [maCanh];
    for (const eid of ids) {
      this.doThi.datTenCanh(eid, tenDaLamSach);
    }
    this.themNhatKy(
      tenDaLamSach
        ? `🏷️ Đã đặt tên "${tenDaLamSach}" cho ${ids.length > 1 ? `cả tuyến (${ids.length} đoạn)` : 'đoạn đường'}.`
        : `🏷️ Đã xóa tên đường (${ids.length} đoạn).`,
      'info'
    );
    return ids.length;
  }

  datLoaiDuongCanhTuongTac(maCanh, khoaLoaiDuong) {
    if (!this.doThi.coCanh(maCanh)) return false;
    this.luuLichSuHoanTac();
    this.doThi.datLoaiDuongCanh(maCanh, khoaLoaiDuong);
    this.huyHieuLucPhanTich();
    return true;
  }

  datChieuDaiCanhKmTuongTac(maCanh, lengthKm) {
    if (!this.doThi.coCanh(maCanh)) return false;
    const km = Number(lengthKm);
    if (!Number.isFinite(km) || km <= 0) return false;
    this.luuLichSuHoanTac();
    const e = this.doThi.canh(maCanh);
    const uLbl = this.doThi.dinh(e.u)?.label || e.u;
    const vLbl = this.doThi.dinh(e.v)?.label || e.v;
    this.doThi.datChieuDaiCanhKm(maCanh, km);
    this.huyHieuLucPhanTich();
    this.themNhatKy(`📏 Cập nhật độ dài đoạn ${uLbl}–${vLbl}: ${e.lengthKm.toFixed(2)} km (${e.timeMin.toFixed(2)} phút).`, 'info');
    return true;
  }

  themVongNoiBat(x, y, label = '', merged = false) {
    this.cacVongNoiBat.push({
      x,
      y,
      label,
      merged,
      thoiDiemTao: performance.now(),
      thoiLuongMs: 1650,
    });
  }

  themNhatKy(thongBao, loaiThongBao = 'info') {
    const stamp = `${this.moPhong.timeMin.toFixed(2)}p`;
    this.nhatKy.unshift({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      mocMoPhong: stamp,
      thoiGianThuc: new Date().toLocaleTimeString('vi-VN', { hour12: false }),
      loaiThongBao,
      thongBao,
    });
    if (this.nhatKy.length > 150) this.nhatKy.length = 150;
  }

  luuLichSuHoanTac() {
    const snap = {
      doThi: this.doThi.dongGoiDuLieu(),
      danhSachTram: this.danhSachTram.map((s) => ({ ...s })),
      danhSachTaiNan: this.danhSachTaiNan.map((a) => ({ ...a })),
      duLieuBanDo: this.duLieuBanDo,
      doThiChiDoc: this.doThiChiDoc,
      maTaiNanTiepTheo: this.maTaiNanTiepTheo,
    };
    this.lichSuHoanTac.push(snap);
    if (this.lichSuHoanTac.length > SO_LAN_HOAN_TAC_TOI_DA) this.lichSuHoanTac.shift();
  }

  hoanTac() {
    if (this.doThiDangKhoa() || this.lichSuHoanTac.length === 0) return false;
    const snap = this.lichSuHoanTac.pop();
    this.dungVaDatLaiTrangThaiMoPhong(false);
    this.doThi.khoiPhucDuLieu(snap.doThi);
    this.huyHieuLucDoThiDieuPhoi();
    this.duLieuBanDo = snap.duLieuBanDo || null;
    this.doThiChiDoc = Boolean(snap.doThiChiDoc);
    this.danhSachTram = snap.danhSachTram.map((s) => ({ ...s, available: s.sucChua }));
    this.maTaiNanTiepTheo = snap.maTaiNanTiepTheo ?? this.maTaiNanTiepTheo;
    this.danhSachTaiNan = snap.danhSachTaiNan.map((a) =>
      dongBoThongSoTaiNan({
        ...a,
        maDinh: a.maDinh,
        tongSoBenhNhan: a.tongSoBenhNhan,
        soBenhNhanDaCuu: a.soBenhNhanDaCuu || 0,
        soBenhNhanDaPhanCong: 0,
      })
    );
    this.taoLaiDoiXe();
    this.dsMaDinhDangChon.clear();
    this.maDinhBatDauDuong = -1;
    this.ketQuaDatTram = null;
    this.huyHieuLucPhanTich();
    this.themNhatKy('Đã hoàn tác thao tác trước đó (Ctrl+Z).', 'info');
    return true;
  }

  taoLaiDoiXe() {
    this.doiXe = taoDoiXeTuDanhSachTram(this.danhSachTram, this.doThi);
    tinhLaiSoXeSanSangCuaTram(this.danhSachTram, this.doiXe);
  }

  // Khóa mọi thao tác chỉnh sửa đồ thị/trạm khi xe cứu thương đang chạy trên bản đồ
  doThiDangKhoa() {
    return this.moPhong.dangChay || this.doiXe.some((v) => v.giaiDoan !== GIAI_DOAN_XE.SAN_SANG);
  }

  // Danh sách tai nạn là dữ liệu vào cố định của một lượt mô phỏng.
  // Chỉ khóa khi mô phỏng RUNNING (bao gồm cả lúc tạm dừng). Khi tất cả xe đã về
  // trạm gốc và lượt kết thúc, sim.running = false nên người dùng được thiết lập lượt mới.
  dangKhoaChinhSuaTaiNan() {
    return this.moPhong.dangChay;
  }

  kiemTraQuyenChinhSuaTaiNan() {
    if (this.dangKhoaChinhSuaTaiNan()) {
      throw new Error(THONG_BAO_KHOA_CHINH_SUA_TAI_NAN);
    }
  }

  dungVaDatLaiTrangThaiMoPhong(datLaiTaiNanVeBanDau = true) {
    this.moPhong.dangChay = false;
    this.moPhong.tamDung = false;
    this.moPhong.hoanTat = false;
    this.moPhong.timeMin = 0;
    this.moPhong.thoiDiemKetThucCuuPhut = null;
    this.moPhong.tongSoBenhNhanDaCuu = 0;
    if (datLaiTaiNanVeBanDau) {
      for (const a of this.danhSachTaiNan) {
        a.soBenhNhanDaCuu = 0;
        a.soBenhNhanDaPhanCong = 0;
        dongBoThongSoTaiNan(a);
      }
    }
    this.taoLaiDoiXe();
  }

  // Nút "↺ Đặt lại": đưa toàn bộ xe về trạm IDLE và khôi phục lại số nạn nhân ban đầu (xóa trạng thái Đã cứu)
  datLaiMoPhong(xoaCaTaiNan = false) {
    if (xoaCaTaiNan) {
      this.luuLichSuHoanTac();
      this.danhSachTaiNan = [];
      this.huyHieuLucDoThiDieuPhoi();
    }
    this.dungVaDatLaiTrangThaiMoPhong(true);
    this.themNhatKy('↺ Đã đưa toàn bộ xe về trạm IDLE và khôi phục trạng thái nạn nhân ban đầu.', 'info');
  }

  // Nút "🧹 Xóa hết điểm bị thương": dọn sạch toàn bộ điểm bị thương & nhãn ✅ Đã cứu trên bản đồ
  xoaTatCaTaiNan() {
    if (this.dangKhoaChinhSuaTaiNan()) return false;
    if (this.danhSachTaiNan.length === 0) return false;
    this.luuLichSuHoanTac();
    this.danhSachTaiNan = [];
    this.huyHieuLucDoThiDieuPhoi();
    this.dungVaDatLaiTrangThaiMoPhong(false);
    this.themNhatKy('🧹 Đã xóa toàn bộ điểm bị thương và nhãn ✅ Đã cứu trên bản đồ.', 'info');
    return true;
  }

  xoaToanBoDoThi(giuLichSuHoanTac = true) {
    if (giuLichSuHoanTac && this.doThi.cacDinh.size > 0) this.luuLichSuHoanTac();
    this.dungVaDatLaiTrangThaiMoPhong(false);
    this.doThi.clear();
    this.huyHieuLucDoThiDieuPhoi();
    this.duLieuBanDo = null;
    this.doThiChiDoc = false;
    this.danhSachTram = [];
    this.danhSachTaiNan = [];
    this.thongKeThuongTichDaLuu.clear();
    this.doiXe = [];
    this.dsMaDinhDangChon.clear();
    this.maDinhBatDauDuong = -1;
    this.xoaTruyVanDuongDi();
    this.ketQuaDatTram = null;
    this.huyHieuLucPhanTich();
  }

  xoaTruyVanDuongDi() {
    this.truyVanDuongDi = { maDinhNguon: -1, maDinhDich: -1, result: null };
  }

  async napKichBanMoPhong(coCauHinhDieuPhoiMau = true) {
    if (this.doThi.cacDinh.size > 0) this.luuLichSuHoanTac();
    this.xoaToanBoDoThi(false);

    const danhSachToaDoGoc = [
      [140, 110], [440, 90],  [740, 130],
      [110, 310], [420, 330], [760, 310],
      [150, 510], [440, 530], [740, 490],
      [940, 220], [930, 430],
    ];
    const ids = danhSachToaDoGoc.map(([x, y]) => this.doThi.themDinh(x, y));

    const danhSachDuongMoPhong = [
      [0, 1, 'main', 'Đ. Lê Lợi'],         [1, 2, 'main', 'Đ. Lê Lợi'],         [2, 9, 'main', 'Đ. Phạm Văn Đồng'],
      [3, 4, 'local', 'Đ. Nguyễn Thị Pha'],[4, 5, 'main', 'ĐT 1-3'],            [5, 9, 'local', 'Đ. Phan Chu Trinh'],
      [6, 7, 'main', 'Đ. Võ Văn Kiệt'],    [7, 8, 'main', 'Đ. Võ Văn Kiệt'],    [8, 10, 'local', 'Đ. Hoàng Diệu'],
      [0, 3, 'local', 'Đ. Trần Phú'],      [3, 6, 'local', 'Đ. Trần Phú'],
      [1, 4, 'local', 'Đ. Hai Bà Trưng'],  [4, 7, 'local', 'Đ. Hai Bà Trưng'],
      [2, 5, 'highway', 'Cao tốc CT-01'],  [5, 8, 'highway', 'Cao tốc CT-01'],  [9, 10, 'highway', 'Vành đai Đông'],
      [0, 7, 'highway', 'Cao tốc Bắc–Nam'],
      [6, 2, 'highway', 'Đại lộ Xuyên Tâm'],
    ];

    const cacGiaoLoMoi = [];
    for (const [ia, ib, loaiDuongNguon, tenDuongNguon] of danhSachDuongMoPhong) {
      const res = chenDuongPhang(this.doThi, ids[ia], ids[ib], loaiDuongNguon, {
        tuDongTachDuong: true,
        banKinhGop: BAN_KINH_GOP,
        tenDuong: tenDuongNguon,
      });
      for (const diemNoiBat of res.cacDiemNoiBat) cacGiaoLoMoi.push(diemNoiBat);
    }

    for (const diemNoiBat of cacGiaoLoMoi) {
      this.themVongNoiBat(diemNoiBat.x, diemNoiBat.y, diemNoiBat.label, diemNoiBat.merged);
    }

    if (coCauHinhDieuPhoiMau) {
      await this.tuDongBoTriTram(2, 2);

    }

    this.huyHieuLucPhanTich();
    this.nhatKy = [];
    this.themNhatKy(
      `Đã nạp mạng lưới mẫu: |V|=${this.doThi.cacDinh.size} đỉnh, |E|=${this.doThi.cacCanh.size} đoạn đường, chưa có hiện trường tai nạn.`,
      'success'
    );
  }

  napKichBanMangDuong(duLieu) {
    if (!duLieu || !Array.isArray(duLieu.nodes) || !Array.isArray(duLieu.edges)) {
      throw new Error('Dữ liệu sơ đồ HCMUE không đúng định dạng nodes/edges.');
    }
    if (duLieu.nodes.length === 0 || duLieu.edges.length === 0) {
      throw new Error('Sơ đồ HCMUE không có đỉnh hoặc cạnh đường.');
    }

    this.lichSuHoanTac = [];
    this.xoaToanBoDoThi(false);
    this.congCu = 'select';
    this.maDinhBatDauDuong = -1;
    this.dsMaDinhDangChon.clear();
    this.maCanhDangChon = -1;
    this.duLieuBanDo = { ...(duLieu.metadata || {}) };
    this.doThiChiDoc = true;

    const banDoMaDinh = new Map();
    for (const dinhNguonDuLieu of duLieu.nodes) {
      const id = this.doThi.themDinh(
        Number(dinhNguonDuLieu.x),
        Number(dinhNguonDuLieu.y),
        dinhNguonDuLieu.label || null,
        Boolean(dinhNguonDuLieu.isIntersection)
      );
      const dinh = this.doThi.dinh(id);
      dinh.hideLabel = dinhNguonDuLieu.hideLabel !== false;
      dinh.bacNguon = Number(dinhNguonDuLieu.degree || 0);
      banDoMaDinh.set(dinhNguonDuLieu.id, id);
    }

    for (const canhNguonDuLieu of duLieu.edges) {
      const u = banDoMaDinh.get(canhNguonDuLieu.u);
      const v = banDoMaDinh.get(canhNguonDuLieu.v);
      if (u === undefined || v === undefined) continue;
      const maCanh = this.doThi.themCanh(
        u,
        v,
        canhNguonDuLieu.roadType || 'local',
        Number(canhNguonDuLieu.lengthKm || 0),
        Number(canhNguonDuLieu.speedKmh || 0),
        canhNguonDuLieu.name || 'Đường không tên'
      );
      const canh = this.doThi.canh(maCanh);
      // Giữ nguyên trọng số đã được chuẩn bị trong dữ liệu sơ đồ.
      canh.lengthKm = Number(canhNguonDuLieu.lengthKm || canh.lengthKm);
      canh.speedKmh = Number(canhNguonDuLieu.speedKmh || canh.speedKmh);
      canh.timeMin = Number(canhNguonDuLieu.timeMin || canh.timeMin);
      canh.thoiGianGio = canh.timeMin / 60;
      canh.geometry = Array.isArray(canhNguonDuLieu.geometry)
        ? canhNguonDuLieu.geometry.map((diem) => ({ x: Number(diem[0]), y: Number(diem[1]) }))
        : null;
    }

    this.danhSachTram = [];
    this.danhSachTaiNan = [];
    this.doiXe = [];
    this.ketQuaDatTram = null;
    this.hienVungVoronoi = true;
    this.truyVanDuongDi = { maDinhNguon: -1, maDinhDich: -1, result: null };
    this.taoLaiDoiXe();
    this.huyHieuLucPhanTich();
    this.nhatKy = [];
    const title = this.duLieuBanDo.title || 'Quanh HCMUE — sơ đồ giản lược';
    this.themNhatKy(
      `Đã nạp ${title}: Graph có |V|=${this.doThi.cacDinh.size} đỉnh và |E|=${this.doThi.cacCanh.size} tuyến đường.`,
      'success'
    );
  }

  // ---- Thao tác Đỉnh & Cạnh ----
  taoDinhTuongTac(x, y) {
    if (this.doThiChiDoc) throw new Error('Sơ đồ HCMUE là dữ liệu tham chiếu; không chỉnh sửa trực tiếp các giao lộ và tuyến đường.');
    this.luuLichSuHoanTac();
    const res = themDinhCoBatCanh(this.doThi, x, y, {
      tuDongTachDuong: this.tuDongTachDuong,
      banKinhGop: BAN_KINH_GOP,
      banKinhGiaoChuT: BAN_KINH_NGA_BA,
    });
    if (res.daBatVaoCanh) {
      const n = this.doThi.dinh(res.maDinh);
      this.themVongNoiBat(n.x, n.y, n.label, false);
      this.themNhatKy(`✂️ Đã tự động tách cạnh tạo ngã ba tại đỉnh ${n.label} (${Math.round(n.x)}, ${Math.round(n.y)}).`, 'info');
    }
    this.huyHieuLucPhanTich();
    return res;
  }

  noiCacDinhTuongTac(maA, maB) {
    if (this.doThiChiDoc) return { ok: false, loi: 'Sơ đồ HCMUE là dữ liệu tham chiếu; không chỉnh sửa trực tiếp các giao lộ và tuyến đường.' };
    this.luuLichSuHoanTac();
    try {
      const res = chenDuongPhang(this.doThi, maA, maB, this.loaiDuong, {
        tuDongTachDuong: this.tuDongTachDuong,
        banKinhGop: BAN_KINH_GOP,
        lengthKm: this.chieuDaiDuongTuyChinhKm > 0 ? this.chieuDaiDuongTuyChinhKm : 0,
      });
      for (const diemNoiBat of res.cacDiemNoiBat) {
        this.themVongNoiBat(diemNoiBat.x, diemNoiBat.y, diemNoiBat.label, diemNoiBat.merged);
      }
      if (res.cacDinhDaTao.length > 0 || res.cacDinhDaGop.length > 0) {
        const danhSachTenDaTao = res.cacDinhDaTao.map((id) => this.doThi.dinh(id)?.label).join(', ');
        const danhSachTenDaGop = res.cacDinhDaGop.map((id) => this.doThi.dinh(id)?.label).join(', ');
        const parts = [];
        if (danhSachTenDaTao) parts.push(`tạo giao lộ ${danhSachTenDaTao}`);
        if (danhSachTenDaGop) parts.push(`gộp vào đỉnh ${danhSachTenDaGop} (≤12px)`);
        this.themNhatKy(`✂️ Chèn đường phẳng: ${parts.join(' · ')}.`, 'info');
      }
      this.huyHieuLucPhanTich();
      return { ok: true, result: res };
    } catch (err) {
      this.lichSuHoanTac.pop();
      return { ok: false, loi: err.message };
    }
  }

  xoaDinhTheoMa(maDinh, ghiLichSuHoanTac = true) {
    if (this.doThiDangKhoa() || this.doThiChiDoc || !this.doThi.coDinh(maDinh)) return;
    const tramCanXoa = this.layTram(maDinh);
    const soXeConLai = this.doiXe.length - (tramCanXoa?.sucChua || 0);
    if (this.demBenhNhanDangHoatDong() > soXeConLai) {
      this.themNhatKy(`Không thể xóa giao lộ này: đội xe còn ${soXeConLai} xe nhưng còn ${this.demBenhNhanDangHoatDong()} bệnh nhân đang chờ.`, 'warn');
      return;
    }
    if (ghiLichSuHoanTac) this.luuLichSuHoanTac();
    this.dungVaDatLaiTrangThaiMoPhong(true);
    const lbl = this.doThi.dinh(maDinh)?.label || maDinh;
    const danhSachMaCanhDaXoa = new Set(this.doThi.cacCanhLienKe(maDinh));
    this.doThi.xoaDinh(maDinh);
    this.danhSachTram = this.danhSachTram.filter((s) => s.maDinh !== maDinh);
    this.danhSachTram.forEach((s, idx) => { s.number = idx + 1; });
    this.danhSachTaiNan = this.danhSachTaiNan.filter((taiNan) => {
      if (taiNan.loaiViTri === 'edge') return !danhSachMaCanhDaXoa.has(taiNan.maCanh);
      return taiNan.maDinh !== maDinh;
    });
    this.dsMaDinhDangChon.delete(maDinh);
    if (this.maDinhBatDauDuong === maDinh) this.maDinhBatDauDuong = -1;
    this.taoLaiDoiXe();
    this.ketQuaDatTram = null;
    this.huyHieuLucPhanTich();
    this.themNhatKy(`Đã xóa đỉnh ${lbl} và các đoạn đường liên thuộc.`, 'info');
  }

  xoaCacDinhDangChon() {
    if (this.doThiDangKhoa() || this.doThiChiDoc || this.dsMaDinhDangChon.size === 0) return 0;
    const soXeBiGiam = this.danhSachTram
      .filter((tram) => this.dsMaDinhDangChon.has(tram.maDinh))
      .reduce((sum, tram) => sum + tram.sucChua, 0);
    const soXeConLai = this.doiXe.length - soXeBiGiam;
    if (this.demBenhNhanDangHoatDong() > soXeConLai) {
      this.themNhatKy(`Không thể xóa các giao lộ đã chọn: đội xe còn ${soXeConLai} xe nhưng còn ${this.demBenhNhanDangHoatDong()} bệnh nhân đang chờ.`, 'warn');
      return 0;
    }
    this.luuLichSuHoanTac();
    this.dungVaDatLaiTrangThaiMoPhong(true);
    const ids = Array.from(this.dsMaDinhDangChon);
    for (const id of ids) this.doThi.xoaDinh(id);
    this.danhSachTram = this.danhSachTram.filter((s) => this.doThi.coDinh(s.maDinh));
    this.danhSachTram.forEach((s, idx) => { s.number = idx + 1; });
    this.danhSachTaiNan = this.danhSachTaiNan.filter((taiNan) => {
      if (taiNan.loaiViTri === 'edge') return this.doThi.coCanh(taiNan.maCanh);
      return this.doThi.coDinh(taiNan.maDinh);
    });
    this.dsMaDinhDangChon.clear();
    this.taoLaiDoiXe();
    this.ketQuaDatTram = null;
    this.huyHieuLucPhanTich();
    this.themNhatKy(`Đã xóa hàng loạt ${ids.length} đỉnh đã chọn.`, 'info');
    return ids.length;
  }

  xoaCanhTheoMa(maCanh) {
    if (this.doThiDangKhoa() || this.doThiChiDoc || !this.doThi.coCanh(maCanh)) return;
    this.luuLichSuHoanTac();
    this.dungVaDatLaiTrangThaiMoPhong(true);
    const e = this.doThi.canh(maCanh);
    const uLbl = this.doThi.dinh(e.u)?.label || e.u;
    const vLbl = this.doThi.dinh(e.v)?.label || e.v;
    this.doThi.xoaCanh(maCanh);
    this.danhSachTaiNan = this.danhSachTaiNan.filter((taiNan) =>
      taiNan.loaiViTri !== 'edge' || taiNan.maCanh !== maCanh
    );
    this.ketQuaDatTram = null;
    this.huyHieuLucPhanTich();
    this.themNhatKy(`Đã xóa đoạn đường ${uLbl} – ${vLbl}.`, 'info');
  }

  // ---- Trạm cứu thương ----
  laTram(maDinh) {
    return this.danhSachTram.some((s) => s.maDinh === maDinh);
  }

  layTram(maDinh) {
    return this.danhSachTram.find((s) => s.maDinh === maDinh) || null;
  }

  batTatTram(maDinh, soXeMacDinh = 2) {
    if (!this.doThi.coDinh(maDinh)) return null;
    const idx = this.danhSachTram.findIndex((s) => s.maDinh === maDinh);
    const lbl = this.doThi.dinh(maDinh).label;
    if (idx >= 0) {
      const soXeConLai = this.doiXe.length - this.danhSachTram[idx].sucChua;
      if (this.demBenhNhanDangHoatDong() > soXeConLai) {
        this.themNhatKy(`Không thể gỡ trạm S${this.danhSachTram[idx].number}: số xe còn lại (${soXeConLai}) thấp hơn số bệnh nhân đang chờ.`, 'warn');
        return { added: false, blocked: true };
      }
    }
    this.luuLichSuHoanTac();
    this.dungVaDatLaiTrangThaiMoPhong(true);
    if (idx >= 0) {
      this.danhSachTram.splice(idx, 1);
      this.danhSachTram.forEach((s, i) => { s.number = i + 1; });
      this.taoLaiDoiXe();
      this.ketQuaDatTram = null;
      this.themNhatKy(`Đã gỡ Trạm cứu thương khỏi đỉnh ${lbl}.`, 'info');
      return { added: false };
    }
    const number = this.danhSachTram.length + 1;
    const st = { maDinh, number, sucChua: soXeMacDinh, available: soXeMacDinh };
    this.danhSachTram.push(st);
    this.taoLaiDoiXe();
    this.themNhatKy(`🏥 Đã đặt Trạm S${number} tại đỉnh ${lbl} (${soXeMacDinh} xe).`, 'success');
    return { added: true, tram: st };
  }

  datSucChuaTram(maDinh, sucChua) {
    const st = this.layTram(maDinh);
    if (!st) return false;
    const giaTriDaGioiHan = Math.max(1, Math.min(SO_XE_TOI_DA_MOI_TRAM, Math.round(sucChua)));
    if (st.sucChua === giaTriDaGioiHan) return true;
    const soXeConLai = this.doiXe.length + giaTriDaGioiHan - st.sucChua;
    if (this.demBenhNhanDangHoatDong() > soXeConLai) {
      this.themNhatKy(`Không thể giảm biên chế: ${this.demBenhNhanDangHoatDong()} bệnh nhân cần ít nhất ${this.demBenhNhanDangHoatDong()} xe.`, 'warn');
      return false;
    }
    this.luuLichSuHoanTac();
    this.dungVaDatLaiTrangThaiMoPhong(true);
    st.sucChua = giaTriDaGioiHan;
    st.available = giaTriDaGioiHan;
    this.taoLaiDoiXe();
    this.themNhatKy(`Cập nhật biên chế Trạm S${st.number}: ${giaTriDaGioiHan} xe cứu thương (tối đa ${SO_XE_TOI_DA_MOI_TRAM} xe/trạm).`, 'info');
    return true;
  }

  async tuDongBoTriTram(k, soXeMoiTram = 2) {
    if (this.doThi.cacDinh.size === 0) {
      throw new Error('Bản đồ chưa có đỉnh nào để đặt trạm');
    }
    if (!loiCuuThuong.loiDaSanSang()) {
      throw new Error('Lõi WASM chưa sẵn sàng. Không thể đặt trạm.');
    }
    const cap = Math.max(1, Math.min(SO_XE_TOI_DA_MOI_TRAM, Math.round(soXeMoiTram)));
    const soLuongXeTheoKeHoach = Math.max(0, Math.round(k)) * cap;
    if (this.demBenhNhanDangHoatDong() > soLuongXeTheoKeHoach) {
      throw new Error(`Không thể giảm đội xe xuống ${soLuongXeTheoKeHoach} xe khi còn ${this.demBenhNhanDangHoatDong()} bệnh nhân đang chờ.`);
    }
    this.luuLichSuHoanTac();
    this.dungVaDatLaiTrangThaiMoPhong(true);
    const res = await loiCuuThuong.datTramChinhXac(this.doThi, k);
    this.ketQuaDatTram = res;
    this.danhSachTram = res.danhSachMaTram.map((nid, idx) => ({
      maDinh: nid,
      number: idx + 1,
      sucChua: cap,
      available: cap,
    }));
    this.taoLaiDoiXe();
    this.boNhoDemKhaNangTiepCan = null;
    const labels = res.danhSachMaTram.map((id, i) => `S${i + 1}(${this.doThi.dinh(id)?.label})`).join(', ');
    this.themNhatKy(
      `🏥 K-Center Exact (C++/WASM): ${res.k} trạm ${labels} · Thời gian xa nhất ${res.maxTimeMin.toFixed(2)} phút.`,
      'success'
    );
    return res;
  }

  // ---- Quản lý Điểm bị thương (tại đỉnh hoặc dọc theo cạnh) ----
  layTaiNan(maDinh) {
    return this.danhSachTaiNan.find((a) => a.maDinh === maDinh) || null;
  }

  demBenhNhanDangHoatDong() {
    let sum = 0;
    for (const a of this.danhSachTaiNan) {
      dongBoThongSoTaiNan(a);
      if (a.trangThai === TRANG_THAI_TAI_NAN.DANG_HOAT_DONG) sum += a.soBenhNhanConLai;
    }
    return sum;
  }

  layGioiHanBenhNhan() {
    return this.doiXe.length;
  }

  layHanMucChonConLai() {
    return Math.max(0, this.layGioiHanBenhNhan() - this.demBenhNhanDangHoatDong());
  }

  demBenhNhanDangCho() {
    let sum = 0;
    for (const a of this.danhSachTaiNan) {
      dongBoThongSoTaiNan(a);
      if (a.trangThai === TRANG_THAI_TAI_NAN.DANG_HOAT_DONG) sum += a.soBenhNhanDangCho;
    }
    return sum;
  }

  layTaiNanTheoMa(maTaiNan) {
    return this.danhSachTaiNan.find((taiNan) => taiNan.id === maTaiNan) || null;
  }

  themTaiNanTrenCanh(maCanh, diemTheGioi, soBenhNhan = 1, ghiLichSuHoanTac = true) {
    this.kiemTraQuyenChinhSuaTaiNan();
    const canh = this.doThi.canh(maCanh);
    if (!canh) throw new Error('Không tìm thấy đoạn đường được chọn.');

    const dinhU = this.doThi.dinh(canh.u);
    const dinhV = this.doThi.dinh(canh.v);
    const danhSachDiem = layHinhHocCanhTheoChieuUV(this.doThi, canh);
    const projection = diemGanNhatTrenDuongGhep(danhSachDiem, diemTheGioi);
    if (!projection || projection.dist > 18) {
      throw new Error('Hãy chọn gần đường hơn để đặt vị trí tai nạn.');
    }
    if (projection.tiLe < 0.04 || projection.tiLe > 0.96) {
      throw new Error('Vị trí tai nạn cần nằm trên thân đường, không quá sát giao lộ.');
    }

    if (!this.moPhong.dangChay) this.luuTruVaXoaTaiNanDaGiaiQuyet();

    const existing = this.danhSachTaiNan.find((taiNan) =>
      taiNan.loaiViTri === 'edge' && taiNan.maCanh === maCanh &&
      Math.abs(taiNan.tiLeTrenCanh - projection.tiLe) * (canh.lengthKm || 0) < 0.03
    );
    const gioiHanBenhNhan = this.layGioiHanBenhNhan();
    if (gioiHanBenhNhan < 1) {
      throw new Error('Cần có ít nhất một xe cứu thương trước khi đặt hiện trường.');
    }
    const soBenhNhanThem = Math.max(1, Math.round(soBenhNhan));
    const tongSoTiepTheo = existing ? existing.tongSoBenhNhan + soBenhNhanThem : soBenhNhanThem;
    if (this.layHanMucChonConLai() < (existing ? soBenhNhanThem : tongSoTiepTheo)) {
      throw new Error(`Tổng số người bị nạn không được vượt quá ${gioiHanBenhNhan} xe cứu thương hiện có.`);
    }

    if (ghiLichSuHoanTac) this.luuLichSuHoanTac();
    if (existing) {
      existing.tongSoBenhNhan = Math.min(gioiHanBenhNhan, tongSoTiepTheo);
      dongBoThongSoTaiNan(existing);
      this.themNhatKy(`Bổ sung nạn nhân tại ${existing.label}.`, 'warn');
      return existing;
    }

    const taiNan = taoTaiNan(null, Math.min(gioiHanBenhNhan, tongSoTiepTheo));
    const tenDuong = String(canh.tenDuong || '').trim();
    const vanBanDuong = tenDuong || `${dinhU?.label || canh.u} – ${dinhV?.label || canh.v}`;
    taiNan.id = `edge-${this.maTaiNanTiepTheo++}`;
    taiNan.loaiViTri = 'edge';
    taiNan.maCanh = maCanh;
    taiNan.tiLeTrenCanh = projection.tiLe;
    taiNan.position = { ...projection.diem };
    taiNan.label = `Trên ${vanBanDuong}`;
    taiNan.maDinh = null;
    taiNan.nguon = 'manual';
    this.danhSachTaiNan.push(taiNan);
    this.huyHieuLucDoThiDieuPhoi();
    this.themNhatKy(`Tạo hiện trường trên ${vanBanDuong}: ${taiNan.tongSoBenhNhan} người bị nạn.`, 'warn');
    return taiNan;
  }

  datTongBenhNhanTaiNanTrenCanh(maTaiNan, tongSoBenhNhanMoi, ghiLichSuHoanTac = true) {
    const taiNan = this.layTaiNanTheoMa(maTaiNan);
    if (!taiNan || taiNan.loaiViTri !== 'edge' || this.dangKhoaChinhSuaTaiNan()) return null;
    const soBenhNhanKhacDangHoatDong = this.danhSachTaiNan.reduce((sum, item) => {
      if (item.id === maTaiNan) return sum;
      dongBoThongSoTaiNan(item);
      return sum + (item.trangThai === TRANG_THAI_TAI_NAN.DANG_HOAT_DONG ? item.soBenhNhanConLai : 0);
    }, 0);
    const giaTriNhoNhatChoPhep = Math.max(1, taiNan.soBenhNhanDaCuu + taiNan.soBenhNhanDaPhanCong);
    const gioiHanToiDa = Math.max(giaTriNhoNhatChoPhep, this.layGioiHanBenhNhan() - soBenhNhanKhacDangHoatDong + taiNan.soBenhNhanDaCuu);
    const tongSoTiepTheo = Math.max(giaTriNhoNhatChoPhep, Math.min(gioiHanToiDa, Math.round(Number(tongSoBenhNhanMoi) || 0)));
    if (tongSoTiepTheo === taiNan.tongSoBenhNhan) return taiNan;
    if (ghiLichSuHoanTac) this.luuLichSuHoanTac();
    taiNan.tongSoBenhNhan = tongSoTiepTheo;
    dongBoThongSoTaiNan(taiNan);
    return taiNan;
  }

  xoaTaiNan(maTaiNan, ghiLichSuHoanTac = true) {
    if (this.dangKhoaChinhSuaTaiNan()) return false;
    const idx = this.danhSachTaiNan.findIndex((taiNan) => taiNan.id === maTaiNan || taiNan.maDinh === maTaiNan);
    if (idx < 0) return false;
    if (ghiLichSuHoanTac) this.luuLichSuHoanTac();
    const taiNan = this.danhSachTaiNan[idx];
    const label = taiNan.label || this.doThi.dinh(taiNan.maDinh)?.label || maTaiNan;
    this.danhSachTaiNan.splice(idx, 1);
    if (taiNan.loaiViTri === 'edge') this.huyHieuLucDoThiDieuPhoi();
    this.themNhatKy(`Đã gỡ hiện trường ${label}.`, 'info');
    return true;
  }

  // Lưu vào lịch sử thống kê và dọn sạch các điểm đã cứu (RESOLVED) của đợt trước khỏi bản đồ
  luuTruVaXoaTaiNanDaGiaiQuyet() {
    if (this.moPhong.dangChay) return 0;
    const danhSachTaiNanDaGiaiQuyet = this.danhSachTaiNan.filter((a) => {
      dongBoThongSoTaiNan(a);
      return a.trangThai === TRANG_THAI_TAI_NAN.DA_GIAI_QUYET;
    });
    if (danhSachTaiNanDaGiaiQuyet.length === 0) return 0;

    for (const a of danhSachTaiNanDaGiaiQuyet) {
      if (a.loaiViTri === 'edge') continue;
      const count = a.soBenhNhanDaCuu > 0 ? a.soBenhNhanDaCuu : a.tongSoBenhNhan;
      if (count > 0) {
        const prev = this.thongKeThuongTichDaLuu.get(a.maDinh) || { tongSoBenhNhan: 0, roundsCount: 0 };
        prev.tongSoBenhNhan += count;
        prev.roundsCount += 1;
        this.thongKeThuongTichDaLuu.set(a.maDinh, prev);
      }
    }
    this.danhSachTaiNan = this.danhSachTaiNan.filter((a) => a.trangThai !== TRANG_THAI_TAI_NAN.DA_GIAI_QUYET);
    if (danhSachTaiNanDaGiaiQuyet.some((a) => a.loaiViTri === 'edge')) this.huyHieuLucDoThiDieuPhoi();
    return danhSachTaiNanDaGiaiQuyet.length;
  }

  // Tổng hợp các điểm và tổng số lần/người bị thương tích lũy qua mọi đợt
  layThongKeThuongTichTheoDinh() {
    const map = new Map();
    for (const [maDinh, rec] of this.thongKeThuongTichDaLuu.entries()) {
      const n = this.doThi.dinh(maDinh);
      if (!n) continue;
      map.set(maDinh, {
        maDinh,
        label: n.label,
        tongSoBenhNhan: rec.tongSoBenhNhan,
        roundsCount: rec.roundsCount,
      });
    }
    for (const a of this.danhSachTaiNan) {
      if (a.loaiViTri === 'edge') continue;
      const n = this.doThi.dinh(a.maDinh);
      if (!n) continue;
      const cur = map.get(a.maDinh) || {
        maDinh: a.maDinh,
        label: n.label,
        tongSoBenhNhan: 0,
        roundsCount: 0,
      };
      cur.tongSoBenhNhan += a.tongSoBenhNhan;
      cur.roundsCount += 1;
      map.set(a.maDinh, cur);
    }
    return [...map.values()].sort(
      (x, y) => y.tongSoBenhNhan - x.tongSoBenhNhan || x.label.localeCompare(y.label)
    );
  }

  datTaiNan(maDinh, tongSoBenhNhanMoi, ghiLichSuHoanTac = true) {
    this.kiemTraQuyenChinhSuaTaiNan();
    if (!this.doThi.coDinh(maDinh)) return null;

    // Khi bắt đầu chọn điểm bị thương cho đợt mới sau khi đợt trước đã cứu xong:
    // tự động lưu thống kê & ẩn các chữ "✅ Đã cứu" của đợt trước để bản đồ không bị rối mắt!
    if (tongSoBenhNhanMoi > 0 && !this.moPhong.dangChay) {
      this.luuTruVaXoaTaiNanDaGiaiQuyet();
    }

    const lbl = this.doThi.dinh(maDinh).label;
    const idx = this.danhSachTaiNan.findIndex((a) => a.maDinh === maDinh);

    if (tongSoBenhNhanMoi <= 0) {
      if (idx >= 0) {
        if (ghiLichSuHoanTac) this.luuLichSuHoanTac();
        const ex = this.danhSachTaiNan[idx];
        // Không giảm xuống dưới số đã cứu / đang đón
        if (ex.soBenhNhanDaCuu + ex.soBenhNhanDaPhanCong > 0) {
          ex.tongSoBenhNhan = ex.soBenhNhanDaCuu + ex.soBenhNhanDaPhanCong;
          dongBoThongSoTaiNan(ex);
          return ex;
        }
        this.danhSachTaiNan.splice(idx, 1);
        this.themNhatKy(`Đã xóa điểm bị thương tại đỉnh ${lbl}.`, 'info');
      }
      return null;
    }

    // Tổng số bệnh nhân ở các điểm khác không được vượt quá số xe hiện có.
    let soBenhNhanKhacDangHoatDong = 0;
    for (const a of this.danhSachTaiNan) {
      dongBoThongSoTaiNan(a);
      if (a.maDinh !== maDinh && a.trangThai === TRANG_THAI_TAI_NAN.DANG_HOAT_DONG) {
        soBenhNhanKhacDangHoatDong += a.soBenhNhanConLai;
      }
    }
    const soBenhNhanDangHoatDongToiDaTaiDinh = Math.max(0, this.layGioiHanBenhNhan() - soBenhNhanKhacDangHoatDong);

    if (idx >= 0) {
      const ex = this.danhSachTaiNan[idx];
      dongBoThongSoTaiNan(ex);
      const giaTriNhoNhatChoPhep = Math.max(1, ex.soBenhNhanDaCuu + ex.soBenhNhanDaPhanCong);
      const tongSoBenhNhanToiDaTaiDinh = Math.max(giaTriNhoNhatChoPhep, ex.soBenhNhanDaCuu + soBenhNhanDangHoatDongToiDaTaiDinh);
      const giaTriDaGioiHan = Math.max(giaTriNhoNhatChoPhep, Math.min(tongSoBenhNhanToiDaTaiDinh, Math.round(tongSoBenhNhanMoi)));
      if (giaTriDaGioiHan === ex.tongSoBenhNhan) {
        return ex;
      }
      if (ghiLichSuHoanTac) this.luuLichSuHoanTac();
      const daDuocGiaiQuyet = ex.trangThai === TRANG_THAI_TAI_NAN.DA_GIAI_QUYET;
      ex.tongSoBenhNhan = giaTriDaGioiHan;
      dongBoThongSoTaiNan(ex);

      if (ghiLichSuHoanTac) {
        const tongSoBenhNhanDangHoatDong = this.demBenhNhanDangHoatDong();
        if (daDuocGiaiQuyet && ex.trangThai === TRANG_THAI_TAI_NAN.DANG_HOAT_DONG) {
          this.themNhatKy(
            `🩹 Điểm ${lbl} phát sinh thêm ${ex.soBenhNhanConLai} nạn nhân mới (đợt chọn: ${tongSoBenhNhanDangHoatDong}/${this.layGioiHanBenhNhan()}) — kích hoạt lại ACTIVE.`,
            'warn'
          );
        } else {
          this.themNhatKy(
            `🩹 Cập nhật hiện trường ${lbl}: cần cứu ${ex.soBenhNhanConLai} người (tổng đợt chọn: ${tongSoBenhNhanDangHoatDong}/${this.layGioiHanBenhNhan()}).`,
            'warn'
          );
        }
      }
      return ex;
    }

    if (soBenhNhanDangHoatDongToiDaTaiDinh <= 0) {
      return null;
    }

    if (ghiLichSuHoanTac) this.luuLichSuHoanTac();
    const giaTriMoiDaGioiHan = Math.max(1, Math.min(soBenhNhanDangHoatDongToiDaTaiDinh, Math.round(tongSoBenhNhanMoi)));
    const dinh = this.doThi.dinh(maDinh);
    const taiNan = taoTaiNan(maDinh, giaTriMoiDaGioiHan);
    taiNan.id = `node-${maDinh}`;
    taiNan.loaiViTri = 'node';
    taiNan.label = dinh?.label || `Đỉnh ${maDinh}`;
    taiNan.position = dinh ? { x: dinh.x, y: dinh.y } : null;
    this.danhSachTaiNan.push(taiNan);
    if (ghiLichSuHoanTac) {
      const tongSoBenhNhanDangHoatDong = this.demBenhNhanDangHoatDong();
      this.themNhatKy(
        `🩹 Đánh dấu hiện trường mới tại đỉnh ${lbl}: ${taiNan.tongSoBenhNhan} người (tổng đợt chọn: ${tongSoBenhNhanDangHoatDong}/${this.layGioiHanBenhNhan()}).`,
        'warn'
      );
    }
    return taiNan;
  }

  // Sinh tai nan ngau nhien tren than cac canh duong, khong chi tai giao lo.
  async taoTaiNanNgauNhien(soTaiNan, tongSoBenhNhan, soTramDuocYeuCau) {
    const count = Math.round(Number(soTaiNan));
    const victims = Math.round(Number(tongSoBenhNhan));
    const soTramBatBuoc = Math.round(Number(soTramDuocYeuCau));

    this.kiemTraQuyenChinhSuaTaiNan();
    if (!Number.isInteger(soTramBatBuoc) || soTramBatBuoc < 1 || soTramBatBuoc > 10) {
      throw new Error('Số trạm yêu cầu phải nằm trong khoảng 1–10.');
    }
    if (this.danhSachTram.length !== soTramBatBuoc) {
      throw new Error(`Cần đặt đúng ${soTramBatBuoc} trạm trước khi random tai nạn (hiện có ${this.danhSachTram.length}).`);
    }
    const gioiHanBenhNhan = this.layGioiHanBenhNhan();
    if (gioiHanBenhNhan < 1) {
      throw new Error('Cần có ít nhất một xe cứu thương trước khi tạo tai nạn.');
    }
    if (!Number.isInteger(count) || count < 1 || count > gioiHanBenhNhan) {
      throw new Error(`Số vị trí tai nạn phải nằm trong khoảng 1–${gioiHanBenhNhan}, theo số xe hiện có.`);
    }
    if (!Number.isInteger(victims) || victims < count || victims > gioiHanBenhNhan) {
      throw new Error(`Tổng số người bị nạn phải từ ${count} đến ${gioiHanBenhNhan}, bằng số xe cứu thương hiện có.`);
    }

    // Lấy token phiên trước khi await để phát hiện lần gọi mới hơn chồng lên.
    const maTacVu = ++this.soThuTuTacVuTaiNan;
    const soLuongXeLucBatDau = this.layGioiHanBenhNhan();

    const danhSachDinhTiepCan = await this.capNhatKhaNangKetNoi();

    // Sau await, trạng thái có thể đã đổi: Demo chuyển RUNNING, hoặc một lần
    // Random mới hơn đã được gọi. Khi đó phải hủy thao tác này trước khi
    // chạm vào sim/fleet/danh sách tai nạn của phiên đang chạy.
    if (maTacVu !== this.soThuTuTacVuTaiNan) {
      throw new Error('Thao tác random tai nạn đã bị thay thế bởi một lần gọi mới hơn.');
    }
    this.kiemTraQuyenChinhSuaTaiNan();
    if (this.layGioiHanBenhNhan() !== soLuongXeLucBatDau) {
      throw new Error('Số xe cứu thương đã thay đổi trong lúc tạo kịch bản. Vui lòng thử lại.');
    }

    const candidates = this.doThi.danhSachCanh().filter((canh) =>
      danhSachDinhTiepCan.has(canh.u) && danhSachDinhTiepCan.has(canh.v) &&
      Number(canh.lengthKm || 0) > 0.02
    );
    if (candidates.length < count) {
      throw new Error(`Chỉ còn ${candidates.length} đoạn đường có thể tiếp cận; không đủ ${count} vị trí tai nạn. Hãy giảm số điểm tai nạn.`);
    }

    const shuffled = [...candidates];
    for (let i = shuffled.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    const cacCanhDangChon = shuffled.slice(0, count);

    const soBenhNhanMoiTaiNan = Array(count).fill(1);
    for (let conLai = victims - count; conLai > 0; conLai -= 1) {
      soBenhNhanMoiTaiNan[Math.floor(Math.random() * count)] += 1;
    }

    const coTaiNanCuChuaGiaiQuyet = this.danhSachTaiNan.some((taiNan) => {
      dongBoThongSoTaiNan(taiNan);
      return taiNan.trangThai === TRANG_THAI_TAI_NAN.DANG_HOAT_DONG && taiNan.soBenhNhanConLai > 0;
    });
    if (coTaiNanCuChuaGiaiQuyet) {
      throw new Error('Vẫn còn tai nạn cũ chưa được giải quyết. Hãy xóa hoặc hoàn tất kịch bản cũ trước khi random lượt mới.');
    }

    this.luuLichSuHoanTac();
    this.dungVaDatLaiTrangThaiMoPhong(false);
    this.luuTruVaXoaTaiNanDaGiaiQuyet();
    this.danhSachTaiNan = [];
    this.huyHieuLucDoThiDieuPhoi();

    const generated = cacCanhDangChon.map((canh, index) => {
      const tiLe = 0.15 + Math.random() * 0.70;
      const from = this.doThi.dinh(canh.u);
      const to = this.doThi.dinh(canh.v);
      const danhSachDiem = layHinhHocCanhTheoChieuUV(this.doThi, canh);
      const position = diemTaiTiLeDuongGhep(danhSachDiem, tiLe);
      const tenDuong = String(canh.tenDuong || '').trim();
      const label = `Trên ${tenDuong || `${from?.label || canh.u} – ${to?.label || canh.v}`}`;
      const taiNan = taoTaiNan(null, soBenhNhanMoiTaiNan[index]);
      taiNan.id = `edge-${this.maTaiNanTiepTheo++}`;
      taiNan.loaiViTri = 'edge';
      taiNan.maCanh = canh.id;
      taiNan.tiLeTrenCanh = tiLe;
      taiNan.position = position;
      taiNan.label = label;
      taiNan.maDinh = null;
      taiNan.nguon = 'random';
      taiNan.kichBanNgauNhien = true;
      this.danhSachTaiNan.push(taiNan);
      this.themNhatKy(`Tạo hiện trường ngẫu nhiên ${label}: ${taiNan.tongSoBenhNhan} người bị nạn.`, 'warn');
      return { id: taiNan.id, maCanh: canh.id, label, position, victims: taiNan.tongSoBenhNhan };
    });

    this.themNhatKy(
      `Kịch bản ngẫu nhiên: ${generated.length} vị trí tai nạn dọc đường, tổng ${victims} người bị nạn.`,
      'info'
    );

    return {
      incidents: generated,
      soTaiNan: generated.length,
      tongSoBenhNhan: victims,
      soLuongPhuongAn: candidates.length,
    };
  }

  // ---- Khởi chạy Điều phối một lượt: phân công do C++/WASM quyết định ----
  async batDauMoPhongDieuPhoi() {
    if (!loiCuuThuong.loiDaSanSang()) {
      throw new Error('Lõi WASM chưa sẵn sàng. Không thể điều phối.');
    }
    if (this.danhSachTram.length === 0) {
      throw new Error('Chưa có trạm cứu thương nào! Hãy đặt trạm (phím S hoặc K-Center) trước.');
    }

    const tongSoBenhNhanDangHoatDong = this.demBenhNhanDangHoatDong();
    if (tongSoBenhNhanDangHoatDong > this.layGioiHanBenhNhan()) {
      throw new Error(`Có ${tongSoBenhNhanDangHoatDong} bệnh nhân nhưng chỉ có ${this.layGioiHanBenhNhan()} xe cứu thương. Hãy giảm số bệnh nhân hoặc tăng số xe.`);
    }
    if (this.danhSachTaiNan.length === 0 || tongSoBenhNhanDangHoatDong === 0) {
      return {
        blocked: true,
        reason: 'no_active_incidents',
        thongBao: '⚠️ Chưa có điểm bị thương mới! Vui lòng chọn thêm điểm bị thương trên bản đồ (phím A) trước khi xuất kích.',
        soXeDaDieuPhoi: 0,
        soBenhNhanDangCho: 0,
      };
    }

    const soBenhNhanDangChoTruocDo = this.demBenhNhanDangCho();
    if (soBenhNhanDangChoTruocDo === 0) {
      return {
        blocked: false,
        daDuocDieuPhoi: true,
        thongBao: 'Các nạn nhân hiện tại đều đã có xe cứu thương đang di chuyển tới đón.',
        soXeDaDieuPhoi: 0,
        soBenhNhanDangCho: 0,
      };
    }

    const cacXeRanh = this.doiXe.filter((v) => v.giaiDoan === GIAI_DOAN_XE.SAN_SANG);
    if (cacXeRanh.length === 0) {
      return {
        blocked: true,
        reason: 'no_idle_vehicle',
        thongBao: '⚠️ Hiện không có xe sẵn sàng ở trạm. Hãy chờ các xe đang làm nhiệm vụ đưa bệnh nhân về bệnh viện gốc.',
        soXeDaDieuPhoi: 0,
        soBenhNhanDangCho: soBenhNhanDangChoTruocDo,
      };
    }

    const doThiDieuPhoi = this.layDoThiDieuPhoi();
    const danhSachTaiNanDangHoatDong = this.danhSachTaiNan
      .filter((taiNan) => {
        dongBoThongSoTaiNan(taiNan);
        return taiNan.trangThai === TRANG_THAI_TAI_NAN.DANG_HOAT_DONG && taiNan.soBenhNhanDangCho > 0;
      })
      .map((taiNan) => ({
        taiNan,
        maDinhLoTrinh: taiNan.loaiViTri === 'edge' ? taiNan.maDinhLoTrinh : taiNan.maDinh,
        tongSoBenhNhan: taiNan.tongSoBenhNhan,
        soBenhNhanDaCuu: taiNan.soBenhNhanDaCuu,
        soBenhNhanDaPhanCong: taiNan.soBenhNhanDaPhanCong,
      }));

    if (danhSachTaiNanDangHoatDong.some((item) => !Number.isInteger(item.maDinhLoTrinh))) {
      throw new Error('Không xác định được đỉnh định tuyến cho tai nạn trên cạnh.');
    }

    const plan = await loiCuuThuong.chayDieuPhoiThamLam(doThiDieuPhoi, this.danhSachTram, danhSachTaiNanDangHoatDong);
    const batDauMoi = this.doiXe.every((v) => v.giaiDoan === GIAI_DOAN_XE.SAN_SANG);

    // Áp dụng availability đúng như C++ đã tính và commit.
    for (const update of plan.capNhatTram) {
      const tram = this.layTram(update.maDinh);
      if (tram) tram.available = update.available;
    }
    for (const outcome of plan.danhSachTaiNan) {
      const taiNan = outcome.taiNan;
      if (taiNan) {
        taiNan.soBenhNhanDaPhanCong = outcome.tongSoBenhNhanDaPhanCong;
        dongBoThongSoTaiNan(taiNan);
      }
    }

    const danhSachXeDuocPhanCong = apDungKeHoachDieuPhoi({ doiXe: this.doiXe, danhSachLoTrinh: plan.danhSachLoTrinh });

    if (batDauMoi) {
      this.moPhong.timeMin = 0;
      this.moPhong.thoiDiemKetThucCuuPhut = null;
      this.moPhong.tongSoBenhNhanDaCuu = 0;
    }
    this.moPhong.dangChay = danhSachXeDuocPhanCong.length > 0;
    this.moPhong.tamDung = false;
    this.moPhong.hoanTat = false;

    for (const canhBao of plan.danhSachCanhBao) {
      this.themNhatKy(`⚠️ ${canhBao}`, 'error');
    }

    plan.danhSachLoTrinh.forEach((loTrinh, index) => {
      const xe = danhSachXeDuocPhanCong[index];
      if (!xe) return;
      const tram = this.layTram(loTrinh.maTram);
      const labels = loTrinh.duongDi.nodes
        .map((id) => doThiDieuPhoi.dinh(id)?.label || `#${id}`)
        .join('→');
      this.themNhatKy(
        `🚑 ${xe.id} xuất kích từ S${tram?.number ?? '?'} → ${loTrinh.taiNan?.label || `đỉnh ${loTrinh.maDinhTaiNan}`} [${labels}] · ${loTrinh.duongDi.lengthKm.toFixed(2)} km · ${loTrinh.duongDi.timeMin.toFixed(2)} phút (Greedy, C++).`,
        'dispatch'
      );
    });

    const soBenhNhanDangCho = this.demBenhNhanDangCho();
    if (soBenhNhanDangCho > 0 && plan.tongSoXeDuocDieuPhoi > 0) {
      this.themNhatKy(
        `⏳ Đã điều ${plan.tongSoXeDuocDieuPhoi} xe (1 xe = 1 người). Còn ${soBenhNhanDangCho} người chưa có xe trong lượt này; bản rút gọn không tạo đợt tiếp theo.`,
        'warn'
      );
    }

    return {
      blocked: false,
      soXeDaDieuPhoi: plan.tongSoXeDuocDieuPhoi,
      soBenhNhanDangCho: soBenhNhanDangCho,
      shortage: plan.thieuXe,
      canhBaoKhongTheDen: plan.danhSachCanhBao,
    };
  }

  layChiSoHieuQua() {
    const V = this.doThi.cacDinh.size;
    const E = this.doThi.cacCanh.size;
    const soLuongTram = this.danhSachTram.length;
    let soXeRanh = 0;
    let soBenhNhanDangDuocCuu = 0;
    let soLuongHoanTat = 0;

    for (const v of this.doiXe) {
      if (v.giaiDoan === GIAI_DOAN_XE.SAN_SANG) soXeRanh += 1;
      else soBenhNhanDangDuocCuu += 1;
      if (v.nhiemVuHoanTat) soLuongHoanTat += 1;
    }

    const soBenhNhanDangHoatDong = this.demBenhNhanDangHoatDong();
    const soBenhNhanDangCho = this.demBenhNhanDangCho();
    const tongSoBenhNhan = this.danhSachTaiNan.reduce((s, a) => s + a.tongSoBenhNhan, 0);

    return {
      V,
      E,
      soLuongTram,
      tongSoXe: this.doiXe.length,
      soXeRanh,
      soBenhNhanDangDuocCuu,
      soLuongHoanTat,
      soBenhNhanDangHoatDong,
      soBenhNhanDangCho,
      tongSoBenhNhan,
      rescuedVictims: this.moPhong.tongSoBenhNhanDaCuu,
      backend: loiCuuThuong.nhanNenTang(),
      coreReady: loiCuuThuong.loiDaSanSang(),
      loiThuatToan: this.loiThuatToan,
    };
  }


}
