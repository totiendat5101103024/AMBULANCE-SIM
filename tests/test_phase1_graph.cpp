// Test Gate 1: cau truc do thi va trong so thoi gian di chuyen.
#include <cmath>
#include <limits>
#include <random>
#include <string>

#include "ambulance/graph.hpp"
#include "graph_test_helpers.hpp"
#include "test_framework.hpp"

using namespace std;


TEST_CASE(auto_label_A_to_Z_then_AA) {
    CHECK(taoNhan(0) == "A");
    CHECK(taoNhan(25) == "Z");
    CHECK(taoNhan(26) == "AA");

    DoThi doThi;
    const int a = taoDinhKiemThu(doThi, 0, 0);
    const int b = taoDinhKiemThu(doThi, 60, 0);
    const int c = taoDinhKiemThu(doThi, 120, 0);
    CHECK(layDinhKiemThu(doThi, a).nhan == "A");
    CHECK(layDinhKiemThu(doThi, b).nhan == "B");
    CHECK(layDinhKiemThu(doThi, c).nhan == "C");

    int last = -1;
    for (int i = 0; i < 6; ++i) {
        last = taoDinhKiemThu(doThi, 180.0 + i * 20.0, 0);
    }
    CHECK(layDinhKiemThu(doThi, last).nhan == "J");
}

TEST_CASE(default_road_speeds_and_scale_match_spec) {
    CHECK_NEAR(SO_PIXEL_MOI_KM, 60.0, 0);
    CHECK_NEAR(tocDoMacDinhKmH(LoaiDuong::CaoToc), 80.0, 0);
    CHECK_NEAR(tocDoMacDinhKmH(LoaiDuong::DuongChinh), 50.0, 0);
    CHECK_NEAR(tocDoMacDinhKmH(LoaiDuong::DuongNoiBo), 30.0, 0);

    LoaiDuong loaiDuong;
    CHECK(docLoaiDuongTuChuoi("highway", loaiDuong) && loaiDuong == LoaiDuong::CaoToc);
    CHECK(docLoaiDuongTuChuoi("main", loaiDuong) && loaiDuong == LoaiDuong::DuongChinh);
    CHECK(docLoaiDuongTuChuoi("local", loaiDuong) && loaiDuong == LoaiDuong::DuongNoiBo);
    CHECK(!docLoaiDuongTuChuoi("residential", loaiDuong));
    CHECK(!docLoaiDuongTuChuoi("arterial", loaiDuong));
    CHECK(!docLoaiDuongTuChuoi("MAIN", loaiDuong));
}

TEST_CASE(add_edge_uses_default_speed_or_keeps_positive_speed) {
    DoThi doThi;
    const int a = taoDinhKiemThu(doThi, 0.0, 0.0);
    const int b = taoDinhKiemThu(doThi, 60.0, 0.0);
    const int c = taoDinhKiemThu(doThi, 120.0, 0.0);

    int maCanhMacDinh = -1;
    int maCanhTuyChinh = -1;
    CHECK(doThi.themCanh(a, b, LoaiDuong::DuongChinh, 1.0, 0.0,
                        maCanhMacDinh));
    CHECK_NEAR(layCanhKiemThu(doThi, maCanhMacDinh).speedKmh, 50.0, 0);
    CHECK_NEAR(layCanhKiemThu(doThi, maCanhMacDinh).thoiGianPhut, 1.2, 1e-12);

    CHECK(doThi.themCanh(b, c, LoaiDuong::DuongChinh, 1.0, 90.0,
                        maCanhTuyChinh));
    CHECK_NEAR(layCanhKiemThu(doThi, maCanhTuyChinh).speedKmh, 90.0, 0);
    CHECK_NEAR(layCanhKiemThu(doThi, maCanhTuyChinh).thoiGianPhut, 2.0 / 3.0, 1e-12);
}

TEST_CASE(add_edge_rejects_non_finite_speed) {
    DoThi doThi;
    const int a = taoDinhKiemThu(doThi, 0.0, 0.0);
    const int b = taoDinhKiemThu(doThi, 60.0, 0.0);
    const double cacTocDoKhongHopLe[] = {
        numeric_limits<double>::quiet_NaN(),
        numeric_limits<double>::infinity(),
        -numeric_limits<double>::infinity()
    };

    for (double tocDoKhongHopLe : cacTocDoKhongHopLe) {
        int maCanh = -1;
        CHECK(!doThi.themCanh(a, b, LoaiDuong::DuongChinh, 1.0, tocDoKhongHopLe,
                             maCanh));
        CHECK(doThi.soLuongCanh() == 0);
    }
}

TEST_CASE(time_formula_three_road_types) {
    DoThi doThi;
    const int a = taoDinhKiemThu(doThi, 0, 0);
    const int b = taoDinhKiemThu(doThi, 60, 0);
    const int c = taoDinhKiemThu(doThi, 120, 0);
    const int d = taoDinhKiemThu(doThi, 180, 0);

    const int e1 = taoCanhKiemThu(doThi, a, b, LoaiDuong::CaoToc);
    const int e2 = taoCanhKiemThu(doThi, b, c, LoaiDuong::DuongChinh);
    const int e3 = taoCanhKiemThu(doThi, c, d, LoaiDuong::DuongNoiBo);

    CHECK_NEAR(layCanhKiemThu(doThi, e1).lengthKm, 1.0, 1e-12);
    CHECK_NEAR(layCanhKiemThu(doThi, e1).thoiGianPhut, 0.75, 1e-12);
    CHECK_NEAR(layCanhKiemThu(doThi, e2).thoiGianPhut, 1.20, 1e-12);
    CHECK_NEAR(layCanhKiemThu(doThi, e3).thoiGianPhut, 2.00, 1e-12);
}

TEST_CASE(invalid_graph_inputs_return_false) {
    DoThi doThi;
    int maDinh = -1;
    int maCanh = -1;

    CHECK(doThi.themDinh(0.0, 0.0, maDinh));
    CHECK(!doThi.themDinh(0.0, 0.0, maDinh));
    CHECK(!doThi.themCanh(maDinh, maDinh, LoaiDuong::DuongChinh, 1.0, 0.0,
                         maCanh));
    CHECK(!doThi.xoaDinh(999));
    CHECK(!doThi.xoaCanh(999));
}

TEST_CASE(move_node_returns_false_and_keeps_old_position_when_invalid) {
    DoThi doThi;
    const int dinhDauTien = taoDinhKiemThu(doThi, 0.0, 0.0);
    const int dinhThuHai = taoDinhKiemThu(doThi, 60.0, 0.0);
    taoCanhKiemThu(doThi, dinhDauTien, dinhThuHai, LoaiDuong::DuongChinh, 1.0);
    const bool moved = doThi.diChuyenDinh(dinhDauTien, 60.0, 0.0, true);

    CHECK(!moved);
    CHECK_NEAR(layDinhKiemThu(doThi, dinhDauTien).x, 0.0, 1e-12);
    CHECK_NEAR(layDinhKiemThu(doThi, dinhDauTien).y, 0.0, 1e-12);
    CHECK(doThi.kiemTraBatBien());
}

TEST_CASE(remove_node_removes_all_incident_edges) {
    DoThi doThi;
    const int center = taoDinhKiemThu(doThi, 0, 0);
    vector<int> cacLa;
    for (int i = 0; i < 5; ++i) {
        cacLa.push_back(taoDinhKiemThu(doThi, 60.0 * (i + 1), 30.0));
    }

    for (int la : cacLa) {
        taoCanhKiemThu(doThi, center, la, LoaiDuong::DuongChinh, 1.0 + la);
    }
    taoCanhKiemThu(doThi, cacLa[0], cacLa[1], LoaiDuong::DuongNoiBo, 2.0);
    xoaDinhKiemThu(doThi, center);

    CHECK(!doThi.coDinh(center));
    CHECK(doThi.soLuongCanh() == 1);
    CHECK(doThi.kiemTraBatBien());
}

TEST_CASE(stress_random_add_remove_keeps_invariants) {
    mt19937 rng(20261130);
    DoThi doThi;
    int soThaoTacThanhCong = 0;

    for (int step = 0; step < 3000; ++step) {
        const int operation = rng() % 10;
        const vector<int> danhSachMaDinh = doThi.danhSachMaDinh();
        const int soLuongDinh = danhSachMaDinh.size();
        bool succeeded = false;

        if ((operation < 4 && doThi.soChiSoDinh() < 40) || soLuongDinh < 2) {
            int maDinhMoi = -1;
            succeeded = doThi.themDinh(rng() % 1000,
                                      rng() % 1000,
                                      maDinhMoi);
        } else if (operation < 8) {
            const int chiSoNguon = rng() % soLuongDinh;
            const int chiSoDich = rng() % soLuongDinh;
            const int dinhDau = danhSachMaDinh[chiSoNguon];
            const int dinhCuoi = danhSachMaDinh[chiSoDich];
            int maCanhMoi = -1;
            const int maLoaiDuong = rng() % 3;
            LoaiDuong loaiDuong = LoaiDuong::DuongNoiBo;
            if (maLoaiDuong == 1) loaiDuong = LoaiDuong::DuongChinh;
            if (maLoaiDuong == 2) loaiDuong = LoaiDuong::CaoToc;
            succeeded = doThi.themCanh(dinhDau, dinhCuoi, loaiDuong,
                                      0.1 + (rng() % 100) / 10.0, 0.0,
                                      maCanhMoi);
        } else if (operation == 8) {
            succeeded = doThi.xoaDinh(danhSachMaDinh[rng() % soLuongDinh]);
        } else {
            const vector<int> layDanhSachMaCanh = doThi.layDanhSachMaCanh();
            const int soLuongCanh = layDanhSachMaCanh.size();
            if (soLuongCanh > 0) {
                const int chiSoCanh = rng() % soLuongCanh;
                succeeded = doThi.xoaCanh(layDanhSachMaCanh[chiSoCanh]);
            }
        }

        if (succeeded) {
            ++soThaoTacThanhCong;
        }

        if (!doThi.kiemTraBatBien()) {
            CHECK(false);
            return;
        }
    }

    CHECK(soThaoTacThanhCong > 1000);
}

TEST_CASE(weight_matrix_is_symmetric_and_uses_infinity_without_edge) {
    DoThi doThi;
    const int a = taoDinhKiemThu(doThi, 0.0, 0.0);
    const int b = taoDinhKiemThu(doThi, 60.0, 0.0);
    const int c = taoDinhKiemThu(doThi, 120.0, 0.0);

    CHECK(doThi.layTrongSo(a, b) == THOI_GIAN_VO_CUNG);
    CHECK(doThi.layTrongSo(b, a) == THOI_GIAN_VO_CUNG);

    int maCanh = -1;
    CHECK(doThi.themCanh(a, b, LoaiDuong::DuongChinh, 1.0, 0.0, maCanh));
    CHECK_NEAR(doThi.layTrongSo(a, b), 1.2, 1e-12);
    CHECK_NEAR(doThi.layTrongSo(b, a), 1.2, 1e-12);
    CHECK(doThi.layTrongSo(a, c) == THOI_GIAN_VO_CUNG);

    CHECK(doThi.xoaCanh(maCanh));
    CHECK(doThi.layTrongSo(a, b) == THOI_GIAN_VO_CUNG);
    CHECK(doThi.layTrongSo(b, a) == THOI_GIAN_VO_CUNG);
    CHECK(doThi.kiemTraBatBien());
}

TEST_CASE(removing_nodes_keeps_old_ids_and_new_ids_do_not_shift) {
    DoThi doThi;
    const int a = taoDinhKiemThu(doThi, 0.0, 0.0);
    const int b = taoDinhKiemThu(doThi, 60.0, 0.0);
    const int c = taoDinhKiemThu(doThi, 120.0, 0.0);

    int maCanh = -1;
    CHECK(doThi.themCanh(a, c, LoaiDuong::DuongChinh, 2.0, 0.0, maCanh));
    CHECK(doThi.xoaDinh(b));

    int d = -1;
    CHECK(doThi.themDinh(180.0, 0.0, d));
    CHECK(d == 3);
    CHECK(doThi.coDinh(a));
    CHECK(!doThi.coDinh(b));
    CHECK(doThi.coDinh(c));
    CHECK(doThi.coDinh(d));
    CHECK(doThi.timCanh(a, c) == maCanh);
    CHECK(doThi.kiemTraBatBien());
}

TEST_MAIN("Phase 1 - Core Graph")
