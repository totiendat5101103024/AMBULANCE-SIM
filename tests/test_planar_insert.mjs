// Kiểm thử tách giao điểm ở tầng JavaScript vì Web sử dụng planar_insert.js.
// Chạy: node tests/test_planar_insert.mjs
import assert from 'node:assert/strict';
import { DoThiPhang, chenDuongPhang } from '../web/js/core/planar_insert.js';

function taoDoThiCatCheo() {
  const doThi = new DoThiPhang();
  const a = doThi.themDinh(0, 0, 'A');
  const b = doThi.themDinh(100, 100, 'B');
  const c = doThi.themDinh(0, 100, 'C');
  const d = doThi.themDinh(100, 0, 'D');
  doThi.themCanh(c, d, 'main');
  return { doThi, a, b };
}

function kiemTraGiaoCheoX() {
  const { doThi, a, b } = taoDoThiCatCheo();
  const ketQua = chenDuongPhang(doThi, a, b, 'main');

  assert.equal(doThi.cacDinh.size, 5);
  assert.equal(doThi.cacCanh.size, 4);
  assert.equal(ketQua.cacDinhDaTao.length, 1);

  const maGiaoDiem = ketQua.cacDinhDaTao[0];
  const giaoDiem = doThi.dinh(maGiaoDiem);
  assert.equal(giaoDiem.x, 50);
  assert.equal(giaoDiem.y, 50);
  assert.equal(doThi.bacDinh(maGiaoDiem), 4);
}

function kiemTraGiaoChuT() {
  const doThi = new DoThiPhang();
  const a = doThi.themDinh(0, 0, 'A');
  const b = doThi.themDinh(100, 0, 'B');
  const c = doThi.themDinh(50, 50, 'C');
  const t = doThi.themDinh(50, 0, 'T');
  doThi.themCanh(a, b, 'main');

  chenDuongPhang(doThi, c, t, 'main');

  assert.equal(doThi.cacDinh.size, 4);
  assert.equal(doThi.cacCanh.size, 3);
  assert.equal(doThi.bacDinh(t), 3);
  assert.equal(doThi.timCanh(a, t) !== -1, true);
  assert.equal(doThi.timCanh(t, b) !== -1, true);
  assert.equal(doThi.timCanh(c, t) !== -1, true);
}

function kiemTraTuChoiDoanChongLan() {
  const doThi = new DoThiPhang();
  const a = doThi.themDinh(0, 0, 'A');
  const b = doThi.themDinh(100, 0, 'B');
  const c = doThi.themDinh(25, 0, 'C');
  const d = doThi.themDinh(75, 0, 'D');
  doThi.themCanh(a, b, 'main');

  assert.throws(
    () => chenDuongPhang(doThi, c, d, 'main'),
    /chồng lấn thẳng hàng/
  );
  assert.equal(doThi.cacDinh.size, 4);
  assert.equal(doThi.cacCanh.size, 1);
}

kiemTraGiaoCheoX();
kiemTraGiaoChuT();
kiemTraTuChoiDoanChongLan();

console.log('PLANAR INSERT TESTS: PASS (X, T, collinear overlap)');
