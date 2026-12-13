import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TrangThaiUngDung } from '../web/js/state.js';
import { khoiTaoLoiCuuThuong, timDuongDiNganNhat } from '../web/js/adapters/ambulance_wasm.js';
import { diemTaiTiLeDuongGhep } from '../web/js/core/geometry.js';
import { DoThiPhang } from '../web/js/core/planar_insert.js';

await khoiTaoLoiCuuThuong();

const ganBang = (actual, expected, tolerance = 1e-5) => Math.abs(actual - expected) <= tolerance;

function taoTrangThaiLienThong(nodeCount = 10) {
  const trangThai = new TrangThaiUngDung();
  const ids = [];
  for (let i = 0; i < nodeCount; i += 1) {
    const gocNghieng = (Math.PI * 2 * i) / nodeCount;
    ids.push(trangThai.doThi.themDinh(
      300 + Math.cos(gocNghieng) * 180,
      300 + Math.sin(gocNghieng) * 180,
      `N${i + 1}`,
      true
    ));
  }
  for (let i = 0; i < nodeCount; i += 1) {
    trangThai.doThi.themCanh(ids[i], ids[(i + 1) % nodeCount], 'main', 0.2, 50, 'Đường vòng');
  }
  return trangThai;
}

const trangThai = taoTrangThaiLienThong(10);
await trangThai.tuDongBoTriTram(2, 2);
assert.equal(trangThai.danhSachTram.length, 2, 'phải đặt đúng 2 trạm trước random');

const soDinhBanDau = trangThai.doThi.cacDinh.size;
const soCanhBanDau = trangThai.doThi.cacCanh.size;
assert.equal(trangThai.layGioiHanBenhNhan(), 4, '2 stations × 2 vehicles must produce a limit of 4 patients');
await assert.rejects(() => trangThai.taoTaiNanNgauNhien(3, 5, 2), /đến 4, bằng số xe/, 'must reject more patients than current vehicles');
const scenario = await trangThai.taoTaiNanNgauNhien(3, 4, 2);
assert.equal(scenario.soTaiNan, 3);
assert.equal(scenario.tongSoBenhNhan, 4);
assert.equal(trangThai.danhSachTaiNan.length, 3, 'phải sinh đúng 3 hiện trường');
assert.equal(trangThai.demBenhNhanDangHoatDong(), 4, 'tổng bệnh nhân không được vượt số xe hiện có');
assert.equal(new Set(trangThai.danhSachTaiNan.map((taiNan) => taiNan.maCanh)).size, 3, 'không được chọn trùng đoạn đường');
assert.ok(trangThai.danhSachTaiNan.every((taiNan) => taiNan.loaiViTri === 'edge'), 'tai nạn ngẫu nhiên phải nằm trên đoạn đường');
assert.ok(trangThai.danhSachTaiNan.every((taiNan) => Number.isFinite(taiNan.position?.x) && Number.isFinite(taiNan.position?.y)), 'mỗi hiện trường phải có tọa độ');
assert.ok(trangThai.danhSachTaiNan.every((taiNan) => taiNan.tiLeTrenCanh > 0.1 && taiNan.tiLeTrenCanh < 0.9), 'tai nạn phải nằm trên thân đường, không sát giao lộ');
assert.ok(trangThai.danhSachTaiNan.every((taiNan) => taiNan.nguon === 'random'), 'phải đánh dấu hiện trường sinh ngẫu nhiên');

// Tai nạn trên cạnh được đưa vào một bản sao đồ thị bằng các đỉnh ảo.
// Đồ thị gốc HCMUE/đồ thị người dùng không bị thay đổi.
const doThiDieuPhoiTam = trangThai.layDoThiDieuPhoi();
assert.equal(trangThai.doThi.cacDinh.size, soDinhBanDau, 'không được thêm đỉnh ảo vào đồ thị gốc');
assert.equal(trangThai.doThi.cacCanh.size, soCanhBanDau, 'không được chia cạnh trong đồ thị gốc');
assert.equal(doThiDieuPhoiTam.cacDinh.size, soDinhBanDau + 3, 'bản sao định tuyến có thêm 3 đỉnh tai nạn ảo');
assert.equal(doThiDieuPhoiTam.cacCanh.size, soCanhBanDau + 3, 'mỗi vị trí tai nạn chia một cạnh thành hai cạnh');
assert.ok(trangThai.danhSachTaiNan.every((taiNan) => taiNan.maDinh === null), 'đỉnh ảo không được ghi đè nodeId của đồ thị gốc');
assert.ok(trangThai.danhSachTaiNan.every((taiNan) => doThiDieuPhoiTam.coDinh(taiNan.maDinhLoTrinh)), 'mỗi tai nạn phải có đỉnh định tuyến');
for (const tram of trangThai.danhSachTram) {
  for (const taiNan of trangThai.danhSachTaiNan) {
    const loTrinh = await timDuongDiNganNhat(doThiDieuPhoiTam, tram.maDinh, taiNan.maDinhLoTrinh);
    assert.ok(loTrinh.reachable, 'Dijkstra phải đi được từ trạm đến vị trí tai nạn trên đường');
  }
}

const dispatch = await trangThai.batDauMoPhongDieuPhoi();
assert.ok(dispatch.soXeDaDieuPhoi > 0, 'phải có xe được điều đi');
assert.equal(dispatch.soBenhNhanDangCho, 0, 'the patient limit must prevent people waiting for another dispatch round');
assert.equal(dispatch.shortage, false, 'the current fleet must be sufficient for the demo batch');
assert.equal(trangThai.moPhong.dangChay, true, 'mô phỏng phải bắt đầu');
assert.ok(trangThai.doiXe.some((xe) => xe.giaiDoan !== 'sanSang'), 'ít nhất một xe phải rời trạm');
assert.ok(trangThai.doiXe.some((xe) => xe.loTrinhDangChay?.geometryPath?.length > 1), 'xe phải nhận được tuyến đường hình học để animation');

// Một sự cố thủ công có thể đặt chính xác trên cạnh, không cần chọn đỉnh.
const manual = taoTrangThaiLienThong(6);
await manual.tuDongBoTriTram(1, 2);
const canhThuCong = manual.doThi.danhSachCanh()[0];
const dinhDauThuCong = manual.doThi.dinh(canhThuCong.u);
const dinhCuoiThuCong = manual.doThi.dinh(canhThuCong.v);
const diemThuCong = diemTaiTiLeDuongGhep([dinhDauThuCong, dinhCuoiThuCong], 0.35);
const taiNanThuCong = manual.themTaiNanTrenCanh(canhThuCong.id, diemThuCong, 1, false);
assert.equal(taiNanThuCong.loaiViTri, 'edge');
assert.equal(taiNanThuCong.maCanh, canhThuCong.id);
assert.ok(Math.abs(taiNanThuCong.tiLeTrenCanh - 0.35) < 1e-6);
const doThiDieuPhoiThuCong = manual.layDoThiDieuPhoi();
assert.equal(manual.doThi.cacDinh.size, 6);
assert.equal(manual.doThi.cacCanh.size, 6);
assert.equal(doThiDieuPhoiThuCong.cacDinh.size, 7);
assert.ok((await timDuongDiNganNhat(doThiDieuPhoiThuCong, manual.danhSachTram[0].maDinh, taiNanThuCong.maDinhLoTrinh)).reachable);

// Nếu geometry của cạnh được lưu ngược hướng u -> v, fraction vẫn phải tính từ u.
const hinhHocDaDaoChieu = taoTrangThaiLienThong(4);
await hinhHocDaDaoChieu.tuDongBoTriTram(1, 1);
const canhDaDaoChieu = hinhHocDaDaoChieu.doThi.danhSachCanh()[0];
const uDaDaoChieu = hinhHocDaDaoChieu.doThi.dinh(canhDaDaoChieu.u);
const vDaDaoChieu = hinhHocDaDaoChieu.doThi.dinh(canhDaDaoChieu.v);
canhDaDaoChieu.geometry = [{ ...vDaDaoChieu }, { ...uDaDaoChieu }];
const dinhDuKienBatDauTuU = diemTaiTiLeDuongGhep([uDaDaoChieu, vDaDaoChieu], 0.32);
const taiNanDaDaoChieu = hinhHocDaDaoChieu.themTaiNanTrenCanh(canhDaDaoChieu.id, dinhDuKienBatDauTuU, 1, false);
assert.ok(Math.abs(taiNanDaDaoChieu.tiLeTrenCanh - 0.32) < 1e-6, 'fraction phải được chuẩn hóa theo hướng u -> v');
assert.ok(Math.hypot(taiNanDaDaoChieu.position.x - dinhDuKienBatDauTuU.x, taiNanDaDaoChieu.position.y - dinhDuKienBatDauTuU.y) < 1e-6);

// Hai tai nạn trên cùng một cạnh phải tạo hai đỉnh ảo đúng vị trí, không làm mất phần cạnh còn lại.
const canhTrungNhau = taoTrangThaiLienThong(5);
await canhTrungNhau.tuDongBoTriTram(1, 2);
const canhChung = canhTrungNhau.doThi.danhSachCanh()[0];
const diemDauChung = canhTrungNhau.doThi.dinh(canhChung.u);
const diemCuoiChung = canhTrungNhau.doThi.dinh(canhChung.v);
for (const tiLe of [0.28, 0.72]) {
  const diem = diemTaiTiLeDuongGhep([diemDauChung, diemCuoiChung], tiLe);
  canhTrungNhau.themTaiNanTrenCanh(canhChung.id, diem, 1, false);
}
const doThiDieuPhoiChung = canhTrungNhau.layDoThiDieuPhoi();
assert.equal(canhChung.id, canhTrungNhau.danhSachTaiNan[0].maCanh);
assert.equal(canhTrungNhau.danhSachTaiNan[0].maCanh, canhTrungNhau.danhSachTaiNan[1].maCanh);
assert.equal(doThiDieuPhoiChung.cacDinh.size, canhTrungNhau.doThi.cacDinh.size + 2);
assert.equal(doThiDieuPhoiChung.cacCanh.size, canhTrungNhau.doThi.cacCanh.size + 2);
assert.notEqual(canhTrungNhau.danhSachTaiNan[0].maDinhLoTrinh, canhTrungNhau.danhSachTaiNan[1].maDinhLoTrinh);
assert.ok((await Promise.all(canhTrungNhau.danhSachTaiNan.map((taiNan) =>
  timDuongDiNganNhat(doThiDieuPhoiChung, canhTrungNhau.danhSachTram[0].maDinh, taiNan.maDinhLoTrinh)
))).every((loTrinh) => loTrinh.reachable));
const [dinhAoDauTien, dinhAoThuHai] = canhTrungNhau.danhSachTaiNan.map((taiNan) => taiNan.maDinhLoTrinh);
const phanTuU = doThiDieuPhoiChung.danhSachCanh().find((canh) =>
  (canh.u === canhChung.u && canh.v === dinhAoDauTien) || (canh.v === canhChung.u && canh.u === dinhAoDauTien)
);
const phanGiua = doThiDieuPhoiChung.danhSachCanh().find((canh) =>
  (canh.u === dinhAoDauTien && canh.v === dinhAoThuHai) || (canh.v === dinhAoDauTien && canh.u === dinhAoThuHai)
);
const phanDenV = doThiDieuPhoiChung.danhSachCanh().find((canh) =>
  (canh.u === dinhAoThuHai && canh.v === canhChung.v) || (canh.v === dinhAoThuHai && canh.u === canhChung.v)
);
assert.ok(phanTuU && phanGiua && phanDenV, 'hai vị trí tai nạn phải chia cạnh thành ba đoạn liên tiếp');
assert.ok(ganBang(phanTuU.lengthKm + phanGiua.lengthKm + phanDenV.lengthKm, canhChung.lengthKm), 'nhiều điểm trên cùng cạnh vẫn phải bảo toàn tổng chiều dài');
assert.ok(ganBang(phanTuU.timeMin + phanGiua.timeMin + phanDenV.timeMin, canhChung.timeMin), 'nhiều điểm trên cùng cạnh vẫn phải bảo toàn tổng thời gian');

// Số trạm thực tế phải đúng với K người dùng yêu cầu.
const mismatch = taoTrangThaiLienThong(6);
await mismatch.tuDongBoTriTram(2, 1);
await assert.rejects(
  () => mismatch.taoTaiNanNgauNhien(1, 1, 3),
  /Cần đặt đúng 3 trạm/,
  'phải từ chối nếu số trạm thực tế không bằng K đã yêu cầu'
);

// Bốn cạnh chỉ đủ bốn vị trí tai nạn ngẫu nhiên khác nhau.
const bonTuyenDuong = taoTrangThaiLienThong(4);
await bonTuyenDuong.tuDongBoTriTram(3, 2);
await assert.rejects(
  () => bonTuyenDuong.taoTaiNanNgauNhien(5, 5, 3),
  /Chỉ còn 4 đoạn đường/,
  'phải từ chối số vị trí tai nạn vượt số đoạn đường có thể tiếp cận'
);

await assert.rejects(
  () => mismatch.taoTaiNanNgauNhien(2, 1, 2),
  /Tổng số người bị nạn phải từ 2 đến 2/,
  'tổng nạn nhân không được ít hơn số điểm tai nạn'
);

// Manual node/road incidents must share the same live-fleet patient limit.
const gioiHanThuCong = taoTrangThaiLienThong(6);
await gioiHanThuCong.tuDongBoTriTram(1, 2);
const dinhRongThuCong = gioiHanThuCong.doThi.danhSachDinh().find((dinh) => !gioiHanThuCong.laTram(dinh.id));
const cappedNodeIncident = gioiHanThuCong.datTaiNan(dinhRongThuCong.id, 5, false);
assert.equal(cappedNodeIncident.tongSoBenhNhan, 2, 'manual node incident must be giaTriDaGioiHan to the 2 available vehicles');
assert.equal(gioiHanThuCong.demBenhNhanDangHoatDong(), 2);
const gioiHanCanhThuCong = gioiHanThuCong.doThi.danhSachCanh()[0];
const gioiHanDiemThuCong = diemTaiTiLeDuongGhep([gioiHanThuCong.doThi.dinh(gioiHanCanhThuCong.u), gioiHanThuCong.doThi.dinh(gioiHanCanhThuCong.v)], 0.5);
assert.throws(
  () => gioiHanThuCong.themTaiNanTrenCanh(gioiHanCanhThuCong.id, gioiHanDiemThuCong, 1, false),
  /2 xe cứu thương hiện có/,
  'manual roadside incidents must not exceed the total fleet size'
);
assert.equal(gioiHanThuCong.demBenhNhanDangHoatDong(), 2);

// Do not allow removing a vehicle if that would leave fewer vehicles than active patients.
const kiemTraDoiXe = taoTrangThaiLienThong(6);
await kiemTraDoiXe.tuDongBoTriTram(2, 2);
const cacDinhCanBaoVe = kiemTraDoiXe.doThi.danhSachDinh().filter((dinh) => !kiemTraDoiXe.laTram(dinh.id));
kiemTraDoiXe.datTaiNan(cacDinhCanBaoVe[0].id, 4, false);
const tramBiXoa = kiemTraDoiXe.batTatTram(kiemTraDoiXe.danhSachTram[0].maDinh);
assert.equal(tramBiXoa.blocked, true, 'station removal must be blocked if the fleet would be smaller than the patient batch');
assert.equal(kiemTraDoiXe.layGioiHanBenhNhan(), 4);

const unresolved = taoTrangThaiLienThong(6);
await unresolved.tuDongBoTriTram(2, 1);
const dinhTaiNanDauTien = unresolved.doThi.danhSachDinh().find((dinh) => !unresolved.laTram(dinh.id));
unresolved.datTaiNan(dinhTaiNanDauTien.id, 1, false);
await assert.rejects(
  () => unresolved.taoTaiNanNgauNhien(1, 1, 2),
  /Vẫn còn tai nạn cũ chưa được giải quyết/,
  'không được âm thầm xóa tai nạn đang chờ cứu'
);

console.log('RANDOM ACCIDENT TESTS: PASS');
console.log(`Generated ${scenario.soTaiNan} road incidents / ${scenario.tongSoBenhNhan} victims; dispatched ${dispatch.soXeDaDieuPhoi} vehicles.`);

// Smoke test với sơ đồ HCMUE giản lược theo bố cục đường thực tế.
const fs = await import('node:fs');
const duongDanMau = new URL('../web/data/hcmue_schematic_connected_network.json', import.meta.url);
const duLieuMau = JSON.parse(fs.readFileSync(duongDanMau, 'utf8'));
const hcmue = new TrangThaiUngDung();
hcmue.napKichBanMangDuong(duLieuMau);
assert.equal(hcmue.doThiChiDoc, true, 'Sơ đồ HCMUE vẫn ở chế độ chỉ đọc; không mở công cụ sửa đỉnh/cạnh');
const boTriTramHCMUE = await hcmue.tuDongBoTriTram(2, 2);

// Chia một tuyến polyline tại điểm giữa đường phải bảo toàn tổng chiều dài và thời gian.
const splitSourceEdge = hcmue.doThi.danhSachCanh().find((canh) => canh.geometry?.length > 2);
assert.ok(splitSourceEdge, 'HCMUE phải có cạnh polyline được giản lược');
const splitGraph = new DoThiPhang();
splitGraph.khoiPhucDuLieu(hcmue.doThi.dongGoiDuLieu());
const splitResult = splitGraph.tachCanhTheoTiLe(splitSourceEdge.id, 0.43, 'TEST-ACC');
const splitLeft = splitGraph.canh(splitResult.maCanhBenTrai);
const splitRight = splitGraph.canh(splitResult.maCanhBenPhai);
assert.ok(ganBang(splitLeft.lengthKm + splitRight.lengthKm, splitSourceEdge.lengthKm), 'tổng chiều dài sau tách phải bằng cạnh gốc');
assert.ok(ganBang(splitLeft.timeMin + splitRight.timeMin, splitSourceEdge.timeMin), 'tổng thời gian sau tách phải bằng cạnh gốc');
assert.equal(Object.hasOwn(splitLeft, 'routeSegments'), false, 'cạnh sau tách chỉ dùng geometry riêng, không cần routeSegments');
assert.equal(Object.hasOwn(splitRight, 'routeSegments'), false, 'cạnh sau tách chỉ dùng geometry riêng, không cần routeSegments');
assert.ok(splitLeft.geometry.length >= 2 && splitRight.geometry.length >= 2, 'hai cạnh sau tách đều có polyline');
assert.ok(Math.hypot(splitLeft.geometry.at(-1).x - splitRight.geometry[0].x, splitLeft.geometry.at(-1).y - splitRight.geometry[0].y) < 1e-6, 'hai phần hình học phải gặp nhau đúng tại điểm tai nạn');

const soDinhHCMUEBanDau = hcmue.doThi.cacDinh.size;
const soCanhHCMUEBanDau = hcmue.doThi.cacCanh.size;
assert.equal(hcmue.doThi.cacDinh.size, 26);
assert.equal(hcmue.doThi.cacCanh.size, 31);
assert.equal(hcmue.layGioiHanBenhNhan(), 4);
// Every undirected road must be traversable in both directions.
for (const canh of hcmue.doThi.danhSachCanh()) {
  const forward = await timDuongDiNganNhat(hcmue.doThi, canh.u, canh.v);
  const backward = await timDuongDiNganNhat(hcmue.doThi, canh.v, canh.u);
  assert.ok(forward.reachable && backward.reachable, `road ${canh.id} must be two-way`);
}
const kichBanHCMUE = await hcmue.taoTaiNanNgauNhien(3, 4, 2);
const doThiDieuPhoiHcmue = hcmue.layDoThiDieuPhoi();
assert.equal(hcmue.doThi.cacDinh.size, 26);
assert.equal(hcmue.doThi.cacCanh.size, 31);
assert.equal(kichBanHCMUE.soTaiNan, 3);
assert.equal(kichBanHCMUE.tongSoBenhNhan, 4);
assert.ok(kichBanHCMUE.incidents.every((taiNan) => Number.isFinite(taiNan.position.x) && Number.isFinite(taiNan.position.y)));
assert.equal(doThiDieuPhoiHcmue.cacDinh.size, soDinhHCMUEBanDau + 3);
assert.equal(doThiDieuPhoiHcmue.cacCanh.size, soCanhHCMUEBanDau + 3);
assert.ok(hcmue.danhSachTaiNan.every((taiNan) => doThiDieuPhoiHcmue.coDinh(taiNan.maDinhLoTrinh)));
assert.equal(hcmue.doThi.cacDinh.size, soDinhHCMUEBanDau, 'đồ thị HCMUE không bị thay đổi khi thêm đỉnh tai nạn tạm');
assert.equal(hcmue.doThi.cacCanh.size, soCanhHCMUEBanDau, 'đồ thị HCMUE không bị chia cạnh gốc khi thêm tai nạn');
assert.equal(hcmue.doThiChiDoc, true, 'sinh tai nạn không được mở khóa chỉnh sửa đồ thị HCMUE');
const dieuPhoiHCMUE = await hcmue.batDauMoPhongDieuPhoi();
assert.ok(dieuPhoiHCMUE.soXeDaDieuPhoi > 0);
assert.equal(dieuPhoiHCMUE.shortage, false, '4 xe phải đủ phục vụ tối đa 4 bệnh nhân trong một lượt');
assert.equal(dieuPhoiHCMUE.soBenhNhanDangCho, 0, 'không còn bệnh nhân chờ lượt điều phối tiếp theo');
assert.equal(dieuPhoiHCMUE.soXeDaDieuPhoi, 4, 'mỗi bệnh nhân phải có một xe được phân công');
assert.equal(hcmue.doiXe.filter((xe) => xe.giaiDoan === 'dangDenHienTruong').length, dieuPhoiHCMUE.soXeDaDieuPhoi);
console.log(`HCMUE connected network PASS: ${hcmue.doThi.cacDinh.size} nodes, ${hcmue.doThi.cacCanh.size} roads, ${boTriTramHCMUE.k} stations, ${kichBanHCMUE.soTaiNan} roadside incidents, ${dieuPhoiHCMUE.soXeDaDieuPhoi} vehicles dispatched, no waiting patients.`);
