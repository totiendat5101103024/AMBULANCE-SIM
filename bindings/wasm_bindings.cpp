// wasm_bindings.cpp — Cổng WebAssembly cho AMBULANCE-SIM-LITE-WASM.
//
// Chỉ bind facade CoreApi (JSON string in/out). Không expose Engine cũ,
// không expose planar editing / Euler / multi-wave / Min-Cost Max-Flow.
#include <emscripten/bind.h>

#include "ambulance/core_api.hpp"

EMSCRIPTEN_BINDINGS(ambulance_core_api) {
    emscripten::class_<amb::CoreApi>("CoreApi")
        .constructor<>()
        .function("loadGraph", &amb::CoreApi::loadGraph)
        .function("graphInfo", &amb::CoreApi::graphInfo)
        .function("shortestPath", &amb::CoreApi::shortestPath)
        .function("distanceMatrix", &amb::CoreApi::distanceMatrix)
        .function("placeStationsExact", &amb::CoreApi::placeStationsExact)
        .function("runGreedyDispatch", &amb::CoreApi::runGreedyDispatch)
        .function("reset", &amb::CoreApi::reset);

    emscripten::function("backend", &amb::CoreApi::backend);
}
