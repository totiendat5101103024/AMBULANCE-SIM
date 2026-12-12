#pragma once

#include <cstdlib>
#include <iostream>
#include <string>

#include "ambulance/graph.hpp"
#include "ambulance/stations.hpp"

inline int addTestNode(amb::Graph& graph, double x, double y) {
    int nodeId = -1;
    if (!graph.addNode(x, y, nodeId)) {
        std::cerr << "Test setup failed: addNode" << std::endl;
        std::abort();
    }
    return nodeId;
}

inline int addTestEdge(amb::Graph& graph, int from, int to, amb::RoadType type,
                       double lengthKm = 0.0, double speedKmh = 0.0) {
    int edgeId = -1;
    if (!graph.addEdge(from, to, type, lengthKm, speedKmh, edgeId)) {
        std::cerr << "Test setup failed: addEdge" << std::endl;
        std::abort();
    }
    return edgeId;
}

inline amb::AddRoadResult addTestRoad(amb::Graph& graph, int from, int to,
                                      amb::RoadType type, double lengthKm = 0.0,
                                      double speedKmh = 0.0,
                                      double mergeRadius = amb::MERGE_RADIUS) {
    amb::AddRoadResult result;
    if (!graph.addRoad(from, to, type, lengthKm, speedKmh, mergeRadius, result)) {
        std::cerr << "Test setup failed: addRoad" << std::endl;
        std::abort();
    }
    return result;
}

inline amb::Node testNode(const amb::Graph& graph, int nodeId) {
    amb::Node result;
    if (!graph.getNode(nodeId, result)) {
        std::cerr << "Test setup failed: node does not exist" << std::endl;
        std::abort();
    }
    return result;
}

inline amb::Edge testEdge(const amb::Graph& graph, int edgeId) {
    amb::Edge result;
    if (!graph.getEdge(edgeId, result)) {
        std::cerr << "Test setup failed: edge does not exist" << std::endl;
        std::abort();
    }
    return result;
}

inline void removeTestNode(amb::Graph& graph, int nodeId) {
    if (!graph.removeNode(nodeId)) {
        std::cerr << "Test setup failed: removeNode" << std::endl;
        std::abort();
    }
}

inline void removeTestEdge(amb::Graph& graph, int edgeId) {
    if (!graph.removeEdge(edgeId)) {
        std::cerr << "Test setup failed: removeEdge" << std::endl;
        std::abort();
    }
}

inline void addTestStation(amb::StationRegistry& stations, const amb::Graph& graph,
                           int nodeId, int vehicles) {
    if (!stations.addStation(graph, nodeId, vehicles)) {
        std::cerr << "Test setup failed: addStation" << std::endl;
        std::abort();
    }
}
