// Test Gate 2: giao cat phang, tu dong tach canh chu X va chu T.
#include <random>
#include <string>

#include "ambulance/planar_insert.hpp"
#include "graph_test_helpers.hpp"
#include "test_framework.hpp"

using namespace std;



double tongChieuDai(const DoThi& doThi) {
    double tong = 0.0;
    for (int maCanh : doThi.layDanhSachMaCanh()) {
        tong += layCanhKiemThu(doThi, maCanh).lengthKm;
    }
    return tong;
}

int demGiaoLo(const DoThi& doThi) {
    int soLuong = 0;
    for (int maDinh : doThi.danhSachMaDinh()) {
        if (layDinhKiemThu(doThi, maDinh).laGiaoLo) {
            ++soLuong;
        }
    }
    return soLuong;
}

bool laDoThiPhang(const DoThi& doThi, string& lyDo) {
    const vector<int> layDanhSachMaCanh = doThi.layDanhSachMaCanh();
    const int soLuongCanh = layDanhSachMaCanh.size();

    for (int i = 0; i < soLuongCanh; ++i) {
        const Canh edgeA = layCanhKiemThu(doThi, layDanhSachMaCanh[i]);
        const Dinh dinhDauA = layDinhKiemThu(doThi, edgeA.u);
        const Dinh dinhCuoiA = layDinhKiemThu(doThi, edgeA.v);

        for (int j = i + 1; j < soLuongCanh; ++j) {
            const Canh edgeB = layCanhKiemThu(doThi, layDanhSachMaCanh[j]);
            const Dinh dinhDauB = layDinhKiemThu(doThi, edgeB.u);
            const Dinh dinhCuoiB = layDinhKiemThu(doThi, edgeB.v);

            const KetQuaGiaoHaiDoanThang result = giaoHaiDuongThang(
                dinhDauA.layToaDo(), dinhCuoiA.layToaDo(), dinhDauB.layToaDo(), dinhCuoiB.layToaDo());

            if (result.quanHe == QuanHeDoanThang::CatTrong ||
                result.quanHe == QuanHeDoanThang::ChongLan) {
                lyDo = "Hai canh van giao nhau: " + to_string(edgeA.id) +
                         " va " + to_string(edgeB.id);
                return false;
            }
        }
    }

    return true;
}


TEST_CASE(x_crossing_creates_one_intersection_and_four_edges) {
    DoThi doThi;
    const int a = taoDinhKiemThu(doThi, 0.0, 0.0);
    const int b = taoDinhKiemThu(doThi, 200.0, 200.0);
    const int c = taoDinhKiemThu(doThi, 0.0, 200.0);
    const int d = taoDinhKiemThu(doThi, 200.0, 0.0);

    taoDuongKiemThu(doThi, a, b, LoaiDuong::DuongChinh, 10.0);

    KetQuaThemDuong result;
    const bool daThem = doThi.themDuong(c, d, LoaiDuong::CaoToc, 4.0, 0.0,
                                     BAN_KINH_GOP, result);

    CHECK(daThem);
    CHECK(doThi.soLuongDinh() == 5);
    CHECK(doThi.soLuongCanh() == 4);
    CHECK(result.cacDinhDaTao.size() == 1);

    const int maGiaoLo = result.cacDinhDaTao[0];
    const Dinh ketQuaGiao = layDinhKiemThu(doThi, maGiaoLo);
    CHECK(ketQuaGiao.laGiaoLo);
    CHECK(ketQuaGiao.nhan == "I1");
    CHECK_NEAR(ketQuaGiao.x, 100.0, 1e-9);
    CHECK_NEAR(ketQuaGiao.y, 100.0, 1e-9);
    CHECK_NEAR(tongChieuDai(doThi), 14.0, 1e-9);
    CHECK(doThi.kiemTraBatBien());
}

TEST_CASE(merge_radius_12px_clusters_nearby_intersections) {
    DoThi doThi;
    const int a = taoDinhKiemThu(doThi, 0.0, 100.0);
    const int b = taoDinhKiemThu(doThi, 300.0, 100.0);
    const int c = taoDinhKiemThu(doThi, 150.0, 0.0);
    const int d = taoDinhKiemThu(doThi, 150.0, 200.0);

    taoDuongKiemThu(doThi, a, b, LoaiDuong::DuongChinh);
    taoDuongKiemThu(doThi, c, d, LoaiDuong::DuongNoiBo);
    CHECK(demGiaoLo(doThi) == 1);

    const int e = taoDinhKiemThu(doThi, 0.0, 20.0);
    const int f = taoDinhKiemThu(doThi, 300.0, 182.0);

    KetQuaThemDuong result;
    const bool daThem = doThi.themDuong(e, f, LoaiDuong::CaoToc, 0.0, 0.0,
                                     BAN_KINH_GOP, result);

    CHECK(daThem);
    CHECK(result.cacDinhDaTao.empty());
    CHECK(!result.cacDinhDaGop.empty());
    CHECK(doThi.soLuongDinh() == 7);
    CHECK(doThi.kiemTraBatBien());
}

TEST_CASE(t_junction_snap_within_10px_splits_edge) {
    DoThi doThi;
    const int a = taoDinhKiemThu(doThi, 0.0, 100.0);
    const int b = taoDinhKiemThu(doThi, 240.0, 100.0);
    const int maCanh = taoCanhKiemThu(doThi, a, b, LoaiDuong::DuongChinh);

    KetQuaThemDinhBatCanh result;
    const bool daThem = themDinhCoBatCanh(doThi, 120.0, 106.0, result);

    CHECK(daThem);
    CHECK(result.daTao);
    CHECK(result.daBatVaoCanh);
    CHECK(result.maCanhBiTach == maCanh);
    CHECK(doThi.soLuongCanh() == 2);
    CHECK_NEAR(layDinhKiemThu(doThi, result.maDinh).y, 100.0, 1e-9);
    CHECK(doThi.kiemTraBatBien());
}

TEST_CASE(stress_random_roads_keep_planarity) {
    mt19937 random(12345);
    DoThi doThi;
    for (int i = 0; i < 20; ++i) {
        const double x = (random() % 20) * 40.0;
        const double y = (random() % 15) * 40.0;
        int maDinhMoi = -1;
        doThi.themDinh(x, y, maDinhMoi);
    }

    int duongDaChapNhan = 0;
    for (int step = 0; step < 60; ++step) {
        const vector<int> danhSachMaDinh = doThi.danhSachMaDinh();
        const int dinhDau = danhSachMaDinh[random() % danhSachMaDinh.size()];
        const int dinhCuoi = danhSachMaDinh[random() % danhSachMaDinh.size()];

        KetQuaThemDuong result;
        const int maLoaiDuong = random() % 3;
        LoaiDuong loaiDuong = LoaiDuong::DuongNoiBo;
        if (maLoaiDuong == 1) loaiDuong = LoaiDuong::DuongChinh;
        if (maLoaiDuong == 2) loaiDuong = LoaiDuong::CaoToc;
        if (doThi.themDuong(dinhDau, dinhCuoi, loaiDuong, 0.0, 0.0, BAN_KINH_GOP,
                          result)) {
            ++duongDaChapNhan;
        }

        string lyDo;
        if (!doThi.kiemTraBatBien()) {
            CHECK(false);
            return;
        }
        if (!laDoThiPhang(doThi, lyDo)) {
            CHECK(false);
            return;
        }
    }

    CHECK(duongDaChapNhan > 20);
}

TEST_MAIN("Phase 2 - Planar Intersection")
