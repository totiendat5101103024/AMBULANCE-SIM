// planar_insert.cpp - Tim giao cat, gop giao diem va tach canh.
#include "ambulance/planar_insert.hpp"

#include <algorithm>
#include <cmath>
#include <set>

namespace amb {

namespace {

struct SplitPoint {
    double lambda = 0.0;
    int nodeId = -1;
    Point pos;
    std::vector<int> crossedEdges;
};

bool compareSplitPointByPosition(const SplitPoint& left, const SplitPoint& right) {
    return left.lambda < right.lambda;
}

bool readNode(const Graph& graph, int nodeId, Node& node, std::string& errorMessage) {
    if (graph.getNode(nodeId, node)) {
        return true;
    }

    errorMessage = "Không tồn tại điểm có id " + std::to_string(nodeId);
    return false;
}

bool readEdge(const Graph& graph, int edgeId, Edge& edge, std::string& errorMessage) {
    if (graph.getEdge(edgeId, edge)) {
        return true;
    }

    errorMessage = "Không tồn tại cạnh có id " + std::to_string(edgeId);
    return false;
}

}  // namespace

bool Graph::splitEdgeAt(int edgeId, int nodeId, std::pair<int, int>& newEdges,
                        bool recalcFromCoords, std::string& errorMessage) {
    errorMessage.clear();
    newEdges = {-1, -1};

    Edge oldEdge;
    if (!getEdge(edgeId, oldEdge)) {
        errorMessage = "Không tồn tại cạnh có id " + std::to_string(edgeId);
        return false;
    }

    Node fromNode;
    Node toNode;
    Node splitNode;
    if (!readNode(*this, oldEdge.u, fromNode, errorMessage) ||
        !readNode(*this, oldEdge.v, toNode, errorMessage) ||
        !readNode(*this, nodeId, splitNode, errorMessage)) {
        return false;
    }

    if (nodeId == oldEdge.u || nodeId == oldEdge.v) {
        newEdges = {edgeId, -1};
        return true;
    }

    const double firstLengthPx = distance(fromNode.pos(), splitNode.pos());
    const double secondLengthPx = distance(splitNode.pos(), toNode.pos());
    double firstLengthKm = 0.0;
    double secondLengthKm = 0.0;

    if (recalcFromCoords || firstLengthPx + secondLengthPx < EPS) {
        firstLengthKm = std::max(1e-4, pixelsToKm(firstLengthPx));
        secondLengthKm = std::max(1e-4, pixelsToKm(secondLengthPx));
    } else {
        firstLengthKm = oldEdge.lengthKm * firstLengthPx / (firstLengthPx + secondLengthPx);
        secondLengthKm = std::max(1e-6, oldEdge.lengthKm - firstLengthKm);
    }

    if (!removeEdge(edgeId, errorMessage)) {
        return false;
    }

    int firstEdgeId = findEdge(oldEdge.u, nodeId);
    if (firstEdgeId == -1 &&
        !addEdge(oldEdge.u, nodeId, oldEdge.type, firstLengthKm, oldEdge.speedKmh,
                 firstEdgeId, errorMessage)) {
        return false;
    }

    int secondEdgeId = findEdge(nodeId, oldEdge.v);
    if (secondEdgeId == -1 &&
        !addEdge(nodeId, oldEdge.v, oldEdge.type, secondLengthKm, oldEdge.speedKmh,
                 secondEdgeId, errorMessage)) {
        return false;
    }

    newEdges = {firstEdgeId, secondEdgeId};
    return true;
}

EdgeSnapResult findEdgeSnap(const Graph& graph, Point point, double maxRadius,
                            double endpointExcludeRadius) {
    EdgeSnapResult best;
    best.distPx = maxRadius + 1.0;

    for (int edgeId : graph.edgeIds()) {
        Edge currentEdge;
        Node fromNode;
        Node toNode;
        if (!graph.getEdge(edgeId, currentEdge) ||
            !graph.getNode(currentEdge.u, fromNode) ||
            !graph.getNode(currentEdge.v, toNode)) {
            continue;
        }

        const ClosestPointResult closest = closestPointOnSegment(fromNode.pos(), toNode.pos(), point);
        if (closest.dist > maxRadius) {
            continue;
        }

        const bool nearEndpoint = distance(closest.point, fromNode.pos()) <= endpointExcludeRadius ||
                                  distance(closest.point, toNode.pos()) <= endpointExcludeRadius;
        if (nearEndpoint) {
            continue;
        }

        if (closest.dist < best.distPx) {
            best.hit = true;
            best.edgeId = edgeId;
            best.point = closest.point;
            best.lambda = closest.lambda;
            best.distPx = closest.dist;
        }
    }

    return best;
}

bool addNodeWithSnap(Graph& graph, double x, double y, AddNodeSnapResult& result,
                     std::string& errorMessage, const PlanarInsertOptions& options) {
    errorMessage.clear();
    result = AddNodeSnapResult();

    Graph workingGraph = graph;
    const Point point{x, y};
    const int existingNodeId = workingGraph.findNodeNear(point, options.mergeRadius);

    if (existingNodeId != -1) {
        result.nodeId = existingNodeId;
        result.created = false;
        return true;
    }

    if (options.autoSplit) {
        const EdgeSnapResult snap = findEdgeSnap(workingGraph, point,
                                                 options.tJunctionRadius,
                                                 options.mergeRadius);
        if (snap.hit) {
            int newNodeId = -1;
            if (!workingGraph.addNode(snap.point.x, snap.point.y, newNodeId, errorMessage)) {
                return false;
            }

            std::pair<int, int> pieces;
            if (!workingGraph.splitEdgeAt(snap.edgeId, newNodeId, pieces, false, errorMessage)) {
                return false;
            }

            result.nodeId = newNodeId;
            result.created = true;
            result.snappedToEdge = true;
            result.splitEdgeId = snap.edgeId;
            if (pieces.first != -1) {
                result.createdEdges.push_back(pieces.first);
            }
            if (pieces.second != -1) {
                result.createdEdges.push_back(pieces.second);
            }

            graph = workingGraph;
            return true;
        }
    }

    if (!workingGraph.addNode(x, y, result.nodeId, errorMessage)) {
        return false;
    }

    result.created = true;
    graph = workingGraph;
    return true;
}

bool Graph::addRoad(int a, int b, RoadType type, double lengthKm, double speedKmh,
                    double mergeRadius, AddRoadResult& result, std::string& errorMessage) {
    PlanarInsertOptions options;
    options.mergeRadius = mergeRadius;
    return insertRoadPlanar(*this, a, b, type, lengthKm, speedKmh, result, errorMessage, options);
}

bool insertRoadPlanar(Graph& graph, int a, int b, RoadType type, double lengthKm,
                      double speedKmh, AddRoadResult& result, std::string& errorMessage,
                      const PlanarInsertOptions& options) {
    errorMessage.clear();
    result = AddRoadResult();

    if (!graph.hasNode(a) || !graph.hasNode(b)) {
        errorMessage = "Điểm đầu/cuối của đường không tồn tại";
        return false;
    }
    if (a == b) {
        errorMessage = "Không thể nối một điểm với chính nó";
        return false;
    }

    double resolvedSpeed = 0.0;
    if (!resolveSpeed(type, speedKmh, resolvedSpeed, errorMessage)) {
        return false;
    }

    Node firstNode;
    Node secondNode;
    if (!readNode(graph, a, firstNode, errorMessage) ||
        !readNode(graph, b, secondNode, errorMessage)) {
        return false;
    }

    const Point firstPoint = firstNode.pos();
    const Point secondPoint = secondNode.pos();
    const double lineLengthPx = distance(firstPoint, secondPoint);
    if (lengthKm <= 0.0) {
        lengthKm = pixelsToKm(lineLengthPx);
    }
    if (!std::isfinite(lengthKm) || lengthKm <= 0.0) {
        errorMessage = "Quãng đường phải lớn hơn 0 km";
        return false;
    }
    if (graph.findEdge(a, b) != -1) {
        errorMessage = "Đã có đường nối " + firstNode.label + " - " + secondNode.label;
        return false;
    }

    // Lam tren ban sao de neu co loi thi do thi goc khong bi thay doi nua chung.
    Graph workingGraph = graph;

    if (!options.autoSplit) {
        int newEdgeId = -1;
        if (!workingGraph.addEdge(a, b, type, lengthKm, resolvedSpeed, newEdgeId, errorMessage)) {
            return false;
        }
        result.createdEdges.push_back(newEdgeId);
        graph = workingGraph;
        return true;
    }

    const double mergeRadius = std::max(EPS, options.mergeRadius);
    std::vector<SplitPoint> points;
    std::vector<std::pair<int, int>> endpointSplits;

    for (int nodeId : workingGraph.nodeIds()) {
        if (nodeId == a || nodeId == b) {
            continue;
        }

        Node currentNode;
        if (!readNode(workingGraph, nodeId, currentNode, errorMessage)) {
            return false;
        }

        double lambda = 0.0;
        if (pointOnSegmentInterior(firstPoint, secondPoint, currentNode.pos(), &lambda, EPS)) {
            SplitPoint splitPoint;
            splitPoint.lambda = lambda;
            splitPoint.nodeId = nodeId;
            splitPoint.pos = currentNode.pos();
            points.push_back(splitPoint);
        }
    }

    for (int edgeId : workingGraph.edgeIds()) {
        Edge currentEdge;
        Node fromNode;
        Node toNode;
        if (!readEdge(workingGraph, edgeId, currentEdge, errorMessage) ||
            !readNode(workingGraph, currentEdge.u, fromNode, errorMessage) ||
            !readNode(workingGraph, currentEdge.v, toNode, errorMessage)) {
            return false;
        }

        const Point pointC = fromNode.pos();
        const Point pointD = toNode.pos();
        const SegmentIntersection intersection = intersectSegments(firstPoint, secondPoint,
                                                                   pointC, pointD);

        if (intersection.relation == SegmentRelation::CollinearOverlap) {
            errorMessage = "Đường mới chồng lấn lên đường " + fromNode.label + " - " + toNode.label;
            return false;
        }

        const bool sharesEndpoint = currentEdge.u == a || currentEdge.u == b ||
                                    currentEdge.v == a || currentEdge.v == b;
        if (sharesEndpoint) {
            continue;
        }

        if (intersection.relation == SegmentRelation::Proper) {
            if (distance(intersection.point, firstPoint) <= mergeRadius) {
                endpointSplits.push_back({edgeId, a});
                continue;
            }
            if (distance(intersection.point, secondPoint) <= mergeRadius) {
                endpointSplits.push_back({edgeId, b});
                continue;
            }

            const int nearNodeId = workingGraph.findNodeNear(intersection.point, mergeRadius);
            SplitPoint splitPoint;
            if (nearNodeId != -1) {
                Node nearNode;
                if (!readNode(workingGraph, nearNodeId, nearNode, errorMessage)) {
                    return false;
                }
                splitPoint.nodeId = nearNodeId;
                splitPoint.pos = nearNode.pos();
                splitPoint.lambda = std::max(0.0, std::min(1.0,
                    projectParam(firstPoint, secondPoint, splitPoint.pos)));
            } else {
                splitPoint.nodeId = -1;
                splitPoint.pos = intersection.point;
                splitPoint.lambda = intersection.lambda;
            }
            splitPoint.crossedEdges.push_back(edgeId);
            points.push_back(splitPoint);
        } else if (intersection.relation == SegmentRelation::Touch) {
            if (pointOnSegmentInterior(pointC, pointD, firstPoint, nullptr, EPS)) {
                endpointSplits.push_back({edgeId, a});
            }
            if (pointOnSegmentInterior(pointC, pointD, secondPoint, nullptr, EPS)) {
                endpointSplits.push_back({edgeId, b});
            }
        }
    }

    std::sort(points.begin(), points.end(), compareSplitPointByPosition);

    std::vector<SplitPoint> mergedPoints;
    for (const SplitPoint& currentPoint : points) {
        bool wasMerged = false;

        for (SplitPoint& existingPoint : mergedPoints) {
            if (distance(existingPoint.pos, currentPoint.pos) > mergeRadius) {
                continue;
            }

            if (existingPoint.nodeId == -1 && currentPoint.nodeId != -1) {
                existingPoint.nodeId = currentPoint.nodeId;
                existingPoint.pos = currentPoint.pos;
                existingPoint.lambda = currentPoint.lambda;
            } else if (existingPoint.nodeId == -1 && currentPoint.nodeId == -1) {
                existingPoint.pos = (existingPoint.pos + currentPoint.pos) * 0.5;
                existingPoint.lambda = std::max(0.0, std::min(1.0,
                    projectParam(firstPoint, secondPoint, existingPoint.pos)));
            }

            existingPoint.crossedEdges.insert(existingPoint.crossedEdges.end(),
                                              currentPoint.crossedEdges.begin(),
                                              currentPoint.crossedEdges.end());
            wasMerged = true;
            break;
        }

        if (!wasMerged) {
            mergedPoints.push_back(currentPoint);
        }
    }

    for (SplitPoint& splitPoint : mergedPoints) {
        if (splitPoint.nodeId != -1) {
            continue;
        }

        const int nearNodeId = workingGraph.findNodeNear(splitPoint.pos, mergeRadius);
        if (nearNodeId != -1 && nearNodeId != a && nearNodeId != b) {
            Node nearNode;
            if (!readNode(workingGraph, nearNodeId, nearNode, errorMessage)) {
                return false;
            }
            splitPoint.nodeId = nearNodeId;
            splitPoint.pos = nearNode.pos();
            splitPoint.lambda = std::max(0.0, std::min(1.0,
                projectParam(firstPoint, secondPoint, splitPoint.pos)));
        }
    }

    std::sort(mergedPoints.begin(), mergedPoints.end(), compareSplitPointByPosition);

    std::set<int> edgesToRemove;
    for (const SplitPoint& splitPoint : mergedPoints) {
        for (int edgeId : splitPoint.crossedEdges) {
            edgesToRemove.insert(edgeId);
        }
    }
    for (const auto& endpointSplit : endpointSplits) {
        edgesToRemove.insert(endpointSplit.first);
    }

    int previousNode = a;
    for (const SplitPoint& splitPoint : mergedPoints) {
        if (splitPoint.nodeId == -1 || splitPoint.nodeId == previousNode) {
            continue;
        }

        const int existingEdgeId = workingGraph.findEdge(previousNode, splitPoint.nodeId);
        if (existingEdgeId != -1 && edgesToRemove.count(existingEdgeId) == 0) {
            Node overlapNode;
            if (!readNode(workingGraph, splitPoint.nodeId, overlapNode, errorMessage)) {
                return false;
            }
            errorMessage = "Đường mới chồng lên đường có sẵn tại " + overlapNode.label;
            return false;
        }
        previousNode = splitPoint.nodeId;
    }

    if (previousNode != -1 && previousNode != b) {
        const int existingEdgeId = workingGraph.findEdge(previousNode, b);
        if (existingEdgeId != -1 && edgesToRemove.count(existingEdgeId) == 0) {
            errorMessage = "Đường mới chồng lên đường có sẵn tại " + secondNode.label;
            return false;
        }
    }

    std::set<int> alreadySplitEdges;
    for (SplitPoint& splitPoint : mergedPoints) {
        if (splitPoint.nodeId == -1) {
            if (!workingGraph.addNode(splitPoint.pos.x, splitPoint.pos.y,
                                      workingGraph.nextIntersectionLabel(), true,
                                      splitPoint.nodeId, errorMessage)) {
                return false;
            }
            result.createdNodes.push_back(splitPoint.nodeId);
        } else if (!splitPoint.crossedEdges.empty()) {
            result.mergedNodes.push_back(splitPoint.nodeId);
        }

        for (int crossedEdgeId : splitPoint.crossedEdges) {
            if (alreadySplitEdges.count(crossedEdgeId) > 0 || !workingGraph.hasEdge(crossedEdgeId)) {
                continue;
            }

            Edge crossedEdge;
            Node crossedFrom;
            Node crossedTo;
            if (!readEdge(workingGraph, crossedEdgeId, crossedEdge, errorMessage) ||
                !readNode(workingGraph, crossedEdge.u, crossedFrom, errorMessage) ||
                !readNode(workingGraph, crossedEdge.v, crossedTo, errorMessage)) {
                return false;
            }

            if (splitPoint.nodeId == crossedEdge.u || splitPoint.nodeId == crossedEdge.v) {
                continue;
            }

            const bool recalcFromCoords = !pointOnSegmentInterior(
                crossedFrom.pos(), crossedTo.pos(), splitPoint.pos, nullptr, 0.5);
            std::pair<int, int> pieces;
            if (!workingGraph.splitEdgeAt(crossedEdgeId, splitPoint.nodeId,
                                          pieces, recalcFromCoords, errorMessage)) {
                return false;
            }

            alreadySplitEdges.insert(crossedEdgeId);
            result.removedEdges.push_back(crossedEdgeId);
            if (pieces.first != -1) result.createdEdges.push_back(pieces.first);
            if (pieces.second != -1) result.createdEdges.push_back(pieces.second);
        }
    }

    for (const auto& endpointSplit : endpointSplits) {
        const int crossedEdgeId = endpointSplit.first;
        const int endpointNodeId = endpointSplit.second;
        if (alreadySplitEdges.count(crossedEdgeId) > 0 || !workingGraph.hasEdge(crossedEdgeId)) {
            continue;
        }

        Edge crossedEdge;
        if (!readEdge(workingGraph, crossedEdgeId, crossedEdge, errorMessage)) {
            return false;
        }
        if (endpointNodeId == crossedEdge.u || endpointNodeId == crossedEdge.v) {
            continue;
        }

        std::pair<int, int> pieces;
        if (!workingGraph.splitEdgeAt(crossedEdgeId, endpointNodeId,
                                      pieces, true, errorMessage)) {
            return false;
        }

        alreadySplitEdges.insert(crossedEdgeId);
        result.removedEdges.push_back(crossedEdgeId);
        result.mergedNodes.push_back(endpointNodeId);
        if (pieces.first != -1) result.createdEdges.push_back(pieces.first);
        if (pieces.second != -1) result.createdEdges.push_back(pieces.second);
    }

    int previousSegmentNode = a;
    double previousLambda = 0.0;
    double usedLengthKm = 0.0;

    for (const SplitPoint& splitPoint : mergedPoints) {
        if (splitPoint.nodeId == previousSegmentNode || splitPoint.nodeId == b) {
            continue;
        }

        const double portion = std::max(1e-6, lengthKm *
            std::max(0.0, splitPoint.lambda - previousLambda));
        if (workingGraph.findEdge(previousSegmentNode, splitPoint.nodeId) == -1) {
            int newEdgeId = -1;
            if (!workingGraph.addEdge(previousSegmentNode, splitPoint.nodeId, type,
                                      portion, resolvedSpeed, newEdgeId, errorMessage)) {
                return false;
            }
            result.createdEdges.push_back(newEdgeId);
        }

        usedLengthKm += portion;
        previousSegmentNode = splitPoint.nodeId;
        previousLambda = splitPoint.lambda;
    }

    if (previousSegmentNode != b && workingGraph.findEdge(previousSegmentNode, b) == -1) {
        const double remainingLengthKm = std::max(1e-6, lengthKm - usedLengthKm);
        int newEdgeId = -1;
        if (!workingGraph.addEdge(previousSegmentNode, b, type, remainingLengthKm,
                                  resolvedSpeed, newEdgeId, errorMessage)) {
            return false;
        }
        result.createdEdges.push_back(newEdgeId);
    }

    graph = workingGraph;
    return true;
}

}  // namespace amb
