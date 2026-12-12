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

using namespace std;


class CoreApi {
public:
    CoreApi() = default;

    // payload: { "nodes":[{id,x,y,label?,isIntersection?}],
    //            "edges":[{id,u,v,lengthKm,speedKmh?,timeMin?,roadType?}] }
    // Giữ nguyên node/edge ID của payload trong mọi kết quả trả về.
    string loadGraph(const string& payloadJson);

    string graphInfo() const;

    string shortestPath(int sourceId, int targetId) const;
    string distanceMatrix() const;

    string placeStationsExact(int k) const;

    // payload: { "stations":[{nodeId,number?,capacity,available}],
    //            "accidents":[{nodeId,totalPatients,rescuedCount?,assignedCount?}] }
    // Plan-only: không mutate graph; trả stationUpdates/accident assignments để
    // tầng trình bày áp dụng đúng kết quả C++ (không tự phân công lại).
    string runGreedyDispatch(const string& payloadJson) const;

    string reset();

    // Nhãn kiểm chứng backend; Web hiển thị/log giá trị này.
    static string backend();

private:
    string errorAt(const string& location) const;
    bool requireLoaded() const;

    bool toInternalNode(int payloadId, int& internalId) const;
    int toPayloadNode(int internalId) const;
    int toPayloadEdge(int internalId) const;

    Graph graph_;
    bool loaded_ = false;

    map<int, int> nodePayloadToInternal_;
    map<int, int> nodeInternalToPayload_;
    map<int, int> edgeInternalToPayload_;
    vector<int> nodeIdsPayloadOrder_;
    vector<int> edgeIdsPayloadOrder_;
};
