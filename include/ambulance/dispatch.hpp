// dispatch.hpp — Greedy Dispatch một lượt (single-shot) cho xe cứu thương.
//
// Bản rút gọn: mỗi xe khả dụng được phân công tối đa một bệnh nhân trong một lượt.
// C++ lập tuyến từ trạm tới hiện trường; phần Web hoạt ảnh đưa xe về đúng trạm gốc
// sau khi tiếp nhận bệnh nhân. Không tự tạo đợt điều phối thứ hai, không Min-Cost Max-Flow.
// Đây là heuristic theo tiêu chí "cặp (trạm, tai nạn) gần nhất trước",
// không tuyên bố tối ưu toàn cục.
#pragma once

#include <algorithm>
#include <string>
#include <vector>

#include "ambulance/graph.hpp"
#include "ambulance/shortest_path.hpp"
#include "ambulance/stations.hpp"

namespace amb {

constexpr int MAX_ACCIDENTS = 10;
constexpr int MAX_ACTIVE_VICTIMS_PER_BATCH = 5;
constexpr int MAX_VICTIMS_PER_ACCIDENT = MAX_ACTIVE_VICTIMS_PER_BATCH;

enum class IncidentStatus {
    Active = 0,
    Resolved = 1
};

struct Accident {
    int nodeId = -1;
    int totalPatients = 1;
    int rescuedCount = 0;
    int assignedCount = 0;

    Accident() = default;
    Accident(int node, int total, int rescued = 0, int assigned = 0)
        : nodeId(node), totalPatients(total), rescuedCount(rescued), assignedCount(assigned) {}

    int remainingPatients() const { return std::max(0, totalPatients - rescuedCount); }
    int waitingPatients() const { return std::max(0, totalPatients - rescuedCount - assignedCount); }
    IncidentStatus status() const {
        return remainingPatients() == 0 ? IncidentStatus::Resolved : IncidentStatus::Active;
    }
};

struct VehicleRoute {
    std::string vehicleId;
    int stationNode = -1;
    int stationNumber = 0;
    int vehicleIndex = 0;  // 1-based trong biên chế trạm
    int accidentNode = -1;
    int accidentIndex = -1;  // index trong vector accidents đầu vào
    PathResult path;         // station -> accident, timeMin theo phút
};

struct AccidentOutcome {
    int nodeId = -1;
    int totalPatients = 0;
    int rescuedBefore = 0;
    int assigned = 0;
    int unserved = 0;
    IncidentStatus status = IncidentStatus::Active;
};

struct DispatchPlan {
    std::vector<VehicleRoute> routes;
    std::vector<AccidentOutcome> accidents;
    bool shortage = false;
    int totalVictims = 0;
    int totalDispatched = 0;
    double totalTimeMin = 0.0;
    double maxTimeMin = 0.0;
    std::vector<std::string> warnings;
};

// Validate accident list trước khi lập kế hoạch.
bool validateAccidents(const Graph& graph, const std::vector<Accident>& accidents,
                       std::string& errorMessage);

// Lập kế hoạch phân công, KHÔNG thay đổi stations/accidents.
bool planDispatch(const Graph& graph, const StationRegistry& stations,
                  const std::vector<Accident>& accidents, DispatchPlan& result,
                  std::string& errorMessage);

// Ghi kế hoạch vào registry/accident list theo kiểu nguyên tử (rollback nếu lỗi).
bool commitDispatch(StationRegistry& stations, std::vector<Accident>& accidents,
                    const DispatchPlan& plan, std::string& errorMessage);

// Lập kế hoạch + commit.
bool dispatch(const Graph& graph, StationRegistry& stations, std::vector<Accident>& accidents,
              DispatchPlan& result, std::string& errorMessage);

std::string incidentStatusName(IncidentStatus status);

}  // namespace amb
