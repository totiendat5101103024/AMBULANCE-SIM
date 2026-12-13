// test_randomize_accidents_race.mjs — Tái hiện race condition trong randomizeAccidents().
// Chạy: node tests/test_randomize_accidents_race.mjs
//
// Kịch bản: randomizeAccidents() đang chờ refreshReachability() thì Demo chuyển
// sang RUNNING. Hàm phải từ chối, không được reset sim, không được đổi fleet và
// không được xóa/thay danh sách tai nạn.
import assert from 'node:assert/strict';
import { TrangThaiUngDung, THONG_BAO_KHOA_CHINH_SUA_TAI_NAN } from '../web/js/state.js';
import { khoiTaoLoiCuuThuong } from '../web/js/adapters/ambulance_wasm.js';
import { TRANG_THAI_TAI_NAN, dongBoThongSoTaiNan } from '../web/js/core/dispatch.js';

await khoiTaoLoiCuuThuong();

const LOCK_RE = /Không thể thêm tai nạn khi Demo đang chạy/;
const SUPERSEDED_RE = /bị thay thế/;

function taoTacVuTriHoan() {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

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
  const dinhTrong = trangThai.doThi.danhSachDinh().find((dinh) => !trangThai.laTram(dinh.id));
  assert.ok(dinhTrong, 'cần một đỉnh không phải trạm để kiểm thử');
  return { trangThai, dinhTrong };
}

const chupTrangThaiTaiNan = (trangThai) => JSON.stringify(
  trangThai.danhSachTaiNan.map((a) => [a.id, a.tongSoBenhNhan, a.soBenhNhanDaCuu, a.soBenhNhanDaPhanCong, a.trangThai])
);
const chupTrangThaiDoiXe = (trangThai) => JSON.stringify(
  trangThai.doiXe.map((v) => [v.id, v.giaiDoan, v.thoiGianDaDiPhut, v.nhiemVuHoanTat])
);
const chupTrangThaiMoPhong = (trangThai) => JSON.stringify({
  dangChay: trangThai.moPhong.dangChay,
  tamDung: trangThai.moPhong.tamDung,
  hoanTat: trangThai.moPhong.hoanTat,
  timeMin: trangThai.moPhong.timeMin,
  tongSoBenhNhanDaCuu: trangThai.moPhong.tongSoBenhNhanDaCuu,
});
// Trạng thái "đang chờ" kiểm tra bằng một microtask: nếu Promise đã settle
// thì randomizeAccidents() đã chạy tiếp trước khi ta giải phóng cổng.
async function kiemTraVanDangCho(promise, thongBao) {
  let settled = false;
  promise.then(() => { settled = true; }, () => { settled = true; });
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(settled, false, thongBao);
}

// ---------------------------------------------------------------------------
// Race 1 (bắt buộc): Demo chuyển RUNNING trong lúc refreshReachability() chờ.
// ---------------------------------------------------------------------------
{
  const { trangThai, dinhTrong } = await taoTrangThaiDaChuanBi();

  // Một tai nạn đã RESOLVED để phát hiện việc danh sách bị xóa/ghi đè.
  const resolved = trangThai.datTaiNan(dinhTrong.id, 1, false);
  resolved.soBenhNhanDaCuu = 1;
  resolved.soBenhNhanDaPhanCong = 0;
  dongBoThongSoTaiNan(resolved);
  assert.equal(resolved.trangThai, TRANG_THAI_TAI_NAN.DA_GIAI_QUYET, 'chuẩn bị: tai nạn phải ở trạng thái RESOLVED');

  // Tính reachable thật trước, sau đó thay bằng Promise trì hoãn.
  const reachable = await trangThai.capNhatKhaNangKetNoi();
  assert.ok(reachable.size > 0, 'chuẩn bị: phải có đỉnh tiếp cận được');
  const gate = taoTacVuTriHoan();
  trangThai.capNhatKhaNangKetNoi = () => gate.promise;

  const pending = trangThai.taoTaiNanNgauNhien(1, 1, 2);
  await kiemTraVanDangCho(
    pending,
    'randomizeAccidents() phải còn đang chờ refreshReachability() trước khi giải phóng Promise'
  );

  // Trong lúc chờ: phiên Demo chuyển sang RUNNING với xe đang di chuyển.
  const xe = trangThai.doiXe[0];
  trangThai.moPhong.dangChay = true;
  trangThai.moPhong.tamDung = false;
  trangThai.moPhong.hoanTat = false;
  trangThai.moPhong.timeMin = 1.25;
  trangThai.moPhong.tongSoBenhNhanDaCuu = 2;
  xe.giaiDoan = 'dangDenHienTruong';
  xe.thoiGianDaDiPhut = 0.5;
  xe.nhiemVuHoanTat = false;

  const danhSachTaiNanTruoc = chupTrangThaiTaiNan(trangThai);
  const doiXeTruoc = chupTrangThaiDoiXe(trangThai);
  const moPhongTruoc = chupTrangThaiMoPhong(trangThai);
  const maTaiNanTiepTheoTruoc = trangThai.maTaiNanTiepTheo;
  const dangHoatDongTruoc = trangThai.demBenhNhanDangHoatDong();

  gate.resolve(reachable);

  await assert.rejects(
    pending,
    (loi) => {
      assert.equal(loi.message, THONG_BAO_KHOA_CHINH_SUA_TAI_NAN, 'Random phải báo đúng THONG_BAO_KHOA_CHINH_SUA_TAI_NAN');
      return LOCK_RE.test(loi.message);
    },
    'Random phải bị từ chối khi Demo chuyển RUNNING trong lúc await'
  );

  assert.equal(trangThai.moPhong.dangChay, true, 'sim.running phải giữ nguyên true');
  assert.equal(chupTrangThaiMoPhong(trangThai), moPhongTruoc, 'toàn bộ trạng thái mô phỏng phải giữ nguyên');
  assert.equal(trangThai.moPhong.tamDung, false, 'sim.paused không được bị reset');
  assert.equal(trangThai.moPhong.hoanTat, false, 'sim.completed không được bị reset');
  assert.equal(trangThai.moPhong.timeMin, 1.25, 'sim.timeMin của phiên đang chạy không được bị reset');
  assert.equal(trangThai.moPhong.tongSoBenhNhanDaCuu, 2, 'sim.totalRescued của phiên đang chạy không được bị reset');
  assert.equal(trangThai.doiXe[0], xe, 'fleet không được bị rebuild/reset');
  assert.equal(xe.giaiDoan, 'dangDenHienTruong', 'xe phải giữ nguyên trạng thái EN_ROUTE');
  assert.equal(chupTrangThaiDoiXe(trangThai), doiXeTruoc, 'toàn bộ fleet phải giữ nguyên');
  assert.equal(chupTrangThaiTaiNan(trangThai), danhSachTaiNanTruoc, 'danh sách tai nạn phải giữ nguyên');
  assert.equal(trangThai.danhSachTaiNan.length, 1);
  assert.equal(trangThai.danhSachTaiNan[0].trangThai, TRANG_THAI_TAI_NAN.DA_GIAI_QUYET);
  assert.equal(trangThai.danhSachTaiNan.some((a) => a.nguon === 'random' || a.kichBanNgauNhien), false,
    'không được ghi dữ liệu Random mới vào phiên Demo đang chạy');
  assert.equal(trangThai.maTaiNanTiepTheo, maTaiNanTiepTheoTruoc,
    'không được cấp id cho dữ liệu Random mới');
  assert.equal(trangThai.demBenhNhanDangHoatDong(), dangHoatDongTruoc,
    'tổng số nạn nhân của phiên Demo không được thay đổi');
}

// ---------------------------------------------------------------------------
// Race 2: hai lần Random chồng nhau — chỉ thao tác mới nhất được commit.
// ---------------------------------------------------------------------------
{
  const { trangThai } = await taoTrangThaiDaChuanBi();
  const reachable = await trangThai.capNhatKhaNangKetNoi();

  const gates = [taoTacVuTriHoan(), taoTacVuTriHoan()];
  let chiSoLanGoi = 0;
  trangThai.capNhatKhaNangKetNoi = () => gates[chiSoLanGoi++].promise;

  const first = trangThai.taoTaiNanNgauNhien(1, 1, 2);
  const second = trangThai.taoTaiNanNgauNhien(1, 1, 2);
  assert.equal(chiSoLanGoi, 2, 'chuẩn bị: cả hai lần gọi phải đang chờ refreshReachability');
  await kiemTraVanDangCho(first, 'lần gọi cũ phải còn đang chờ');
  await kiemTraVanDangCho(second, 'lần gọi mới phải còn đang chờ');

  const moPhongTruoc = chupTrangThaiMoPhong(trangThai);
  const maTaiNanTiepTheoTruoc = trangThai.maTaiNanTiepTheo;

  // Lần gọi cũ hoàn tất trước nhưng đã bị lần mới hơn thay thế.
  gates[0].resolve(reachable);
  await assert.rejects(first, SUPERSEDED_RE, 'lần gọi cũ phải bị hủy khi có lần gọi mới hơn');
  assert.equal(trangThai.danhSachTaiNan.length, 0, 'lần gọi cũ không được commit danh sách tai nạn');
  assert.equal(trangThai.maTaiNanTiepTheo, maTaiNanTiepTheoTruoc,
    'lần gọi cũ không được cấp id cho dữ liệu Random');
  assert.equal(trangThai.danhSachTaiNan.some((a) => a.nguon === 'random' || a.kichBanNgauNhien), false,
    'lần gọi cũ không được ghi dữ liệu Random');
  assert.equal(chupTrangThaiMoPhong(trangThai), moPhongTruoc, 'lần gọi cũ không được reset trạng thái mô phỏng');
  await kiemTraVanDangCho(second, 'lần gọi mới vẫn phải chờ cổng của nó');

  gates[1].resolve(reachable);
  const ketQuaThuHai = await second;
  assert.equal(trangThai.danhSachTaiNan.length, 1, 'lần gọi mới nhất phải commit đúng 1 hiện trường');
  assert.deepEqual(
    trangThai.danhSachTaiNan.map((a) => a.id),
    ketQuaThuHai.incidents.map((i) => i.id),
    'danh sách cuối cùng phải thuộc lần gọi mới nhất'
  );
}

console.log('RANDOMIZE ACCIDENTS RACE TESTS: PASS');
console.log('Demo chuyển RUNNING trong lúc await bị từ chối; hai lần Random chồng nhau chỉ commit lần mới nhất.');
