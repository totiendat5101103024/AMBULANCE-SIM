// test_demo_accident_lock.mjs — Demo RUNNING phải khóa mọi đường thêm/đổi danh sách tai nạn.
// Chạy: node tests/test_demo_accident_lock.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { TrangThaiUngDung, THONG_BAO_KHOA_CHINH_SUA_TAI_NAN } from '../web/js/state.js';
import { khoiTaoLoiCuuThuong } from '../web/js/adapters/ambulance_wasm.js';
import { diemTaiTiLeDuongGhep } from '../web/js/core/geometry.js';
import { capNhatKhungMoPhongMotLuot } from '../web/js/core/dispatch.js';

await khoiTaoLoiCuuThuong();

const LOCK_RE = /Không thể thêm tai nạn khi Demo đang chạy/;
const read = (duongDi) => readFileSync(new URL(duongDi, import.meta.url), 'utf8');

assert.equal(
  THONG_BAO_KHOA_CHINH_SUA_TAI_NAN,
  'Không thể thêm tai nạn khi Demo đang chạy. Vui lòng kết thúc hoặc Reset Demo để thiết lập lại danh sách tai nạn.',
  'thông điệp khóa phải thống nhất giữa data layer và UI'
);

function taoTrangThai(nodeCount = 6) {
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

async function taoTrangThaiDaChuanBi(nodeCount = 6) {
  const trangThai = taoTrangThai(nodeCount);
  await trangThai.tuDongBoTriTram(2, 2);
  const danhSachDinhTrong = trangThai.doThi.danhSachDinh().filter((dinh) => !trangThai.laTram(dinh.id));
  assert.ok(danhSachDinhTrong.length >= 2, 'cần ít nhất 2 đỉnh không phải trạm để kiểm thử');
  return { trangThai, danhSachDinhTrong };
}

const chupTrangThaiTaiNan = (trangThai) => JSON.stringify(
  trangThai.danhSachTaiNan.map((a) => [
    a.id,
    a.loaiViTri,
    a.tongSoBenhNhan,
    a.soBenhNhanDaCuu,
    a.soBenhNhanDaPhanCong,
    a.trangThai,
  ])
);

// ---------------------------------------------------------------------------
// T01 / T02 — trước khi Start Demo vẫn được thêm và xóa tai nạn.
// ---------------------------------------------------------------------------
{
  const { trangThai, danhSachDinhTrong } = await taoTrangThaiDaChuanBi();
  const taiNan = trangThai.datTaiNan(danhSachDinhTrong[0].id, 2, false);
  assert.equal(taiNan?.tongSoBenhNhan, 2, 'T01: thêm tai nạn trước khi Start phải thành công');
  assert.equal(trangThai.danhSachTaiNan.length, 1);
  assert.equal(trangThai.xoaTaiNan(taiNan.id, false), true, 'T02: xóa tai nạn trước khi Start phải thành công');
  assert.equal(trangThai.danhSachTaiNan.length, 0);
}

// ---------------------------------------------------------------------------
// T03 — Random accidents chạy bình thường; sau khi RUNNING thì random bị từ chối.
// ---------------------------------------------------------------------------
{
  const { trangThai } = await taoTrangThaiDaChuanBi();
  const scenario = await trangThai.taoTaiNanNgauNhien(2, 3, 2);
  assert.equal(scenario.soTaiNan, 2, 'T03: random phải tạo đúng 2 hiện trường');
  assert.equal(scenario.tongSoBenhNhan, 3);
  const dispatch = await trangThai.batDauMoPhongDieuPhoi();
  assert.ok(dispatch.soXeDaDieuPhoi > 0, 'T03: random accidents phải xuất kích được');
  assert.equal(trangThai.moPhong.dangChay, true, 'Demo phải chuyển sang RUNNING');
  await assert.rejects(() => trangThai.taoTaiNanNgauNhien(1, 1, 2), LOCK_RE, 'T03/T07: random khi RUNNING phải bị từ chối');
  trangThai.datLaiMoPhong(false);
  assert.equal(trangThai.moPhong.dangChay, false);
}

// ---------------------------------------------------------------------------
// T04–T10 — tai nạn chỉ định, khóa khi RUNNING, Reset và chạy lại.
// ---------------------------------------------------------------------------
{
  const { trangThai, danhSachDinhTrong } = await taoTrangThaiDaChuanBi();
  const canh = trangThai.doThi.danhSachCanh()[0];
  const from = trangThai.doThi.dinh(canh.u);
  const to = trangThai.doThi.dinh(canh.v);
  const diemTrenCanh = diemTaiTiLeDuongGhep([from, to], 0.5);

  const canhTaiNan = trangThai.themTaiNanTrenCanh(canh.id, diemTrenCanh, 1, false);
  const nodeIncident = trangThai.datTaiNan(danhSachDinhTrong[0].id, 2, false);
  assert.ok(canhTaiNan && nodeIncident, 'T04: phải tạo được cả tai nạn trên cạnh và tại đỉnh');

  const dispatch1 = await trangThai.batDauMoPhongDieuPhoi();
  assert.ok(dispatch1.soXeDaDieuPhoi > 0, 'T04: tai nạn chỉ định phải xuất kích được');
  assert.equal(trangThai.moPhong.dangChay, true);
  const trangThaiTruoc = chupTrangThaiTaiNan(trangThai);

  // T05 + T07: gọi thẳng hàm thêm tai nạn tại đỉnh.
  assert.throws(
    () => trangThai.datTaiNan(danhSachDinhTrong[1].id, 1, false),
    LOCK_RE,
    'T05/T07: setAccident khi RUNNING phải bị từ chối'
  );

  // T06 + T07: mô phỏng click bản đồ lên thân đường -> addAccidentOnEdge.
  assert.throws(
    () => trangThai.themTaiNanTrenCanh(canh.id, diemTaiTiLeDuongGhep([from, to], 0.7), 1, false),
    LOCK_RE,
    'T06/T07: addAccidentOnEdge khi RUNNING phải bị từ chối'
  );

  // Các đường chỉnh/xóa danh sách khác cũng phải bị chặn.
  assert.equal(trangThai.datTongBenhNhanTaiNanTrenCanh(canhTaiNan.id, 5, false), null, 'T07: setEdgeAccidentTotal phải bị chặn');
  assert.equal(trangThai.xoaTaiNan(canhTaiNan.id, false), false, 'T07: removeAccident phải bị chặn');
  assert.equal(trangThai.xoaTatCaTaiNan(), false, 'T07: clearAllAccidents phải bị chặn');
  assert.equal(trangThai.hoanTac(), false, 'T07: Undo không được đổi danh sách tai nạn khi RUNNING');
  const kichThuocDoThiTruoc = `${trangThai.doThi.cacDinh.size}|${trangThai.doThi.cacCanh.size}`;
  trangThai.xoaDinhTheoMa(danhSachDinhTrong[1].id, false);
  trangThai.xoaCacDinhDangChon();
  trangThai.xoaCanhTheoMa(canh.id);
  assert.equal(
    `${trangThai.doThi.cacDinh.size}|${trangThai.doThi.cacCanh.size}`,
    kichThuocDoThiTruoc,
    'T07: xóa đỉnh/cạnh không được làm thay đổi gián tiếp danh sách tai nạn khi RUNNING'
  );

  // T12 (dự án không có Stop riêng): tạm dừng vẫn thuộc phiên RUNNING nên vẫn khóa.
  trangThai.moPhong.tamDung = true;
  assert.throws(() => trangThai.datTaiNan(danhSachDinhTrong[1].id, 1, false), LOCK_RE, 'T12: Pause vẫn phải khóa thêm tai nạn');
  trangThai.moPhong.tamDung = false;

  assert.equal(chupTrangThaiTaiNan(trangThai), trangThaiTruoc, 'T08: danh sách tai nạn phải giữ nguyên trong lúc RUNNING');

  // T09: Reset mở khóa thiết lập tai nạn.
  trangThai.datLaiMoPhong(false);
  assert.equal(trangThai.moPhong.dangChay, false);
  assert.equal(trangThai.dangKhoaChinhSuaTaiNan(), false, 'T09: Reset phải mở khóa thiết lập tai nạn');
  const sauDatLai = trangThai.datTaiNan(danhSachDinhTrong[1].id, 1, false);
  assert.ok(sauDatLai, 'T09: phải thêm được tai nạn sau Reset');

  // T10: chạy Demo lần thứ hai với dữ liệu mới.
  const dispatch2 = await trangThai.batDauMoPhongDieuPhoi();
  assert.ok(dispatch2.soXeDaDieuPhoi > 0, 'T10: Demo lần hai phải chạy bình thường');
  assert.equal(trangThai.moPhong.dangChay, true);
  trangThai.datLaiMoPhong(false);
}

// ---------------------------------------------------------------------------
// T11 — Demo hoàn thành tự nhiên cũng phải mở khóa thiết lập tai nạn.
// ---------------------------------------------------------------------------
{
  const { trangThai, danhSachDinhTrong } = await taoTrangThaiDaChuanBi();
  trangThai.datTaiNan(danhSachDinhTrong[0].id, 1, false);
  const dispatch = await trangThai.batDauMoPhongDieuPhoi();
  assert.ok(dispatch.soXeDaDieuPhoi > 0);

  for (let i = 0; i < 2000 && !trangThai.moPhong.hoanTat; i += 1) {
    capNhatKhungMoPhongMotLuot(0.5, trangThai);
  }
  assert.equal(trangThai.moPhong.hoanTat, true, 'T11: Demo phải hoàn thành tự nhiên');
  assert.equal(trangThai.moPhong.dangChay, false);
  assert.equal(trangThai.dangKhoaChinhSuaTaiNan(), false, 'T11: COMPLETED phải mở khóa thiết lập tai nạn');
  assert.ok(trangThai.doiXe.every((v) => v.giaiDoan === 'sanSang'), 'T11: tất cả xe phải trở về trạng thái sẵn sàng tại bệnh viện gốc');
  assert.ok(trangThai.doiXe.every((v) => v.maTramHienTai === v.maTramGoc), 'T11: mỗi xe phải về đúng trạm xuất phát của nó');
  assert.equal(trangThai.doThiDangKhoa(), false, 'T11: đồ thị được mở khóa khi toàn bộ xe đã về trạm');

  const taiNanDinhMoi = trangThai.datTaiNan(danhSachDinhTrong[1].id, 1, false);
  assert.equal(taiNanDinhMoi?.trangThai, 'dangHoatDong', 'T11: phải thêm được tai nạn tại đỉnh sau khi hoàn tất');

  const canh = trangThai.doThi.danhSachCanh()[0];
  const from = trangThai.doThi.dinh(canh.u);
  const to = trangThai.doThi.dinh(canh.v);
  const canhTaiNan = trangThai.themTaiNanTrenCanh(canh.id, diemTaiTiLeDuongGhep([from, to], 0.45), 1, false);
  assert.ok(canhTaiNan, 'T11: phải thêm được tai nạn trên cạnh sau khi hoàn tất');
  trangThai.datLaiMoPhong(false);
}

// ---------------------------------------------------------------------------
// UI wiring: canvas, toolbar và panel đều phải tham chiếu cùng nguồn khóa.
// ---------------------------------------------------------------------------
const mainSource = read('../web/js/main.js');
const nguonThanhCongCu = read('../web/js/ui/toolbar.js');
const panelsSource = read('../web/js/ui/panels.js');
const nguonTrangThai = read('../web/js/state.js');

assert.match(mainSource, /if \(st\.dangKhoaChinhSuaTaiNan\(\)\)/, 'T06: canvas phải chặn click đặt tai nạn khi RUNNING');
assert.match(nguonThanhCongCu, /const moPhongBiKhoa = laTaiNan \? taiNanBiKhoa : locked;/, 'toolbar phải khóa nút Tai nạn khi RUNNING');
assert.match(nguonThanhCongCu, /btnInspVicPlus/, 'toolbar phải có khóa stepper nạn nhân');
assert.match(panelsSource, /const taiNanBiKhoa = this\.trangThai\.dangKhoaChinhSuaTaiNan\(\);/, 'panel phải khóa danh sách tai nạn khi RUNNING');
assert.match(panelsSource, /'inputRandomAccidentCount', 'inputRandomVictims', 'btnClearAllAccidents'/, 'panel phải khóa các điều khiển thiết lập/xóa tai nạn');
assert.match(nguonTrangThai, /dangKhoaChinhSuaTaiNan\(\) \{\s*return this\.moPhong\.dangChay;\s*\}/, 'nguồn khóa phải là trạng thái RUNNING hiện có');

console.log('DEMO ACCIDENT LOCK TESTS: PASS');
console.log('T01–T12: thêm/xóa trước Start, Random, chỉ định, RUNNING khóa, Reset và COMPLETED mở khóa.');
