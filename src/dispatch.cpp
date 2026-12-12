#include "ambulance/dispatch.hpp"

#include <algorithm>

using namespace std;


string incidentStatusName(IncidentStatus status) {
    return status == IncidentStatus::Resolved ? "RESOLVED" : "ACTIVE";
}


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

string formatVehicleCode(int globalSequence) {
    string number = to_string(globalSequence);
    if (globalSequence < 10) {
        number = "0" + number;
    }
    return "AMB-" + number;
}


// Greedy toàn cục: sắp mọi cặp (trạm, tai nạn) theo thời gian tăng dần, sau đó
// lấy tối đa số xe còn lại của trạm cho nhu cầu còn lại của tai nạn.
// Giữ đúng ngữ nghĩa allocateGreedy() của bản gốc.
// Độ phức tạp: O(S*A log(S*A)).
vector<vector<int>> allocateGreedy(const vector<vector<double>>& time,
                                   vector<int> available, vector<int> needed) {
    const int stationCount = time.size();
    const int accidentCount = needed.size();
    vector<vector<int>> allocation(stationCount, vector<int>(accidentCount, 0));
    vector<DispatchPair> pairs;

    for (int station = 0; station < stationCount; ++station) {
        for (int accident = 0; accident < accidentCount; ++accident) {
            if (needed[accident] > 0 && time[station][accident] < 1e15) {
                pairs.push_back({time[station][accident], station, accident});
            }
        }
    }

    sort(pairs.begin(), pairs.end(), compareDispatchPair);

    for (const auto& item : pairs) {
        const int station = item.stationIndex;
        const int accident = item.accidentIndex;
        const int assignedCount = min(needed[accident], available[station]);
        if (assignedCount <= 0) continue;

        allocation[station][accident] += assignedCount;
        needed[accident] -= assignedCount;
        available[station] -= assignedCount;
    }

    return allocation;
}


bool validateAccidents(const Graph& graph, const vector<Accident>& accidents) {
    if (accidents.empty()) {
        return false;
    }

    int waitingCount = 0;
    const int accidentCount = accidents.size();

    for (int i = 0; i < accidentCount; i++) {
        const Accident& accident = accidents[i];

        if (!graph.hasNode(accident.nodeId)) {
            return false;
        }

        // Khong de hai tai nan cung nam tren mot node.
        for (int j = 0; j < i; j++) {
            if (accidents[j].nodeId == accident.nodeId) {
                return false;
            }
        }

        if (accident.totalPatients < 1) {
            return false;
        }
        if (accident.rescuedCount < 0 || accident.assignedCount < 0) {
            return false;
        }
        if (accident.rescuedCount + accident.assignedCount > accident.totalPatients) {
            return false;
        }

        waitingCount += accident.waitingPatients();
    }

    return waitingCount > 0;
}

bool planDispatch(const Graph& graph, const StationRegistry& stations,
                  const vector<Accident>& accidents, DispatchPlan& result) {
    result = DispatchPlan();

    if (!validateAccidents(graph, accidents)) {
        return false;
    }

    int totalPatients = 0;
    for (const Accident& accident : accidents) {
        totalPatients += accident.remainingPatients();
    }
    if (totalPatients > stations.totalCapacity()) {
        return false;
    }

    vector<int> activeIndices;
    const int accidentCount = accidents.size();
    for (int i = 0; i < accidentCount; ++i) {
        if (accidents[i].status() == IncidentStatus::Active &&
            accidents[i].waitingPatients() > 0) {
            activeIndices.push_back(i);
        }
    }

    const vector<Station> stationList = stations.list();
    const int stationCount = stationList.size();
    const int activeAccidentCount = activeIndices.size();

    if (stationCount == 0) {
        result.warnings.push_back("Chưa có trạm cứu thương nào trên bản đồ");
    }

    vector<ShortestPathTree> trees;
    trees.reserve(activeIndices.size());
    for (int index : activeIndices) {
        ShortestPathTree tree;
        if (!dijkstra(graph, accidents[index].nodeId, tree)) {
            result = DispatchPlan();
            return false;
        }
        trees.push_back(tree);
    }

    vector<vector<double>> time(stationCount, vector<double>(activeAccidentCount, 1e15));
    vector<int> available(stationCount, 0);
    vector<int> needed(activeAccidentCount, 0);

    for (int station = 0; station < stationCount; ++station) {
        available[station] = stationList[station].available;
        bool canReachAnyAccident = false;
        for (int accident = 0; accident < activeAccidentCount; ++accident) {
            const double hours = trees[accident].dist.at(stationList[station].nodeId);
            time[station][accident] = hours * MINUTES_PER_HOUR;
            if (time[station][accident] < 1e15) canReachAnyAccident = true;
        }

        if (!canReachAnyAccident && stationList[station].available > 0) {
            Node stationNode;
            graph.getNode(stationList[station].nodeId, stationNode);
            result.warnings.push_back(stationList[station].name() + " (" + stationNode.label +
                                      ") không có đường tới điểm tai nạn đang hoạt động nào");
        }
    }

    for (int accident = 0; accident < activeAccidentCount; ++accident) {
        needed[accident] = accidents[activeIndices[accident]].waitingPatients();
        result.totalVictims += needed[accident];
    }

    vector<vector<int>> allocation = allocateGreedy(time, available, needed);

    for (const Accident& accident : accidents) {
        AccidentOutcome outcome;
        outcome.nodeId = accident.nodeId;
        outcome.totalPatients = accident.totalPatients;
        outcome.rescuedBefore = accident.rescuedCount;
        outcome.status = accident.status();
        result.accidents.push_back(outcome);
    }

    vector<int> stationBaseSequence(stationCount, 1);
    int nextVehicleSequence = 1;
    for (int station = 0; station < stationCount; ++station) {
        stationBaseSequence[station] = nextVehicleSequence;
        nextVehicleSequence += stationList[station].capacity;
    }

    vector<int> usedAtStation(stationCount, 0);
    vector<DispatchPair> assignmentOrder;
    for (int station = 0; station < stationCount; ++station) {
        for (int accident = 0; accident < activeAccidentCount; ++accident) {
            if (allocation[station][accident] > 0) {
                assignmentOrder.push_back({time[station][accident], station, accident});
            }
        }
    }
    sort(assignmentOrder.begin(), assignmentOrder.end(), compareDispatchPair);

    for (const auto& item : assignmentOrder) {
        const double arrivalTimeMin = item.arrivalTimeMin;
        const int stationIndex = item.stationIndex;
        const int accidentIndex = item.accidentIndex;
        const int originalAccidentIndex = activeIndices[accidentIndex];

        PathResult pathFromAccident;
        if (!pathFromTree(graph, trees[accidentIndex], stationList[stationIndex].nodeId,
                          pathFromAccident)) {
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
            result.maxTimeMin = max(result.maxTimeMin, arrivalTimeMin);
        }
    }

    for (int accident = 0; accident < activeAccidentCount; ++accident) {
        const int originalIndex = activeIndices[accident];
        AccidentOutcome& outcome = result.accidents[originalIndex];
        outcome.unserved = needed[accident] - outcome.assigned;

        if (outcome.unserved > 0) {
            result.shortage = true;
            Node accidentNode;
            graph.getNode(outcome.nodeId, accidentNode);
            result.warnings.push_back("Còn " + to_string(outcome.unserved) +
                                      " nạn nhân chưa có xe tại điểm " + accidentNode.label);
        }
    }

    return true;
}

bool commitDispatch(StationRegistry& stations, vector<Accident>& accidents,
                    const DispatchPlan& plan) {
    const int accidentCount = accidents.size();

    for (const VehicleRoute& route : plan.routes) {
        if (route.accidentIndex < 0 || route.accidentIndex >= accidentCount) {
            return false;
        }

        if (!stations.consume(route.stationNode, 1)) {
            return false;
        }

        accidents[route.accidentIndex].assignedCount++;
    }

    return true;
}

bool dispatch(const Graph& graph, StationRegistry& stations, vector<Accident>& accidents,
              DispatchPlan& result) {
    if (!planDispatch(graph, stations, accidents, result)) {
        return false;
    }
    return commitDispatch(stations, accidents, result);
}
