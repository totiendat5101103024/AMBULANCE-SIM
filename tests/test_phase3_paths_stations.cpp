// Test Gate 3: Dijkstra va K-Center Exact.
#include <cmath>
#include <random>
#include <string>

#include "ambulance/shortest_path.hpp"
#include "ambulance/station_placement.hpp"
#include "ambulance/stations.hpp"
#include "graph_test_helpers.hpp"
#include "test_framework.hpp"

using namespace std;



LoaiDuong loaiDuongNgauNhien(mt19937& random) {
    const int maLoaiDuong = random() % 3;
    if (maLoaiDuong == 1) {
        return LoaiDuong::DuongChinh;
    }
    if (maLoaiDuong == 2) {
        return LoaiDuong::CaoToc;
    }
    return LoaiDuong::DuongNoiBo;
}

DoThi doThiDuongThang(int soLuongDinh, vector<int>& danhSachMaDinh) {
    DoThi doThi;
    danhSachMaDinh.clear();

    for (int i = 0; i < soLuongDinh; ++i) {
        danhSachMaDinh.push_back(taoDinhKiemThu(doThi, 60.0 * i, 0.0));
    }

    for (int i = 0; i + 1 < soLuongDinh; ++i) {
        taoCanhKiemThu(doThi, danhSachMaDinh[i],
                    danhSachMaDinh[(i + 1)], LoaiDuong::DuongNoiBo, 3.0);
    }

    return doThi;
}


TEST_CASE(dijkstra_prefers_highway_over_local) {
    DoThi doThi;
    const int a = taoDinhKiemThu(doThi, 0.0, 0.0);
    const int b = taoDinhKiemThu(doThi, 60.0, 0.0);
    const int c = taoDinhKiemThu(doThi, 30.0, 30.0);

    taoCanhKiemThu(doThi, a, b, LoaiDuong::DuongNoiBo, 3.0);
    taoCanhKiemThu(doThi, a, c, LoaiDuong::CaoToc, 3.2);
    taoCanhKiemThu(doThi, c, b, LoaiDuong::CaoToc, 3.2);

    KetQuaDuongDi duongDi;
    const bool giaTriDaTinh = timDuongDiNganNhatTrenDoThi(doThi, a, b, duongDi);

    CHECK(giaTriDaTinh);
    CHECK(duongDi.coDuongDi);
    CHECK_NEAR(duongDi.thoiGianPhut, 4.8, 1e-9);
    CHECK(duongDi.danhSachDinh == vector<int>({a, c, b}));
}

TEST_CASE(dijkstra_returns_false_for_missing_source) {
    DoThi doThi;
    taoDinhKiemThu(doThi, 0.0, 0.0);

    CayDuongDiNganNhat cayDuongDi;
    const bool giaTriDaTinh = dijkstra(doThi, 999, cayDuongDi);

    CHECK(!giaTriDaTinh);
}


TEST_CASE(k_center_exact_minimax_line_graph) {
    vector<int> danhSachMaDinh;
    const DoThi doThi = doThiDuongThang(7, danhSachMaDinh);

    KetQuaDatTramChinhXac result;
    const bool placed = tinhViTriDatTramChinhXac(doThi, 1, result);

    CHECK(placed);
    CHECK(result.chinhXac);
    CHECK(result.danhSachMaTram == vector<int>({danhSachMaDinh[3]}));
    CHECK_NEAR(result.thoiGianLonNhatPhut, 18.0, 1e-9);
    CHECK(result.danhSachPhanCong.size() == 7);
}

TEST_CASE(k_center_exact_tie_break_prefers_smallest_node_ids) {
    // 4 đỉnh, mỗi cạnh 6 phút: k=1 có hai nghiệm cùng objective 12 phút
    // (đỉnh 1 và đỉnh 2). Vét cạn theo thứ tự tăng dần phải chọn đỉnh 1.
    vector<int> danhSachMaDinh;
    const DoThi doThi = doThiDuongThang(4, danhSachMaDinh);

    KetQuaDatTramChinhXac result;
    const bool placed = tinhViTriDatTramChinhXac(doThi, 1, result);

    CHECK(placed);
    CHECK_NEAR(result.thoiGianLonNhatPhut, 12.0, 1e-9);
    CHECK(result.danhSachMaTram == vector<int>({danhSachMaDinh[1]}));
}

TEST_CASE(k_center_exact_matches_bruteforce_objective) {
    // Đối chiếu objective vét cạn với một phép duyệt độc lập trên đồ thị nhỏ.
    vector<int> danhSachMaDinh;
    const DoThi doThi = doThiDuongThang(5, danhSachMaDinh);
    MaTranKhoangCach maTran;
    CHECK(dijkstraTatCaCapDinh(doThi, maTran));

    KetQuaDatTramChinhXac result;
    CHECK(tinhViTriDatTramChinhXac(doThi, 2, result));

    double totNhat = 1e15;
    const int n = maTran.soLuongDinh();
    for (int i = 0; i < n; ++i) {
        for (int j = i + 1; j < n; ++j) {
            double worst = 0.0;
            for (int v = 0; v < n; ++v) {
                worst = max(worst, min(maTran.thoiGian[i][v],
                                                 maTran.thoiGian[j][v]));
            }
            totNhat = min(totNhat, worst);
        }
    }
    CHECK_NEAR(result.thoiGianLonNhatPhut, totNhat, 1e-9);
}

TEST_CASE(place_stations_exact_returns_false_for_invalid_k) {
    vector<int> danhSachMaDinh;
    const DoThi doThi = doThiDuongThang(3, danhSachMaDinh);

    KetQuaDatTramChinhXac result;
    CHECK(!tinhViTriDatTramChinhXac(doThi, 0, result));

    CHECK(!tinhViTriDatTramChinhXac(doThi, 99, result));
}

TEST_CASE(place_stations_exact_rejects_disconnected_graph) {
    DoThi doThi;
    const int a = taoDinhKiemThu(doThi, 0.0, 0.0);
    const int b = taoDinhKiemThu(doThi, 60.0, 0.0);
    taoDinhKiemThu(doThi, 300.0, 300.0);
    taoCanhKiemThu(doThi, a, b, LoaiDuong::DuongChinh);

    KetQuaDatTramChinhXac result;
    CHECK(!tinhViTriDatTramChinhXac(doThi, 1, result));
}


TEST_CASE(stress_all_pairs_dijkstra_matrix_is_symmetric) {
    mt19937 random(424242);

    for (int lanLap = 0; lanLap < 100; ++lanLap) {
        const int soLuongDinh = 3 + random() % 18;
        DoThi doThi;
        vector<int> danhSachMaDinh;

        for (int i = 0; i < soLuongDinh; ++i) {
            const double x = i * 30.0;
            const double y = ((i * 19) % 70) * 1.0;
            danhSachMaDinh.push_back(taoDinhKiemThu(doThi, x, y));
        }

        // Tao cay lien thong ngau nhien.
        for (int i = 1; i < soLuongDinh; ++i) {
            const int dinhDau = danhSachMaDinh[i];
            const int dinhCuoi = danhSachMaDinh[random() % i];
            const double doDai = 0.5 + (random() % 50) / 10.0;
            taoCanhKiemThu(doThi, dinhDau, dinhCuoi, loaiDuongNgauNhien(random), doDai);
        }

        MaTranKhoangCach maTran;
        CHECK(dijkstraTatCaCapDinh(doThi, maTran));

        for (int i = 0; i < maTran.soLuongDinh(); ++i) {
            CHECK_NEAR(maTran.thoiGian[i][i], 0.0, 1e-12);
            for (int j = 0; j < maTran.soLuongDinh(); ++j) {
                CHECK_NEAR(maTran.thoiGian[i][j], maTran.thoiGian[j][i], 1e-9);
            }
        }
    }
}

TEST_CASE(dijkstra_works_with_deleted_node_id_holes) {
    DoThi doThi;
    const int a = taoDinhKiemThu(doThi, 0.0, 0.0);
    const int b = taoDinhKiemThu(doThi, 60.0, 0.0);
    const int c = taoDinhKiemThu(doThi, 120.0, 0.0);

    int maCanhAB = -1;
    int maCanhBC = -1;
    CHECK(doThi.themCanh(a, b, LoaiDuong::DuongChinh, 1.0, 0.0, maCanhAB));
    CHECK(doThi.themCanh(b, c, LoaiDuong::DuongChinh, 1.0, 0.0, maCanhBC));
    CHECK(doThi.xoaDinh(b));

    const int d = taoDinhKiemThu(doThi, 60.0, 60.0);
    int maCanhAD = -1;
    int maCanhDC = -1;
    CHECK(doThi.themCanh(a, d, LoaiDuong::DuongChinh, 1.0, 0.0, maCanhAD));
    CHECK(doThi.themCanh(d, c, LoaiDuong::DuongChinh, 1.0, 0.0, maCanhDC));

    KetQuaDuongDi duongDi;
    CHECK(timDuongDiNganNhatTrenDoThi(doThi, a, c, duongDi));
    CHECK(duongDi.coDuongDi);
    CHECK(duongDi.danhSachDinh == vector<int>({a, d, c}));
    CHECK(duongDi.danhSachCanh == vector<int>({maCanhAD, maCanhDC}));
    CHECK(duongDi.danhSachDinh[1] != b);
    CHECK(doThi.kiemTraBatBien());
}

TEST_MAIN("Phase 3 - Dijkstra & Station Placement")
