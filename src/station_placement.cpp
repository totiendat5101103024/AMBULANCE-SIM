#include "ambulance/station_placement.hpp"

#include <algorithm>
#include <cmath>
#include <functional>
#include <limits>

#include "ambulance/road_type.hpp"
#include "ambulance/shortest_path.hpp"

namespace amb {
namespace {

constexpr double TIE = 1e-12;

// nearest[depth][i] = khoảng cách (giờ) từ node i tới trạm gần nhất trong
// depth trạm đã chọn. Nhờ mảng này, mỗi tổ hợp chỉ tốn O(n) thay vì O(n*k).
// Tổng: O(C(n,k) * n).
struct ExactSearch {
    const DistanceMatrix& matrix;
    int k = 0;
    std::vector<std::vector<double>> nearest;
    std::vector<int> current;
    std::vector<int> best;
    double bestMax = INF;

    ExactSearch(const DistanceMatrix& m, int kValue)
        : matrix(m), k(kValue),
          nearest(kValue + 1, std::vector<double>(m.size(), INF)) {}

    void run() { search(0, 0); }

    void search(int start, int depth) {
        const int count = matrix.size();
        const int currentDepth = depth;

        if (depth == k) {
            double currentMax = 0.0;
            for (int i = 0; i < count; ++i) {
                currentMax = std::max(currentMax, nearest[currentDepth][i]);
            }
            // Enumeration theo index tăng dần nên "chỉ cập nhật khi tốt hơn
            // thật sự" cho tie-break lexicographic ổn định.
            if (best.empty() || currentMax < bestMax - TIE) {
                bestMax = currentMax;
                best = current;
            }
            return;
        }

        for (int center = start; center <= count - (k - depth); ++center) {
            const auto& row = matrix.time[center];
            for (int i = 0; i < count; ++i) {
                nearest[currentDepth + 1][i] =
                    std::min(nearest[currentDepth][i], row[i]);
            }
            current.push_back(center);
            search(center + 1, depth + 1);
            current.pop_back();
        }
    }
};

}  // namespace

double exactCombinationCount(int n, int k) {
    if (k < 0 || k > n) return 0.0;
    double result = 1.0;
    for (int i = 1; i <= k; ++i) {
        result = result * (n - k + i) / i;
    }
    return result;
}

bool placeStationsExact(const Graph& graph, int k, ExactPlacementResult& result,
                        std::string& errorMessage) {
    errorMessage.clear();
    result = ExactPlacementResult();

    const int nodeCount = graph.nodeCount();
    if (nodeCount == 0) {
        errorMessage = "Bản đồ chưa có đỉnh nào để đặt trạm";
        return false;
    }
    if (k < 1 || k > nodeCount) {
        errorMessage = "Số trạm k phải nằm trong [1, " + std::to_string(nodeCount) + "]";
        return false;
    }

    DistanceMatrix matrix;
    if (!allPairsDijkstra(graph, matrix, errorMessage)) {
        return false;
    }

    ExactSearch search(matrix, k);
    search.run();

    if (search.best.empty()) {
        errorMessage = "Không thể chọn đủ số trạm yêu cầu";
        return false;
    }
    if (!std::isfinite(search.bestMax)) {
        // Chính sách đã chốt: từ chối nếu không tồn tại nghiệm hữu hạn phủ mọi
        // node. Không bỏ qua node bị cô lập và không coi INF là nghiệm hợp lệ.
        errorMessage =
            "Đồ thị không liên thông: không tồn tại nghiệm hữu hạn với k=" +
            std::to_string(k) + ". Hãy tăng k hoặc nối các thành phần rời rạc.";
        return false;
    }

    result.exact = true;
    result.maxTimeMin = search.bestMax * MINUTES_PER_HOUR;

    for (int centerIndex : search.best) {
        result.stationNodeIds.push_back(
            matrix.nodeIds[centerIndex]);
    }

    for (int i = 0; i < matrix.size(); ++i) {
        int bestStationNodeId = -1;
        double bestHours = INF;
        // centers đã theo thứ tự tăng dần; dùng '<' để tie-break node ID nhỏ hơn.
        for (int centerIndex : search.best) {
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
