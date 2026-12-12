// graph.hpp - Bieu dien do thi vo huong G = (V, E) bang danh sach ke.
#pragma once

#include <map>
#include <set>
#include <string>
#include <utility>
#include <vector>

#include "ambulance/geometry.hpp"
#include "ambulance/road_type.hpp"

namespace amb {

struct Node {
    int id = -1;
    std::string label;
    double x = 0.0;
    double y = 0.0;
    bool isIntersection = false;

    Point pos() const { return {x, y}; }
};

struct Edge {
    int id = -1;
    int u = -1;
    int v = -1;
    RoadType type = RoadType::Local;
    double speedKmh = 30.0;
    double lengthKm = 0.0;
    double timeH = 0.0;
    double timeMin = 0.0;

    int other(int nodeId) const { return nodeId == u ? v : u; }
};

struct AddRoadResult {
    std::vector<int> createdEdges;
    std::vector<int> createdNodes;
    std::vector<int> mergedNodes;
    std::vector<int> removedEdges;
};

class Graph {
public:
    // Cac ham thay doi do thi tra ve true neu thanh cong, false neu that bai.
    bool addNode(double x, double y, int& newNodeId, std::string& errorMessage);
    bool addNode(double x, double y, const std::string& label, bool isIntersection,
                 int& newNodeId, std::string& errorMessage);
    bool moveNode(int nodeId, double x, double y, bool recalcEdges, std::string& errorMessage);
    bool removeNode(int nodeId, std::string& errorMessage);

    bool addEdge(int u, int v, RoadType type, double lengthKm, double speedKmh,
                 int& newEdgeId, std::string& errorMessage);

    // Dùng cho dữ liệu đã có timeMin (ví dụ HCMUE). Không kiểm tra dải vận tốc
    // của loại đường; speedKmh được suy ra từ length/timeMin để giữ invariant
    // t = s/v và trọng số thuật toán đúng bằng timeMin được cung cấp.
    bool addEdgeWithTime(int u, int v, RoadType type, double lengthKm, double timeMin,
                         int& newEdgeId, std::string& errorMessage);
    bool removeEdge(int edgeId, std::string& errorMessage);

    bool addRoad(int a, int b, RoadType type, double lengthKm, double speedKmh,
                 double mergeRadius, AddRoadResult& result, std::string& errorMessage);

    // Cac ham doc du lieu cung tra ve bool de tranh truy cap phan tu khong ton tai.
    bool getNode(int nodeId, Node& result) const;
    bool getEdge(int edgeId, Edge& result) const;
    bool getIncidentEdges(int nodeId, std::vector<int>& result) const;

    bool hasNode(int nodeId) const;
    bool hasEdge(int edgeId) const;
    int findEdge(int u, int v) const;

    std::vector<int> nodeIds() const;
    std::vector<int> edgeIds() const;
    int nodeCount() const { return nodes_.size(); }
    int edgeCount() const { return edges_.size(); }

    int findNodeNear(Point p, double radius) const;
    bool splitEdgeAt(int edgeId, int nodeId, std::pair<int, int>& newEdges,
                     bool recalcFromCoords, std::string& errorMessage);
    std::string nextIntersectionLabel();

    bool checkInvariants(std::string* why = nullptr) const;
    void clear();

private:
    std::string nextAutoLabel();

    std::map<int, Node> nodes_;
    std::map<int, Edge> edges_;
    std::map<int, std::set<int>> adj_;
    int nextNodeId_ = 0;
    int nextEdgeId_ = 0;
    int autoLabelCounter_ = 0;
    int intersectionCounter_ = 0;
};

std::string excelStyleLabel(int index);

}  // namespace amb
