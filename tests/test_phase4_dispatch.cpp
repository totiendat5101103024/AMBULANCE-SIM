// Test Gate 4: Greedy Dispatch một lượt (single-shot).
// Bản rút gọn chỉ còn phanBoThamLam + cập nhật số xe được phân công.
#include <string>
#include <vector>

#include "ambulance/dispatch.hpp"
#include "graph_test_helpers.hpp"
#include "test_framework.hpp"

using namespace std;


TEST_CASE(greedy_single_shot_assigns_nearest_pairs_within_fleet_limit) {
    DoThi doThi;
    const int tramThuNhat = taoDinhKiemThu(doThi, 0.0, 0.0);
    const int tramThuHai = taoDinhKiemThu(doThi, 240.0, 0.0);
    const int maDinhTaiNan = taoDinhKiemThu(doThi, 60.0, 0.0);

    taoCanhKiemThu(doThi, tramThuNhat, maDinhTaiNan, LoaiDuong::DuongChinh, 1.0);
    taoCanhKiemThu(doThi, tramThuHai, maDinhTaiNan, LoaiDuong::DuongChinh, 3.0);

    quanLyTram danhSachTram;
    taoTramKiemThu(danhSachTram, doThi, tramThuNhat, 2);
    taoTramKiemThu(danhSachTram, doThi, tramThuHai, 2);

    vector<TaiNan> danhSachKetQuaTaiNan{TaiNan(maDinhTaiNan, 4)};
    KeHoachDieuPhoi keHoach;
    const bool planned = keHoachDieuPhoi(doThi, danhSachTram, danhSachKetQuaTaiNan, keHoach);

    CHECK(planned);
    CHECK(keHoach.tongSoXeDuocDieuPhoi == 4);
    CHECK(!keHoach.thieuXe);
    CHECK(keHoach.danhSachKetQuaTaiNan.size() == 1);
    CHECK(keHoach.danhSachKetQuaTaiNan[0].soBenhNhanDuocPhanCong == 4);
    CHECK(keHoach.danhSachKetQuaTaiNan[0].soBenhNhanChuaPhucVu == 0);

    // Greedy toàn cục: cặp gần nhất được lấp đầy trước.
    CHECK(keHoach.danhSachLoTrinh.size() == 4);
    CHECK(keHoach.danhSachLoTrinh[0].maDinhTram == tramThuNhat);
    CHECK_NEAR(keHoach.danhSachLoTrinh[0].duongDi.thoiGianPhut, 1.2, 1e-9);
    CHECK(!keHoach.danhSachLoTrinh[0].maXe.empty());

    // Trạm/accident không bị mutate bởi keHoachDieuPhoi.
    CHECK(danhSachTram.tongXeSanSang() == 4);
    CHECK(danhSachKetQuaTaiNan[0].soBenhNhanDaPhanCong == 0);
}

TEST_CASE(commit_dispatch_updates_fleet_and_repeat_returns_false) {
    DoThi doThi;
    const int maDinhTram = taoDinhKiemThu(doThi, 0.0, 0.0);
    const int maDinhTaiNan = taoDinhKiemThu(doThi, 60.0, 0.0);
    taoCanhKiemThu(doThi, maDinhTram, maDinhTaiNan, LoaiDuong::DuongChinh, 1.0);

    quanLyTram danhSachTram;
    taoTramKiemThu(danhSachTram, doThi, maDinhTram, 2);
    vector<TaiNan> danhSachKetQuaTaiNan{TaiNan(maDinhTaiNan, 1)};

    KeHoachDieuPhoi keHoach;
    CHECK(dieuPhoi(doThi, danhSachTram, danhSachKetQuaTaiNan, keHoach));
    CHECK(keHoach.tongSoXeDuocDieuPhoi == 1);
    CHECK(danhSachTram.tongXeSanSang() == 1);
    CHECK(danhSachKetQuaTaiNan[0].soBenhNhanDaPhanCong == 1);

    KeHoachDieuPhoi repeated;
    CHECK(!keHoachDieuPhoi(doThi, danhSachTram, danhSachKetQuaTaiNan, repeated));
    CHECK(danhSachTram.tongXeSanSang() == 1);
    CHECK(danhSachKetQuaTaiNan[0].soBenhNhanDaPhanCong == 1);
}


TEST_CASE(new_accident_can_be_planned_after_batch_commit) {
    DoThi doThi;
    const int tramThuNhat = taoDinhKiemThu(doThi, 0.0, 0.0);
    const int maDinhTaiNan = taoDinhKiemThu(doThi, 60.0, 0.0);
    taoCanhKiemThu(doThi, tramThuNhat, maDinhTaiNan, LoaiDuong::DuongChinh, 1.0);

    quanLyTram danhSachTram;
    taoTramKiemThu(danhSachTram, doThi, tramThuNhat, 2);
    vector<TaiNan> danhSachKetQuaTaiNan{TaiNan(maDinhTaiNan, 1)};

    KeHoachDieuPhoi first;
    CHECK(dieuPhoi(doThi, danhSachTram, danhSachKetQuaTaiNan, first));

    const int maDinhTaiNanMoi = taoDinhKiemThu(doThi, 120.0, 0.0);
    taoCanhKiemThu(doThi, maDinhTaiNan, maDinhTaiNanMoi, LoaiDuong::DuongChinh, 1.0);
    danhSachKetQuaTaiNan.push_back(TaiNan(maDinhTaiNanMoi, 1));

    KeHoachDieuPhoi second;
    CHECK(keHoachDieuPhoi(doThi, danhSachTram, danhSachKetQuaTaiNan, second));
    CHECK(second.tongSoXeDuocDieuPhoi == 1);
    CHECK(second.danhSachLoTrinh[0].maDinhTaiNan == maDinhTaiNanMoi);
}

TEST_CASE(validate_accidents_rejects_duplicates_and_bad_patients) {
    DoThi doThi;
    const int a = taoDinhKiemThu(doThi, 0.0, 0.0);
    const int b = taoDinhKiemThu(doThi, 60.0, 0.0);
    taoCanhKiemThu(doThi, a, b, LoaiDuong::DuongChinh, 1.0);
    vector<TaiNan> duplicated{TaiNan(a, 1), TaiNan(a, 2)};
    CHECK(!kiemTraDanhSachTaiNan(doThi, duplicated));

    vector<TaiNan> khongBenhNhan{TaiNan(b, 0)};
    CHECK(!kiemTraDanhSachTaiNan(doThi, khongBenhNhan));

    vector<TaiNan> sauBenhNhan{TaiNan(b, 6)};
    CHECK(kiemTraDanhSachTaiNan(doThi, sauBenhNhan));

    quanLyTram doiXeNho;
    taoTramKiemThu(doiXeNho, doThi, a, 2);
    KeHoachDieuPhoi keHoachQuaLon;
    CHECK(!keHoachDieuPhoi(doThi, doiXeNho, sauBenhNhan, keHoachQuaLon));

    vector<TaiNan> missing{TaiNan(999, 1)};
    CHECK(!kiemTraDanhSachTaiNan(doThi, missing));
}

TEST_CASE(resolved_accident_is_ignored_by_plan) {
    DoThi doThi;
    const int maDinhTram = taoDinhKiemThu(doThi, 0.0, 0.0);
    const int maDinhTaiNan = taoDinhKiemThu(doThi, 60.0, 0.0);
    taoCanhKiemThu(doThi, maDinhTram, maDinhTaiNan, LoaiDuong::DuongChinh, 1.0);

    quanLyTram danhSachTram;
    taoTramKiemThu(danhSachTram, doThi, maDinhTram, 2);

    // soBenhNhanDaCuu == tongSoBenhNhan: không còn nạn nhân chờ.
    vector<TaiNan> danhSachKetQuaTaiNan{TaiNan(maDinhTaiNan, 2, 2, 0)};
    KeHoachDieuPhoi keHoach;
    CHECK(!keHoachDieuPhoi(doThi, danhSachTram, danhSachKetQuaTaiNan, keHoach));
}

TEST_MAIN("Phase 4 - Greedy Single-shot Dispatch")
