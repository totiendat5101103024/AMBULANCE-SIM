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
        .function("loadGraph", &CoreApi::napDoThi)
        .function("graphInfo", &CoreApi::thongTinDoThi)
        .function("shortestPath", &CoreApi::timDuongDiNganNhat)
        .function("distanceMatrix", &CoreApi::maTranKhoangCach)
        .function("placeStationsExact", &CoreApi::datTramChinhXac)
        .function("runGreedyDispatch", &CoreApi::chayDieuPhoiThamLam)
        .function("reset", &CoreApi::datLai);

    emscripten::function("backend", &CoreApi::layNenTang);
}
