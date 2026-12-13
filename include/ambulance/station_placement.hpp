// station_placement.hpp — K-Center Exact (minimax) đặt vị trí trạm cấp cứu.
//
// Bài toán: chọn S ⊆ V, |S| = k sao cho max_{v∈V} min_{s∈S} d(s,v) nhỏ nhất,
// với d là thời gian đi ngắn nhất trên đồ thị (Dijkstra), đơn vị phút.
//
// Bản rút gọn chỉ giữ vét cạn chinhXac. Không heuristic, không K-Median.
#pragma once

#include <vector>

#include "ambulance/graph.hpp"
struct PhanCongTram {
    int maDinh = -1;         // đỉnh được gán
    int maTram = -1;  // trạm gần nhất
    double thoiGianPhut = 0.0;    // thời gian đi ngắn nhất tới trạm
};

struct KetQuaDatTramChinhXac {
    std::vector<int> danhSachMaTram;  // đúng k ID, tăng dần (lexicographic)
    double thoiGianLonNhatPhut = 0.0;          // objective minimax (phút)
    bool chinhXac = true;
    std::vector<PhanCongTram> danhSachPhanCong;  // mỗi node đúng một assignment
};

// Trả false nếu k không hợp lệ hoặc không có nghiệm hữu hạn.
bool tinhViTriDatTramChinhXac(const DoThi& doThi, int soTramCanDat,
                               KetQuaDatTramChinhXac& ketQua);
