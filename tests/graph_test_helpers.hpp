#pragma once

#include <cstdlib>
#include <iostream>
#include <string>

#include "ambulance/graph.hpp"
#include "ambulance/stations.hpp"

using namespace std;

inline int addTestNode(Graph& graph, double x, double y) {
    int nodeId = -1;
    if (!graph.addNode(x, y, nodeId)) {
        cerr << "Test setup failed: addNode" << endl;
        abort();
    }
    return nodeId;
}

inline int addTestEdge(Graph& graph, int from, int to, RoadType type,
                       double lengthKm = 0.0, double speedKmh = 0.0) {
    int edgeId = -1;
    if (!graph.addEdge(from, to, type, lengthKm, speedKmh, edgeId)) {
        cerr << "Test setup failed: addEdge" << endl;
        abort();
    }
    return edgeId;
}

inline AddRoadResult addTestRoad(Graph& graph, int from, int to,
                                      RoadType type, double lengthKm = 0.0,
                                      double speedKmh = 0.0,
                                      double mergeRadius = MERGE_RADIUS) {
    AddRoadResult result;
    if (!graph.addRoad(from, to, type, lengthKm, speedKmh, mergeRadius, result)) {
        cerr << "Test setup failed: addRoad" << endl;
        abort();
    }
    return result;
}

inline Node testNode(const Graph& graph, int nodeId) {
    Node result;
    if (!graph.getNode(nodeId, result)) {
        cerr << "Test setup failed: node does not exist" << endl;
        abort();
    }
    return result;
}

inline Edge testEdge(const Graph& graph, int edgeId) {
    Edge result;
    if (!graph.getEdge(edgeId, result)) {
        cerr << "Test setup failed: edge does not exist" << endl;
        abort();
    }
    return result;
}

inline void removeTestNode(Graph& graph, int nodeId) {
    if (!graph.removeNode(nodeId)) {
        cerr << "Test setup failed: removeNode" << endl;
        abort();
    }
}

inline void removeTestEdge(Graph& graph, int edgeId) {
    if (!graph.removeEdge(edgeId)) {
        cerr << "Test setup failed: removeEdge" << endl;
        abort();
    }
}

inline void addTestStation(StationRegistry& stations, const Graph& graph,
                           int nodeId, int vehicles) {
    if (!stations.addStation(graph, nodeId, vehicles)) {
        cerr << "Test setup failed: addStation" << endl;
        abort();
    }
}
