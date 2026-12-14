cmake_minimum_required(VERSION 3.16)
project(AmbulanceDispatchSim LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_CXX_EXTENSIONS OFF)
set(CMAKE_EXPORT_COMPILE_COMMANDS ON)  # cho IntelliSense / clangd

# JSON dùng thư viện header-only nlohmann/json.
find_package(nlohmann_json 3.9.0 REQUIRED)

if(NOT CMAKE_BUILD_TYPE AND NOT CMAKE_CONFIGURATION_TYPES)
  set(CMAKE_BUILD_TYPE Debug CACHE STRING "Build type" FORCE)
endif()

# ---------------- Lõi C++ (không phụ thuộc Web) ----------------
add_library(ambulance_core STATIC
  src/road_type.cpp
  src/geometry.cpp
  src/graph.cpp
  src/shortest_path.cpp
  src/station_placement.cpp
  src/stations.cpp
  src/dispatch.cpp
  src/core_api.cpp
)
target_include_directories(ambulance_core PUBLIC ${CMAKE_CURRENT_SOURCE_DIR}/include)
target_link_libraries(ambulance_core PUBLIC nlohmann_json::nlohmann_json)

# Luật dự án: 0 warning (cảnh báo = lỗi)
if(MSVC)
  target_compile_options(ambulance_core PUBLIC /W4 /WX /utf-8 /permissive-)
else()
  target_compile_options(ambulance_core PUBLIC -Wall -Wextra -Wpedantic -Wshadow -Werror)
endif()

# ---------------- Bản WebAssembly (chỉ khi build bằng emcmake) ----------------
if(EMSCRIPTEN)
  add_executable(ambulance_wasm bindings/wasm_bindings.cpp)
  target_link_libraries(ambulance_wasm PRIVATE ambulance_core)
  target_link_options(ambulance_wasm PRIVATE
    -lembind
    -sMODULARIZE=1
    -sEXPORT_ES6=1
    -sEXPORT_NAME=createAmbulanceModule
    -sALLOW_MEMORY_GROWTH=1
    -sENVIRONMENT=web,worker,node)
  set_target_properties(ambulance_wasm PROPERTIES
    OUTPUT_NAME "ambulance"
    SUFFIX ".js"
    RUNTIME_OUTPUT_DIRECTORY ${CMAKE_CURRENT_SOURCE_DIR}/web/wasm)
  return()  # không build test/CLI khi dùng Emscripten
endif()

# ---------------- Chương trình dòng lệnh ----------------
add_executable(ambulance_cli apps/ambulance_cli.cpp)
target_link_libraries(ambulance_cli PRIVATE ambulance_core)

# ---------------- Test gate từng phase ----------------
enable_testing()
set(AMB_TESTS
  test_phase1_graph
  test_phase3_paths_stations
  test_phase4_dispatch
  test_core_api
)
foreach(t IN LISTS AMB_TESTS)
  add_executable(${t} tests/${t}.cpp)
  target_link_libraries(${t} PRIVATE ambulance_core)
  add_test(NAME ${t} COMMAND ${t})
endforeach()
