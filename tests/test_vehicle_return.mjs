// test_vehicle_return.mjs — Xe phải đưa bệnh nhân về đúng bệnh viện gốc.
// Chạy: node tests/test_vehicle_return.mjs
import assert from 'node:assert/strict';
import {
  THOI_GIAN_TAI_HIEN_TRUONG_PHUT,
  GIAI_DOAN_XE,
  daoNguocLoTrinh,
  capNhatKhungMoPhongMotLuot,
} from '../web/js/core/dispatch.js';

const start = { x: 0, y: 0 };
const middle = { x: 50, y: 0 };
const end = { x: 100, y: 0 };
const loTrinh = {
  reachable: true,
  timeMin: 2,
  lengthKm: 1,
  nodes: [10, 20, 30],
  edges: [100, 200],
  duongDi: [start, middle, end],
  geometryPath: [start, middle, end],
  legs: [
    { maCanh: 100, timeMin: 1, tongThoiGianPhutTichLuy: 1, geometry: [start, middle], toaDoDau: start, toaDoCuoi: middle },
    { maCanh: 200, timeMin: 1, tongThoiGianPhutTichLuy: 2, geometry: [middle, end], toaDoDau: middle, toaDoCuoi: end },
  ],
};

const reversed = daoNguocLoTrinh(loTrinh);
assert.deepEqual(reversed.nodes, [30, 20, 10]);
assert.deepEqual(reversed.edges, [200, 100]);
assert.deepEqual(reversed.geometryPath, [end, middle, start]);
assert.deepEqual(reversed.legs.map((leg) => leg.tongThoiGianPhutTichLuy), [1, 2]);
assert.deepEqual(reversed.legs[0].geometry, [end, middle]);

const taiNan = {
  tongSoBenhNhan: 1,
  soBenhNhanDaCuu: 0,
  soBenhNhanDaPhanCong: 1,
  soBenhNhanDangCho: 0,
  soBenhNhanConLai: 1,
  trangThai: 'dangHoatDong',
};
const xe = {
  id: 'AMB-01',
  maTramGoc: 10,
  soThuTuTramGoc: 2,
  maHienThiTramGoc: 'S2',
  maTramHienTai: 10,
  soThuTuTramHienTai: 2,
  maHienThiTramHienTai: 'S2',
  giaiDoan: GIAI_DOAN_XE.DANG_DEN_HIEN_TRUONG,
  loTrinhDangChay: loTrinh,
  thoiGianDaDiPhut: 0,
  thoiGianTaiHienTruongPhut: 0,
  daGhiNhanTiepNhanBenhNhan: false,
  daGhiNhanCuuBenhNhan: false,
  nhiemVuHoanTat: false,
  dangChoBenhNhan: false,
  soBenhNhanDuKienCuu: 1,
  soChuyenDaHoanTat: 0,
  maDinhTaiNanDich: 30,
  nhanTaiNanDich: 'Tai nạn A',
  taiNanDich: taiNan,
  x: 0,
  y: 0,
  gocNghieng: 0,
};
const doiXe = [xe];
const danhSachTram = [{ maDinh: 10, number: 2, available: 0, sucChua: 1 }];
const danhSachTaiNan = [taiNan];
const moPhong = { timeMin: 0, tongSoBenhNhanDaCuu: 0, dangChay: true, tamDung: false, hoanTat: false, thoiDiemKetThucCuuPhut: null };
const trangThai = { doiXe, danhSachTaiNan, danhSachTram, moPhong };

// 1) Xe đi từ bệnh viện gốc tới hiện trường.
let events = capNhatKhungMoPhongMotLuot(2.1, trangThai);
assert.equal(xe.giaiDoan, GIAI_DOAN_XE.TAI_HIEN_TRUONG);
assert.ok(events.some((event) => event.type === 'vehicle_arrived'));
assert.equal(taiNan.soBenhNhanDaCuu, 1, 'phải ghi nhận đã cứu ngay khi xe tới hiện trường');
assert.equal(taiNan.soBenhNhanDaPhanCong, 0);
assert.equal(taiNan.trangThai, 'daGiaiQuyet');
assert.equal(moPhong.tongSoBenhNhanDaCuu, 1, 'tổng số đã cứu không bị cộng hai lần');

// 2) Xe tiếp nhận bệnh nhân và bắt đầu quay lại đúng bệnh viện S2.
events = capNhatKhungMoPhongMotLuot(THOI_GIAN_TAI_HIEN_TRUONG_PHUT + 0.01, trangThai);
assert.equal(xe.giaiDoan, GIAI_DOAN_XE.DANG_QUAY_VE);
assert.equal(xe.dangChoBenhNhan, true);
assert.equal(xe.loTrinhDangChay.duongDi[0].x, end.x, 'tuyến về phải bắt đầu tại hiện trường');
assert.equal(xe.loTrinhDangChay.duongDi.at(-1).x, start.x, 'tuyến về phải kết thúc tại bệnh viện gốc');
assert.equal(taiNan.soBenhNhanDaCuu, 1, 'không được ghi nhận cứu lần thứ hai khi tiếp nhận bệnh nhân');
assert.equal(taiNan.soBenhNhanDaPhanCong, 0, 'đã chuyển từ đang phân công sang đã cứu tại hiện trường');
assert.equal(moPhong.tongSoBenhNhanDaCuu, 1, 'tổng số đã cứu không bị cộng hai lần');
assert.ok(events.some((event) => event.type === 'patient_loaded'));

// 3) Xe về tới bệnh viện gốc, hoàn tất giao bệnh nhân và sẵn sàng cho lượt sau.
events = capNhatKhungMoPhongMotLuot(2.1, trangThai);
assert.equal(xe.giaiDoan, GIAI_DOAN_XE.SAN_SANG);
assert.equal(xe.maTramHienTai, xe.maTramGoc);
assert.equal(xe.dangChoBenhNhan, false);
assert.equal(xe.loTrinhDangChay, null);
assert.equal(xe.soChuyenDaHoanTat, 1);
assert.equal(taiNan.soBenhNhanDaCuu, 1, 'không cộng thêm lần nữa khi xe về trạm');
assert.equal(taiNan.soBenhNhanDaPhanCong, 0);
assert.equal(taiNan.trangThai, 'daGiaiQuyet');
assert.equal(moPhong.tongSoBenhNhanDaCuu, 1, 'tổng số đã cứu không bị cộng hai lần');
assert.equal(danhSachTram[0].available, 1, 'xe đã quay về thì phải được tính là xe sẵn sàng ở trạm gốc');
assert.ok(events.some((event) => event.type === 'rescue_complete'));
assert.ok(events.some((event) => event.type === 'mission_complete'));
assert.equal(moPhong.dangChay, false);

console.log('VEHICLE RETURN TESTS: PASS');
