#include "ambulance/dispatch.hpp"

#include <algorithm>
#include <cmath>
#include <cstdio>
#include <set>

namespace amb {

std::string incidentStatusName(IncidentStatus status) {
    return status == IncidentStatus::Resolved ? "RESOLVED" : "ACTIVE";
}

namespace {

using Matrix = std::vector<std::vector<double>>;
using Allocation = std::vector<std::vector<int>>;

struct DispatchPair {
    double arrivalTimeMin;
    int stationIndex;
    int accidentIndex;
};

bool compareDispatchPair(const DispatchPair& left, const DispatchPair& right) {
    if (left.arrivalTimeMin != right.arrivalTimeMin) {
        return left.arrivalTimeMin < right.arrivalTimeMin;
    }
    if (left.stationIndex != right.stationIndex) {
        return left.stationIndex < right.stationIndex;
    }
    return left.accidentIndex < right.accidentIndex;
}

std::string formatVehicleCode(int globalSequence) {
    char buffer[16];
    std::snprintf(buffer, sizeof(buffer), "AMB-%02d", globalSequence);
    return std::string(buffer);
}

bool getNodeLabel(const Graph& graph, int nodeId, std::string& label,
                  std::string& errorMessage) {
    Node node;
    if (!graph.getNode(nodeId, node)) {
        errorMessage = "Không tìm thấy điểm " + std::to_string(nodeId);
        return false;
    }
    label = node.label;
    return true;
}

// Greedy toàn cục: sắp mọi cặp (trạm, tai nạn) theo thời gian tăng dần, sau đó
// lấy tối đa số xe còn lại của trạm cho nhu cầu còn lại của tai nạn.
// Giữ đúng ngữ nghĩa allocateGreedy() của bản gốc.
// Độ phức tạp: O(S*A log(S*A)).
Allocation allocateGreedy(const Matrix& time, std::vector<int> available,
                          std::vector<int> needed) {
    const int stationCount = time.size();
    const int accidentCount = needed.size();
    Allocation allocation(stationCount, std::vector<int>(accidentCount, 0));
    std::vector<DispatchPair> pairs;

    for (int station = 0; station < stationCount; ++station) {
        for (int accident = 0; accident < accidentCount; ++accident) {
            if (needed[accident] > 0 && time[station][accident] < INF) {
                pairs.push_back({time[station][accident], station, accident});
            }
        }
    }

    std::sort(pairs.begin(), pairs.end(), compareDispatchPair);

    for (const auto& item : pairs) {
        const int station = item.stationIndex;
        const int accident = item.accidentIndex;
        const int assignedCount = std::min(needed[accident], available[station]);
        if (assignedCount <= 0) continue;

        allocation[station][accident] += assignedCount;
        needed[accident] -= assignedCount;
        available[station] -= assignedCount;
    }

    return allocation;
}

}  // namespace

bool validateAccidents(const Graph& graph, const std::vector<Accident>& accidents,
                       std::string& errorMessage) {
    errorMessage.clear();

    if (accidents.empty()) {
        errorMessage = "Chưa có điểm bị thương nào để điều phối";
        return false;
    }

    const int accidentCount = accidents.size();
    if (accidentCount > MAX_ACCIDENTS) {
        errorMessage = "Chỉ hỗ trợ tối đa " + std::to_string(MAX_ACCIDENTS) + " điểm sự cố";
        return false;
    }

    std::set<int> seenNodes;
    int activeWaitingCount = 0;

    for (const Accident& accident : accidents) {
        Node accidentNode;
        if (!graph.getNode(accident.nodeId, accidentNode)) {
            errorMessage = "Điểm bị thương không tồn tại: " + std::to_string(accident.nodeId);
            return false;
        }

        if (!seenNodes.insert(accident.nodeId).second) {
            errorMessage = "Trùng điểm bị thương " + accidentNode.label;
            return false;
        }

        if (accident.totalPatients < 1 || accident.totalPatients > MAX_VICTIMS_PER_ACCIDENT) {
            errorMessage = "Số người bị thương mỗi điểm phải từ 1 đến " +
                           std::to_string(MAX_VICTIMS_PER_ACCIDENT);
            return false;
        }

        if (accident.rescuedCount < 0 || accident.rescuedCount > accident.totalPatients ||
            accident.assignedCount < 0 ||
            accident.assignedCount > accident.totalPatients - accident.rescuedCount) {
            errorMessage = "Số nạn nhân đã cứu/đang được phân công không hợp lệ tại điểm " +
                           accidentNode.label;
            return false;
        }

        if (accident.status() == IncidentStatus::Active) {
            activeWaitingCount += accident.waitingPatients();
        }
    }

    if (activeWaitingCount <= 0) {
        errorMessage = "Không còn nạn nhân đang chờ xe cứu thương";
        return false;
    }

    return true;
}

bool planDispatch(const Graph& graph, const StationRegistry& stations,
                  const std::vector<Accident>& accidents, DispatchPlan& result,
                  std::string& errorMessage) {
    errorMessage.clear();
    result = DispatchPlan();

    if (!validateAccidents(graph, accidents, errorMessage)) {
        return false;
    }

    std::vector<int> activeIndices;
    const int accidentCount = accidents.size();
    for (int i = 0; i < accidentCount; ++i) {
        if (accidents[i].status() == IncidentStatus::Active &&
            accidents[i].waitingPatients() > 0) {
            activeIndices.push_back(i);
        }
    }

    const std::vector<Station> stationList = stations.list();
    const int stationCount = stationList.size();
    const int activeAccidentCount = activeIndices.size();
    if (stationCount == 0) {
        result.warnings.push_back("Chưa có trạm cứu thương nào trên bản đồ");
    }

    std::vector<ShortestPathTree> trees;
    trees.reserve(activeIndices.size());
    for (int index : activeIndices) {
        ShortestPathTree tree;
        if (!dijkstra(graph, accidents[index].nodeId, tree, errorMessage)) {
            result = DispatchPlan();
            return false;
        }
        trees.push_back(tree);
    }

    Matrix time(stationCount, std::vector<double>(activeAccidentCount, INF));
    std::vector<int> available(stationCount, 0);
    std::vector<int> needed(activeAccidentCount, 0);

    for (int station = 0; station < stationCount; ++station) {
        available[station] = stationList[station].available;
        bool canReachAnyAccident = false;
        for (int accident = 0; accident < activeAccidentCount; ++accident) {
            const double hours = trees[accident].distanceTo(stationList[station].nodeId);
            time[station][accident] = hours * MINUTES_PER_HOUR;
            if (std::isfinite(time[station][accident])) canReachAnyAccident = true;
        }

        if (!canReachAnyAccident && stationList[station].available > 0) {
            std::string stationLabel;
            if (!getNodeLabel(graph, stationList[station].nodeId, stationLabel, errorMessage)) {
                result = DispatchPlan();
                return false;
            }
            result.warnings.push_back(stationList[station].name() + " (" + stationLabel +
                                      ") không có đường tới điểm tai nạn đang hoạt động nào");
        }
    }

    for (int accident = 0; accident < activeAccidentCount; ++accident) {
        needed[accident] = accidents[activeIndices[accident]].waitingPatients();
        result.totalVictims += needed[accident];
    }

    const Allocation allocation = allocateGreedy(time, available, needed);

    for (const Accident& accident : accidents) {
        AccidentOutcome outcome;
        outcome.nodeId = accident.nodeId;
        outcome.totalPatients = accident.totalPatients;
        outcome.rescuedBefore = accident.rescuedCount;
        outcome.status = accident.status();
        result.accidents.push_back(outcome);
    }

    std::vector<int> stationBaseSequence(stationCount, 1);
    int nextVehicleSequence = 1;
    for (int station = 0; station < stationCount; ++station) {
        stationBaseSequence[station] = nextVehicleSequence;
        nextVehicleSequence += stationList[station].capacity;
    }

    std::vector<int> usedAtStation(stationCount, 0);
    std::vector<DispatchPair> assignmentOrder;
    for (int station = 0; station < stationCount; ++station) {
        for (int accident = 0; accident < activeAccidentCount; ++accident) {
            if (allocation[station][accident] > 0) {
                assignmentOrder.push_back({time[station][accident], station, accident});
            }
        }
    }
    std::sort(assignmentOrder.begin(), assignmentOrder.end(), compareDispatchPair);

    for (const auto& item : assignmentOrder) {
        const double arrivalTimeMin = item.arrivalTimeMin;
        const int stationIndex = item.stationIndex;
        const int accidentIndex = item.accidentIndex;
        const int originalAccidentIndex = activeIndices[accidentIndex];

        PathResult pathFromAccident;
        if (!pathFromTree(graph, trees[accidentIndex], stationList[stationIndex].nodeId,
                          pathFromAccident, errorMessage)) {
            result = DispatchPlan();
            return false;
        }
        if (!pathFromAccident.reachable) {
            errorMessage = "Không tìm thấy đường đi tới điểm được phân công";
            result = DispatchPlan();
            return false;
        }
        const PathResult pathToAccident = reversePath(pathFromAccident);

        for (int vehicle = 0; vehicle < allocation[stationIndex][accidentIndex]; ++vehicle) {
            const int localVehicleIndex =
                (stationList[stationIndex].capacity - stationList[stationIndex].available) +
                (++usedAtStation[stationIndex]);

            VehicleRoute route;
            route.stationNode = stationList[stationIndex].nodeId;
            route.stationNumber = stationList[stationIndex].number;
            route.vehicleIndex = localVehicleIndex;
            route.vehicleId = formatVehicleCode(
                stationBaseSequence[stationIndex] + localVehicleIndex - 1);
            route.accidentNode = accidents[originalAccidentIndex].nodeId;
            route.accidentIndex = originalAccidentIndex;
            route.path = pathToAccident;

            result.routes.push_back(route);
            result.accidents[originalAccidentIndex].assigned += 1;
            result.totalDispatched += 1;
            result.totalTimeMin += arrivalTimeMin;
            result.maxTimeMin = std::max(result.maxTimeMin, arrivalTimeMin);
        }
    }

    for (int accident = 0; accident < activeAccidentCount; ++accident) {
        const int originalIndex = activeIndices[accident];
        AccidentOutcome& outcome = result.accidents[originalIndex];
        outcome.unserved = needed[accident] - outcome.assigned;

        if (outcome.unserved > 0) {
            result.shortage = true;
            std::string accidentLabel;
            if (!getNodeLabel(graph, outcome.nodeId, accidentLabel, errorMessage)) {
                result = DispatchPlan();
                return false;
            }
            result.warnings.push_back("Còn " + std::to_string(outcome.unserved) +
                                      " nạn nhân chưa có xe tại điểm " + accidentLabel);
        }
    }

    return true;
}

bool commitDispatch(StationRegistry& stations, std::vector<Accident>& accidents,
                    const DispatchPlan& plan, std::string& errorMessage) {
    errorMessage.clear();

    if (plan.routes.empty() && plan.totalDispatched == 0) {
        // Không có gì để commit không phải lỗi; giữ nguyên trạng thái.
        return true;
    }

    // Thao tác trên bản sao trước để tránh trạng thái dở dang.
    StationRegistry updatedStations = stations;
    std::vector<Accident> updatedAccidents = accidents;

    const int updatedAccidentCount = updatedAccidents.size();
    for (const VehicleRoute& route : plan.routes) {
        if (route.accidentIndex < 0 || route.accidentIndex >= updatedAccidentCount) {
            errorMessage = "Kế hoạch có accidentIndex không hợp lệ";
            return false;
        }
        if (!updatedStations.consume(route.stationNode, 1, errorMessage)) {
            return false;
        }
        updatedAccidents[route.accidentIndex].assignedCount += 1;
    }

    stations = updatedStations;
    accidents = updatedAccidents;
    return true;
}

bool dispatch(const Graph& graph, StationRegistry& stations, std::vector<Accident>& accidents,
              DispatchPlan& result, std::string& errorMessage) {
    if (!planDispatch(graph, stations, accidents, result, errorMessage)) {
        return false;
    }
    return commitDispatch(stations, accidents, result, errorMessage);
}

}  // namespace amb
