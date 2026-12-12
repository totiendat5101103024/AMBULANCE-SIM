// wasm_bindings.cpp — Cổng WebAssembly cho AMBULANCE-SIM-LITE-WASM.
//
// Chỉ bind facade CoreApi (JSON string in/out). Không expose Engine cũ,
// không expose planar editing hoặc điều phối nhiều đợt.
#include <emscripten/bind.h>

#include "ambulance/core_api.hpp"

using namespace std;

EMSCRIPTEN_BINDINGS(ambulance_core_api) {
    emscripten::class_<CoreApi>("CoreApi")
        .constructor<>()
        .function("loadGraph", &CoreApi::loadGraph)
        .function("graphInfo", &CoreApi::graphInfo)
        .function("shortestPath", &CoreApi::shortestPath)
        .function("distanceMatrix", &CoreApi::distanceMatrix)
        .function("placeStationsExact", &CoreApi::placeStationsExact)
        .function("runGreedyDispatch", &CoreApi::runGreedyDispatch)
        .function("reset", &CoreApi::reset);

    emscripten::function("backend", &CoreApi::backend);
}
