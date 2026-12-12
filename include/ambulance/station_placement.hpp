// station_placement.hpp — K-Center Exact (minimax) đặt vị trí trạm cấp cứu.
//
// Bài toán: chọn S ⊆ V, |S| = k sao cho max_{v∈V} min_{s∈S} d(s,v) nhỏ nhất,
// với d là thời gian đi ngắn nhất trên đồ thị (Dijkstra), đơn vị phút.
//
// Bản rút gọn chỉ giữ vét cạn exact. Không heuristic, không K-Median.
#pragma once

#include <vector>

#include "ambulance/graph.hpp"
struct StationAssignment {
    int nodeId = -1;         // đỉnh được gán
    int stationNodeId = -1;  // trạm gần nhất
    double timeMin = 0.0;    // thời gian đi ngắn nhất tới trạm
};

struct ExactPlacementResult {
    std::vector<int> stationNodeIds;  // đúng k ID, tăng dần (lexicographic)
    double maxTimeMin = 0.0;          // objective minimax (phút)
    bool exact = true;
    std::vector<StationAssignment> assignments;  // mỗi node đúng một assignment
};

// Trả false nếu k không hợp lệ hoặc không có nghiệm hữu hạn.
bool calculateStationPlacement(const Graph& doThi, int soTramCanDat,
                               ExactPlacementResult& ketQua);
