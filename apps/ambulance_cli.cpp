// ambulance_cli.cpp — CLI kiểm thử facade CoreApi (native).
//
// Ví dụ:
//   ./ambulance_cli
//   ./ambulance_cli --graph web/data/hcmue_schematic_10nodes.json --k 2
//   ./ambulance_cli --graph ... --duongDi 0 9
//   ./ambulance_cli --json-dir tepDauRa
#include <cstdio>
#include <cstdlib>
#include <fstream>
#include <iostream>
#include <sstream>
#include <string>
#include <vector>

#include "ambulance/core_api.hpp"
#include <nlohmann/json.hpp>

using namespace std;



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

void ghiTep(const string& thuMuc, const string& layTen, const string& noiDung) {
    if (thuMuc.empty()) {
        return;
    }
    const string duongDi = thuMuc + "/" + layTen;
    ofstream tepDauRa(duongDi, ios::binary);
    if (!tepDauRa) {
        fprintf(stderr, "Không ghi được %s\n", duongDi.c_str());
        return;
    }
    tepDauRa << noiDung << "\n";
}

bool docToanBoTep(const string& duongDi, string& noiDung) {
    ifstream in(duongDi, ios::binary);
    if (!in) {
        return false;
    }
    ostringstream boDem;
    boDem << in.rdbuf();
    noiDung = boDem.str();
    return true;
}

// Dung ket qua K-Center cua C++ de tao payload dieu phoi.
string taoDuLieuDieuPhoi(const string& jsonDatTram, int maDinhTaiNan,
                         int tongSoBenhNhan) {
    using Json = nlohmann::ordered_json;

    Json ketQuaDatTram = Json::parse(jsonDatTram, nullptr, false);
    if (ketQuaDatTram.is_discarded() || !ketQuaDatTram.is_object()) {
        return "{\"stations\":[],\"accidents\":[]}";
    }

    Json duLieu;
    duLieu["stations"] = Json::array();
    if (ketQuaDatTram.contains("stationNodeIds") &&
        ketQuaDatTram["stationNodeIds"].is_array()) {
        for (const Json& id : ketQuaDatTram["stationNodeIds"]) {
            Json tram;
            tram["nodeId"] = id;
            tram["capacity"] = 2;
            tram["available"] = 2;
            duLieu["stations"].push_back(tram);
        }
    }

    duLieu["accidents"] = Json::array();
    Json taiNan;
    taiNan["nodeId"] = maDinhTaiNan;
    taiNan["totalPatients"] = tongSoBenhNhan;
    duLieu["accidents"].push_back(taiNan);
    return duLieu.dump();
}

int main(int argc, char** argv) {
    string thuMucJson;
    string duongDanDoThi;
    int k = 2;
    int dinhNguonDuongDi = -1;
    int dinhDichDuongDi = -1;

    for (int i = 1; i < argc; ++i) {
        const string thamSo = argv[i];
        if (thamSo == "--json-dir" && i + 1 < argc) {
            thuMucJson = argv[++i];
        } else if (thamSo == "--graph" && i + 1 < argc) {
            duongDanDoThi = argv[++i];
        } else if (thamSo == "--k" && i + 1 < argc) {
            k = atoi(argv[++i]);
        } else if (thamSo == "--path" && i + 2 < argc) {
            dinhNguonDuongDi = atoi(argv[++i]);
            dinhDichDuongDi = atoi(argv[++i]);
        }
    }

    string duLieuDoThi = kDemoGraph;
    if (!duongDanDoThi.empty() && !docToanBoTep(duongDanDoThi, duLieuDoThi)) {
        fprintf(stderr, "Không đọc được graph: %s\n", duongDanDoThi.c_str());
        return 1;
    }

    CoreApi apiLoi;
    const string ketQuaNapDoThi = apiLoi.napDoThi(duLieuDoThi);
    printf("%s\n", ketQuaNapDoThi.c_str());
    ghiTep(thuMucJson, "01_loadGraph.json", ketQuaNapDoThi);
    if (ketQuaNapDoThi.find("\"ok\":true") == string::npos) {
        return 1;
    }

    const string thongTin = apiLoi.thongTinDoThi();
    printf("%s\n", thongTin.c_str());
    ghiTep(thuMucJson, "02_graphInfo.json", thongTin);

    const string ketQuaDatTram = apiLoi.datTramChinhXac(k);
    printf("%s\n", ketQuaDatTram.c_str());
    ghiTep(thuMucJson, "03_placeStationsExact.json", ketQuaDatTram);

    if (dinhNguonDuongDi >= 0 && dinhDichDuongDi >= 0) {
        const string duongDi = apiLoi.timDuongDiNganNhat(dinhNguonDuongDi, dinhDichDuongDi);
        printf("%s\n", duongDi.c_str());
        ghiTep(thuMucJson, "04_shortestPath.json", duongDi);
    }

    const string maTran = apiLoi.maTranKhoangCach();
    ghiTep(thuMucJson, "05_distanceMatrix.json", maTran);

    if (ketQuaDatTram.find("\"ok\":true") != string::npos) {
        // Chọn node không phải trạm để đặt tai nạn mẫu.
        using Json = nlohmann::ordered_json;
        Json daPhanTich = Json::parse(ketQuaDatTram, nullptr, false);
        int maDinhTaiNan = 2;
        if (!daPhanTich.is_discarded() && daPhanTich.is_object()) {
            vector<int> danhSachTram;
            if (daPhanTich.contains("stationNodeIds") &&
                daPhanTich["stationNodeIds"].is_array()) {
                for (const Json& id : daPhanTich["stationNodeIds"]) {
                    if (id.is_number_integer()) {
                        danhSachTram.push_back(id.get<int>());
                    }
                }
            }

            for (int phuongAn = 0; phuongAn < 100; ++phuongAn) {
                bool laTram = false;
                for (int tram : danhSachTram) {
                    if (tram == phuongAn) {
                        laTram = true;
                        break;
                    }
                }
                if (!laTram) {
                    maDinhTaiNan = phuongAn;
                    break;
                }
            }
        }

        const string duLieuDieuPhoi = taoDuLieuDieuPhoi(ketQuaDatTram, maDinhTaiNan, 3);
        const string ketQuaDieuPhoi = apiLoi.chayDieuPhoiThamLam(duLieuDieuPhoi);
        printf("%s\n", ketQuaDieuPhoi.c_str());
        ghiTep(thuMucJson, "06_runGreedyDispatch.json", ketQuaDieuPhoi);
    }

    printf("Backend: %s\n", CoreApi::layNenTang().c_str());
    return 0;
}
