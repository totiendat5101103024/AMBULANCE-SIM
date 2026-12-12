// planar_insert.hpp - Chen canh phang va tu dong tach giao diem.
#pragma once

#include <string>
#include <vector>

#include "ambulance/geometry.hpp"
#include "ambulance/graph.hpp"

namespace amb {

struct PlanarInsertOptions {
    double mergeRadius = MERGE_RADIUS;
    double tJunctionRadius = TJUNC_RADIUS;
    bool autoSplit = true;
};

struct EdgeSnapResult {
    bool hit = false;
    int edgeId = -1;
    Point point;
    double lambda = 0.0;
    double distPx = 0.0;
};

struct AddNodeSnapResult {
    int nodeId = -1;
    bool created = false;
    bool snappedToEdge = false;
    int splitEdgeId = -1;
    std::vector<int> createdEdges;
};

EdgeSnapResult findEdgeSnap(const Graph& graph, Point point, double maxRadius = TJUNC_RADIUS,
                            double endpointExcludeRadius = MERGE_RADIUS);
bool addNodeWithSnap(Graph& graph, double x, double y, AddNodeSnapResult& result,
                     std::string& errorMessage, const PlanarInsertOptions& options = {});
bool insertRoadPlanar(Graph& graph, int a, int b, RoadType type, double lengthKm, double speedKmh,
                      AddRoadResult& result, std::string& errorMessage,
                      const PlanarInsertOptions& options = {});

}  // namespace amb
