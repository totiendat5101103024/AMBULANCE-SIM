#include "ambulance/station_placement.hpp"

#include <algorithm>
#include <cmath>
#include <limits>

#include "ambulance/road_type.hpp"
#include "ambulance/shortest_path.hpp"

namespace amb {
namespace {

constexpr double TIE = 1e-12;

// Thu cac to hop k dinh lam tram bang de quy.
void searchStations(const DistanceMatrix& matrix, int k, int start,
                    std::vector<int>& current,
                    std::vector<std::vector<double>>& nearest,
                    std::vector<int>& best, double& bestMax) {
    const int count = matrix.size();
    const int depth = current.size();

    // Da chon du k tram: tinh thoi gian xa nhat den tram gan nhat.
    if (depth == k) {
        double currentMax = 0.0;
        for (int i = 0; i < count; i++) {
            currentMax = std::max(currentMax, nearest[depth][i]);
        }

        if (best.empty() || currentMax < bestMax - TIE) {
            bestMax = currentMax;
            best = current;
        }
        return;
    }

    // Thu tung dinh lam tram tiep theo. Chi chon index lon hon tram truoc.
    for (int center = start; center <= count - (k - depth); center++) {
        for (int i = 0; i < count; i++) {
            nearest[depth + 1][i] =
                std::min(nearest[depth][i], matrix.time[center][i]);
        }

        current.push_back(center);
        searchStations(matrix, k, center + 1, current, nearest, best, bestMax);
        current.pop_back();
    }
}

}  // namespace


bool placeStationsExact(const Graph& graph, int k, ExactPlacementResult& result) {
    result = ExactPlacementResult();

    const int nodeCount = graph.nodeCount();
    if (nodeCount == 0) {
        return false;
    }
    if (k < 1 || k > nodeCount) {
        return false;
    }

    DistanceMatrix matrix;
    if (!allPairsDijkstra(graph, matrix)) {
        return false;
    }

    std::vector<int> current;
    std::vector<int> best;
    std::vector<std::vector<double>> nearest(
        k + 1, std::vector<double>(matrix.size(), INF));
    double bestMax = INF;

    searchStations(matrix, k, 0, current, nearest, best, bestMax);

    if (best.empty() || !std::isfinite(bestMax)) {
        // Chính sách đã chốt: từ chối nếu không tồn tại nghiệm hữu hạn phủ mọi
        // node. Không bỏ qua node bị cô lập và không coi INF là nghiệm hợp lệ.
        return false;
    }

    result.exact = true;
    result.maxTimeMin = bestMax * MINUTES_PER_HOUR;

    for (int centerIndex : best) {
        result.stationNodeIds.push_back(
            matrix.nodeIds[centerIndex]);
    }

    for (int i = 0; i < matrix.size(); ++i) {
        int bestStationNodeId = -1;
        double bestHours = INF;
        // centers đã theo thứ tự tăng dần; dùng '<' để tie-break node ID nhỏ hơn.
        for (int centerIndex : best) {
            const double hours = matrix.time[centerIndex][i];
            if (hours < bestHours) {
                bestHours = hours;
                bestStationNodeId = matrix.nodeIds[centerIndex];
            }
        }

        StationAssignment assignment;
        assignment.nodeId = matrix.nodeIds[i];
        assignment.stationNodeId = bestStationNodeId;
        assignment.timeMin = bestHours * MINUTES_PER_HOUR;
        result.assignments.push_back(assignment);
    }

    return true;
}

}  // namespace amb
