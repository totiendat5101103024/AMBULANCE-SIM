// core_api.hpp — Facade nhỏ, ổn định cho Web/WASM.
//
// Chỉ expose đúng ba thuật toán của bản rút gọn:
//   1. Dijkstra / shortest path / distance matrix
//   2. K-Center Exact
//   3. Greedy Dispatch một lượt
//
// Toàn bộ input/output là chuỗi JSON để dễ gọi từ JavaScript và dễ kiểm thử
// native. Mọi phương thức trả object có "ok": true/false; lỗi có "error".
#pragma once

#include <map>
#include <string>
#include <vector>

#include "ambulance/graph.hpp"

namespace amb {

class CoreApi {
public:
    CoreApi() = default;

    // payload: { "nodes":[{id,x,y,label?,isIntersection?}],
    //            "edges":[{id,u,v,lengthKm,speedKmh?,timeMin?,roadType?}] }
    // Giữ nguyên node/edge ID của payload trong mọi kết quả trả về.
    std::string loadGraph(const std::string& payloadJson);

    std::string graphInfo() const;

    std::string shortestPath(int sourceId, int targetId) const;
    std::string distanceMatrix() const;

    std::string placeStationsExact(int k) const;

    // payload: { "stations":[{nodeId,number?,capacity,available}],
    //            "accidents":[{nodeId,totalPatients,rescuedCount?,assignedCount?}] }
    // Plan-only: không mutate graph; trả stationUpdates/accident assignments để
    // tầng trình bày áp dụng đúng kết quả C++ (không tự phân công lại).
    std::string runGreedyDispatch(const std::string& payloadJson) const;

    std::string reset();

    // Nhãn kiểm chứng backend; Web hiển thị/log giá trị này.
    static std::string backend();

private:
    std::string error(const std::string& message) const;
    bool requireLoaded(std::string& errorMessage) const;

    bool toInternalNode(int payloadId, int& internalId) const;
    int toPayloadNode(int internalId) const;
    int toPayloadEdge(int internalId) const;

    Graph graph_;
    bool loaded_ = false;

    std::map<int, int> nodePayloadToInternal_;
    std::map<int, int> nodeInternalToPayload_;
    std::map<int, int> edgeInternalToPayload_;
    std::vector<int> nodeIdsPayloadOrder_;
    std::vector<int> edgeIdsPayloadOrder_;
};

}  // namespace amb
