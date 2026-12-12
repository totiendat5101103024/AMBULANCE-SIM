#pragma once

#include <cstdlib>
#include <iostream>
#include <string>

#include "ambulance/graph.hpp"
#include "ambulance/stations.hpp"

inline int addTestNode(amb::Graph& graph, double x, double y) {
    int nodeId = -1;
    std::string errorMessage;
    if (!graph.addNode(x, y, nodeId, errorMessage)) {
        std::cerr << "Test setup failed while adding node: " << errorMessage << std::endl;
        std::abort();
    }
    return nodeId;
}

inline int addTestEdge(amb::Graph& graph, int from, int to, amb::RoadType type,
                       double lengthKm = 0.0, double speedKmh = 0.0) {
    int edgeId = -1;
    std::string errorMessage;
    if (!graph.addEdge(from, to, type, lengthKm, speedKmh, edgeId, errorMessage)) {
        std::cerr << "Test setup failed while adding edge: " << errorMessage << std::endl;
        std::abort();
    }
    return edgeId;
}

inline amb::AddRoadResult addTestRoad(amb::Graph& graph, int from, int to,
                                      amb::RoadType type, double lengthKm = 0.0,
                                      double speedKmh = 0.0,
                                      double mergeRadius = amb::MERGE_RADIUS) {
    amb::AddRoadResult result;
    std::string errorMessage;
    if (!graph.addRoad(from, to, type, lengthKm, speedKmh, mergeRadius,
                       result, errorMessage)) {
        std::cerr << "Test setup failed while adding road: " << errorMessage << std::endl;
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
    std::string errorMessage;
    if (!graph.removeNode(nodeId, errorMessage)) {
        std::cerr << "Test setup failed while removing node: " << errorMessage << std::endl;
        std::abort();
    }
}

inline void removeTestEdge(amb::Graph& graph, int edgeId) {
    std::string errorMessage;
    if (!graph.removeEdge(edgeId, errorMessage)) {
        std::cerr << "Test setup failed while removing edge: " << errorMessage << std::endl;
        std::abort();
    }
}

inline void addTestStation(amb::StationRegistry& stations, const amb::Graph& graph,
                           int nodeId, int vehicles) {
    std::string errorMessage;
    if (!stations.addStation(graph, nodeId, vehicles, errorMessage)) {
        std::cerr << "Test setup failed while adding station: " << errorMessage << std::endl;
        std::abort();
    }
}
