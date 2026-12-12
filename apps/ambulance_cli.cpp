// ambulance_cli.cpp — CLI kiểm thử facade CoreApi (native).
//
// Ví dụ:
//   ./ambulance_cli
//   ./ambulance_cli --graph web/data/hcmue_schematic_10nodes.json --k 2
//   ./ambulance_cli --graph ... --path 0 9
//   ./ambulance_cli --json-dir out
#include <cstdio>
#include <fstream>
#include <iostream>
#include <sstream>
#include <string>
#include <vector>

#include "ambulance/core_api.hpp"
#include "ambulance/json_reader.hpp"
#include "ambulance/json_writer.hpp"

using namespace amb;

namespace {

const char* kDemoGraph = R"JSON({
  "nodes": [
    {"id": 0, "x": 0,   "y": 0,   "label": "A"},
    {"id": 1, "x": 100, "y": 0,   "label": "B"},
    {"id": 2, "x": 200, "y": 0,   "label": "C"},
    {"id": 3, "x": 0,   "y": 100, "label": "D"},
    {"id": 4, "x": 100, "y": 100, "label": "E"},
    {"id": 5, "x": 200, "y": 100, "label": "F"}
  ],
  "edges": [
    {"id": 10, "u": 0, "v": 1, "lengthKm": 1.0, "timeMin": 2.0, "roadType": "main"},
    {"id": 11, "u": 1, "v": 2, "lengthKm": 1.0, "timeMin": 2.0, "roadType": "main"},
    {"id": 12, "u": 3, "v": 4, "lengthKm": 1.0, "timeMin": 2.5, "roadType": "local"},
    {"id": 13, "u": 4, "v": 5, "lengthKm": 1.0, "timeMin": 2.5, "roadType": "local"},
    {"id": 14, "u": 0, "v": 3, "lengthKm": 1.0, "timeMin": 2.0, "roadType": "main"},
    {"id": 15, "u": 1, "v": 4, "lengthKm": 1.0, "timeMin": 2.0, "roadType": "main"},
    {"id": 16, "u": 2, "v": 5, "lengthKm": 1.0, "timeMin": 2.0, "roadType": "main"}
  ]
})JSON";

void writeFile(const std::string& dir, const std::string& name, const std::string& content) {
    if (dir.empty()) return;
    const std::string path = dir + "/" + name;
    std::ofstream out(path, std::ios::binary);
    if (!out) {
        std::fprintf(stderr, "Không ghi được %s\n", path.c_str());
        return;
    }
    out << content << "\n";
}

bool readWholeFile(const std::string& path, std::string& content) {
    std::ifstream in(path, std::ios::binary);
    if (!in) return false;
    std::ostringstream buffer;
    buffer << in.rdbuf();
    content = buffer.str();
    return true;
}

// Dùng chính kết quả K-Center của C++ để tạo payload dispatch.
std::string buildDispatchPayload(const std::string& placementJson, int accidentNode,
                                 int patients) {
    JsonValue placement;
    std::string parseError;
    if (!parseJson(placementJson, placement, parseError)) {
        return "{\"stations\":[],\"accidents\":[]}";
    }

    JsonWriter writer;
    writer.beginObject();
    writer.key("stations").beginArray();
    const JsonValue* stationNodeIds = placement.find("stationNodeIds");
    if (stationNodeIds != nullptr && stationNodeIds->isArray()) {
        for (int i = 0; i < stationNodeIds->size(); ++i) {
            const JsonValue* id = stationNodeIds->at(i);
            if (id == nullptr) continue;
            writer.beginObject();
            writer.field("nodeId", id->asNumber());
            writer.field("capacity", 2);
            writer.field("available", 2);
            writer.endObject();
        }
    }
    writer.endArray();
    writer.key("accidents").beginArray();
    writer.beginObject();
    writer.field("nodeId", accidentNode);
    writer.field("totalPatients", patients);
    writer.endObject();
    writer.endArray();
    writer.endObject();
    return writer.str();
}

}  // namespace

int main(int argc, char** argv) {
    std::string jsonDir;
    std::string graphPath;
    int k = 2;
    int pathSource = -1;
    int pathTarget = -1;

    for (int i = 1; i < argc; ++i) {
        const std::string arg = argv[i];
        if (arg == "--json-dir" && i + 1 < argc) {
            jsonDir = argv[++i];
        } else if (arg == "--graph" && i + 1 < argc) {
            graphPath = argv[++i];
        } else if (arg == "--k" && i + 1 < argc) {
            k = std::atoi(argv[++i]);
        } else if (arg == "--path" && i + 2 < argc) {
            pathSource = std::atoi(argv[++i]);
            pathTarget = std::atoi(argv[++i]);
        }
    }

    std::string graphPayload = kDemoGraph;
    if (!graphPath.empty() && !readWholeFile(graphPath, graphPayload)) {
        std::fprintf(stderr, "Không đọc được graph: %s\n", graphPath.c_str());
        return 1;
    }

    CoreApi api;
    const std::string loaded = api.loadGraph(graphPayload);
    std::printf("%s\n", loaded.c_str());
    writeFile(jsonDir, "01_loadGraph.json", loaded);
    if (loaded.find("\"ok\":true") == std::string::npos) return 1;

    const std::string info = api.graphInfo();
    std::printf("%s\n", info.c_str());
    writeFile(jsonDir, "02_graphInfo.json", info);

    const std::string placement = api.placeStationsExact(k);
    std::printf("%s\n", placement.c_str());
    writeFile(jsonDir, "03_placeStationsExact.json", placement);

    if (pathSource >= 0 && pathTarget >= 0) {
        const std::string path = api.shortestPath(pathSource, pathTarget);
        std::printf("%s\n", path.c_str());
        writeFile(jsonDir, "04_shortestPath.json", path);
    }

    const std::string matrix = api.distanceMatrix();
    writeFile(jsonDir, "05_distanceMatrix.json", matrix);

    if (placement.find("\"ok\":true") != std::string::npos) {
        // Chọn node không phải trạm để đặt tai nạn mẫu.
        JsonValue parsed;
        std::string parseError;
        int accidentNode = 2;
        if (parseJson(placement, parsed, parseError)) {
            std::vector<int> stations;
            const JsonValue* parsedStationNodeIds = parsed.find("stationNodeIds");
            if (parsedStationNodeIds != nullptr && parsedStationNodeIds->isArray()) {
                for (int i = 0; i < parsedStationNodeIds->size(); ++i) {
                    if (parsedStationNodeIds->at(i) != nullptr) {
                        stations.push_back(parsedStationNodeIds->at(i)->asNumber());
                    }
                }
            }
            for (int candidate = 0; candidate < 100; ++candidate) {
                bool isStation = false;
                for (int station : stations) {
                    if (station == candidate) isStation = true;
                }
                if (!isStation) {
                    accidentNode = candidate;
                    break;
                }
            }
        }

        const std::string dispatchPayload = buildDispatchPayload(placement, accidentNode, 3);
        const std::string dispatchResult = api.runGreedyDispatch(dispatchPayload);
        std::printf("%s\n", dispatchResult.c_str());
        writeFile(jsonDir, "06_runGreedyDispatch.json", dispatchResult);
    }

    std::printf("Backend: %s\n", CoreApi::backend().c_str());
    return 0;
}
