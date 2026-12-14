#include "ambulance/core_api.hpp"

#include <algorithm>
#include <cmath>
#include <limits>
#include <set>
#include <utility>

#include <nlohmann/json.hpp>

#include "ambulance/dispatch.hpp"
#include "ambulance/road_type.hpp"
#include "ambulance/shortest_path.hpp"
#include "ambulance/station_placement.hpp"
#include "ambulance/stations.hpp"

using namespace std;

using Json = nlohmann::ordered_json;

struct DuLieuTramDauVao {
    int maDinhDuLieu = -1;
    int sucChua = 0;
    int xeSanSang = 0;
};

bool soSanhTramTheoMaDinhDuLieu(const DuLieuTramDauVao& benTrai,
                                const DuLieuTramDauVao& benPhai) {
    return benTrai.maDinhDuLieu < benPhai.maDinhDuLieu;
}

bool docSoNguyen(const Json& giaTri, int& result) {
    if (!giaTri.is_number()) {
        return false;
    }

    const double soThuTu = giaTri.get<double>();
    if (!isfinite(soThuTu) || floor(soThuTu) != soThuTu) {
        return false;
    }
    if (soThuTu < numeric_limits<int>::min() ||
        soThuTu > numeric_limits<int>::max()) {
        return false;
    }

    result = giaTri.get<int>();
    return true;
}

bool docSo(const Json& giaTri, double& result) {
    if (!giaTri.is_number()) {
        return false;
    }

    const double soThuTu = giaTri.get<double>();
    if (!isfinite(soThuTu)) {
        return false;
    }

    result = soThuTu;
    return true;
}

string moTaChiSo(const char* moTa, int chiSo) {
    const string result = string(moTa) + "[" + to_string(chiSo) + "]";
    return result;
}

string CoreApi::layNenTang() {
    Json ketQua;
    ketQua["ok"] = true;
    ketQua["backend"] = "wasm-cpp";
    const string result = ketQua.dump();
    return result;
}

string CoreApi::loiTaiViTri(const string& viTri) const {
    Json ketQua;
    ketQua["ok"] = false;
    ketQua["error"] = viTri;
    const string result = ketQua.dump();
    return result;
}

bool CoreApi::yeuCauDoThiDaNap() const {
    return daNap_;
}

bool CoreApi::doiSangMaDinhNoiBo(int maDinhDuLieu, int& maDinhNoiBo) const {
    const map<int, int>::const_iterator viTri =
        maDinhDuLieuSangNoiBo_.find(maDinhDuLieu);
    if (viTri == maDinhDuLieuSangNoiBo_.end()) {
        return false;
    }

    maDinhNoiBo = viTri->second;
    return true;
}

int CoreApi::doiSangMaDinhDuLieu(int maDinhNoiBo) const {
    const int soLuong = maDinhNoiBoSangDuLieu_.size();
    if (maDinhNoiBo < 0 || maDinhNoiBo >= soLuong) {
        return maDinhNoiBo;
    }

    const int result = maDinhNoiBoSangDuLieu_[maDinhNoiBo];
    return result;
}

int CoreApi::doiSangMaCanhDuLieu(int maCanhNoiBo) const {
    const int soLuong = maCanhNoiBoSangDuLieu_.size();
    if (maCanhNoiBo < 0 || maCanhNoiBo >= soLuong) {
        return maCanhNoiBo;
    }

    const int result = maCanhNoiBoSangDuLieu_[maCanhNoiBo];
    return result;
}

string CoreApi::napDoThi(const string& duLieuJson) {
    Json doiTuongGoc = Json::parse(duLieuJson, nullptr, false);
    if (doiTuongGoc.is_discarded()) {
        return loiTaiViTri("loadGraph/json");
    }
    if (!doiTuongGoc.is_object()) {
        return loiTaiViTri("loadGraph/root");
    }
    if (!doiTuongGoc.contains("nodes") || !doiTuongGoc["nodes"].is_array()) {
        return loiTaiViTri("loadGraph/nodes");
    }
    if (!doiTuongGoc.contains("edges") || !doiTuongGoc["edges"].is_array()) {
        return loiTaiViTri("loadGraph/edges");
    }

    const Json& danhSachDinh = doiTuongGoc["nodes"];
    const Json& danhSachCanh = doiTuongGoc["edges"];
    if (danhSachDinh.empty()) {
        return loiTaiViTri("loadGraph/empty");
    }

    // Nap do thi moi. Neu loi giua chung, datLai xoa trang thai dang nap.
    doThi_.xoaDuLieu();
    daNap_ = false;
    maDinhDuLieuSangNoiBo_.clear();
    maDinhNoiBoSangDuLieu_.clear();
    maCanhNoiBoSangDuLieu_.clear();

    const int soLuongDinh = danhSachDinh.size();
    for (int i = 0; i < soLuongDinh; ++i) {
        const Json& dinh = danhSachDinh[i];
        if (!dinh.is_object()) {
            doThi_.xoaDuLieu();
            return loiTaiViTri(moTaChiSo("loadGraph/nodes", i));
        }

        int maDinhDuLieu = 0;
        if (!dinh.contains("id") || !docSoNguyen(dinh["id"], maDinhDuLieu)) {
            doThi_.xoaDuLieu();
            return loiTaiViTri(moTaChiSo("loadGraph/nodes", i) + "/id");
        }
        if (maDinhDuLieuSangNoiBo_.count(maDinhDuLieu) != 0) {
            doThi_.xoaDuLieu();
            return loiTaiViTri("loadGraph/duplicate-node-id");
        }

        double x = 0.0;
        double y = 0.0;
        if (!dinh.contains("x") || !docSo(dinh["x"], x) ||
            !dinh.contains("y") || !docSo(dinh["y"], y)) {
            doThi_.xoaDuLieu();
            return loiTaiViTri(moTaChiSo("loadGraph/nodes", i) + "/position");
        }

        string nhan = "N" + to_string(maDinhDuLieu);
        if (dinh.contains("label") && dinh["label"].is_string()) {
            nhan = dinh["label"].get<string>();
        }

        bool laGiaoLo = false;
        if (dinh.contains("isIntersection") && dinh["isIntersection"].is_boolean()) {
            laGiaoLo = dinh["isIntersection"].get<bool>();
        }

        int maDinhNoiBo = -1;
        if (!doThi_.themDinh(x, y, nhan, laGiaoLo, maDinhNoiBo)) {
            doThi_.xoaDuLieu();
            return loiTaiViTri(moTaChiSo("loadGraph/nodes", i) + "/addNode");
        }

        maDinhDuLieuSangNoiBo_[maDinhDuLieu] = maDinhNoiBo;
        maDinhNoiBoSangDuLieu_.push_back(maDinhDuLieu);
    }

    set<int> cacMaCanhDaGap;
    const int soLuongCanh = danhSachCanh.size();
    for (int i = 0; i < soLuongCanh; ++i) {
        const Json& canh = danhSachCanh[i];
        if (!canh.is_object()) {
            doThi_.xoaDuLieu();
            return loiTaiViTri(moTaChiSo("loadGraph/edges", i));
        }

        int maCanhDuLieu = 0;
        if (!canh.contains("id") || !docSoNguyen(canh["id"], maCanhDuLieu)) {
            doThi_.xoaDuLieu();
            return loiTaiViTri(moTaChiSo("loadGraph/edges", i) + "/id");
        }
        if (!cacMaCanhDaGap.insert(maCanhDuLieu).second) {
            doThi_.xoaDuLieu();
            return loiTaiViTri("loadGraph/duplicate-edge-id");
        }

        int uDuLieu = 0;
        int vDuLieu = 0;
        if (!canh.contains("u") || !docSoNguyen(canh["u"], uDuLieu) ||
            !canh.contains("v") || !docSoNguyen(canh["v"], vDuLieu)) {
            doThi_.xoaDuLieu();
            return loiTaiViTri(moTaChiSo("loadGraph/edges", i) + "/endpoints");
        }

        int uNoiBo = -1;
        int vNoiBo = -1;
        if (!doiSangMaDinhNoiBo(uDuLieu, uNoiBo) ||
            !doiSangMaDinhNoiBo(vDuLieu, vNoiBo)) {
            doThi_.xoaDuLieu();
            return loiTaiViTri(moTaChiSo("loadGraph/edges", i) + "/node-reference");
        }

        double lengthKm = 0.0;
        if (!canh.contains("lengthKm") ||
            !docSo(canh["lengthKm"], lengthKm) || lengthKm <= 0.0) {
            doThi_.xoaDuLieu();
            return loiTaiViTri(moTaChiSo("loadGraph/edges", i) + "/lengthKm");
        }

        LoaiDuong loai = LoaiDuong::DuongNoiBo;
        if (canh.contains("roadType") && canh["roadType"].is_string()) {
            LoaiDuong loaiDaDoc = LoaiDuong::DuongNoiBo;
            const string tenLoai = canh["roadType"].get<string>();
            if (!docLoaiDuongTuChuoi(tenLoai, loaiDaDoc)) {
                doThi_.xoaDuLieu();
                return loiTaiViTri(moTaChiSo("loadGraph/edges", i) + "/roadType");
            }
            loai = loaiDaDoc;
        }

        int maCanhNoiBo = -1;
        bool daThem = false;
        if (canh.contains("timeMin")) {
            double thoiGianPhut = 0.0;
            if (!docSo(canh["timeMin"], thoiGianPhut) || thoiGianPhut <= 0.0) {
                doThi_.xoaDuLieu();
                return loiTaiViTri(moTaChiSo("loadGraph/edges", i) + "/timeMin");
            }
            daThem = doThi_.themCanhCoThoiGian(
                uNoiBo, vNoiBo, loai, lengthKm, thoiGianPhut, maCanhNoiBo);
        } else {
            double speedKmh = 0.0;
            if (canh.contains("speedKmh")) {
                if (!docSo(canh["speedKmh"], speedKmh) || speedKmh <= 0.0) {
                    doThi_.xoaDuLieu();
                    return loiTaiViTri(moTaChiSo("loadGraph/edges", i) + "/speedKmh");
                }
            }
            daThem = doThi_.themCanh(
                uNoiBo, vNoiBo, loai, lengthKm, speedKmh, maCanhNoiBo);
        }

        if (!daThem) {
            doThi_.xoaDuLieu();
            return loiTaiViTri(moTaChiSo("loadGraph/edges", i) + "/addEdge");
        }

        maCanhNoiBoSangDuLieu_.push_back(maCanhDuLieu);
    }

    daNap_ = true;

    Json ketQua;
    ketQua["ok"] = true;
    ketQua["nodeCount"] = doThi_.soLuongDinh();
    ketQua["edgeCount"] = doThi_.soLuongCanh();
    ketQua["nodeIds"] = maDinhNoiBoSangDuLieu_;
    ketQua["edgeIds"] = maCanhNoiBoSangDuLieu_;
    const string result = ketQua.dump();
    return result;
}

string CoreApi::thongTinDoThi() const {
    Json ketQua;
    ketQua["ok"] = true;
    ketQua["backend"] = "wasm-cpp";
    ketQua["loaded"] = daNap_;
    ketQua["nodeCount"] = doThi_.soLuongDinh();
    ketQua["edgeCount"] = doThi_.soLuongCanh();
    ketQua["nodeIds"] = maDinhNoiBoSangDuLieu_;
    ketQua["edgeIds"] = maCanhNoiBoSangDuLieu_;
    const string result = ketQua.dump();
    return result;
}

string CoreApi::timDuongDiNganNhat(int maDinhNguonDuLieu, int maDinhDichDuLieu) const {
    if (!yeuCauDoThiDaNap()) {
        return loiTaiViTri("graph/not-loaded");
    }

    int maDinhNguonNoiBo = -1;
    int maDinhDichNoiBo = -1;
    if (!doiSangMaDinhNoiBo(maDinhNguonDuLieu, maDinhNguonNoiBo)) {
        return loiTaiViTri("shortestPath/source");
    }
    if (!doiSangMaDinhNoiBo(maDinhDichDuLieu, maDinhDichNoiBo)) {
        return loiTaiViTri("shortestPath/target");
    }

    KetQuaDuongDi duongDi;
    if (!timDuongDiNganNhatTrenDoThi(doThi_, maDinhNguonNoiBo,
                                     maDinhDichNoiBo, duongDi)) {
        return loiTaiViTri("shortestPath/dijkstra");
    }

    Json ketQua;
    ketQua["ok"] = true;
    ketQua["reachable"] = duongDi.coDuongDi;
    ketQua["source"] = maDinhNguonDuLieu;
    ketQua["target"] = maDinhDichDuLieu;

    if (duongDi.coDuongDi) {
        ketQua["timeMin"] = duongDi.thoiGianPhut;
        ketQua["lengthKm"] = duongDi.lengthKm;

        Json danhSachDinh = Json::array();
        for (int maDinh : duongDi.danhSachDinh) {
            danhSachDinh.push_back(doiSangMaDinhDuLieu(maDinh));
        }
        ketQua["nodes"] = danhSachDinh;

        Json danhSachCanh = Json::array();
        for (int maCanh : duongDi.danhSachCanh) {
            danhSachCanh.push_back(doiSangMaCanhDuLieu(maCanh));
        }
        ketQua["edges"] = danhSachCanh;
    }

    const string result = ketQua.dump();
    return result;
}

string CoreApi::maTranKhoangCach() const {
    if (!yeuCauDoThiDaNap()) {
        return loiTaiViTri("graph/not-loaded");
    }

    MaTranKhoangCach maTran;
    if (!dijkstraTatCaCapDinh(doThi_, maTran)) {
        return loiTaiViTri("distanceMatrix/dijkstra");
    }

    Json ketQua;
    ketQua["ok"] = true;
    ketQua["unit"] = "min";

    Json danhSachMaDinh = Json::array();
    for (int maDinh : maTran.danhSachMaDinh) {
        danhSachMaDinh.push_back(doiSangMaDinhDuLieu(maDinh));
    }
    ketQua["nodeIds"] = danhSachMaDinh;

    Json maTranThoiGian = Json::array();
    for (const vector<double>& hang : maTran.thoiGian) {
        Json dong = Json::array();
        for (double thoiGianPhut : hang) {
            if (thoiGianPhut >= THOI_GIAN_VO_CUNG) {
                dong.push_back(nullptr);
            } else {
                dong.push_back(thoiGianPhut);
            }
        }
        maTranThoiGian.push_back(dong);
    }
    ketQua["timeMin"] = maTranThoiGian;
    const string result = ketQua.dump();
    return result;
}

string CoreApi::datTramChinhXac(int k) const {
    if (!yeuCauDoThiDaNap()) {
        return loiTaiViTri("graph/not-loaded");
    }

    KetQuaDatTramChinhXac ketQuaDatTram;
    if (!tinhViTriDatTramChinhXac(doThi_, k, ketQuaDatTram)) {
        return loiTaiViTri("placeStationsExact/search");
    }

    Json ketQua;
    ketQua["ok"] = true;
    ketQua["exact"] = true;
    ketQua["k"] = k;

    Json danhSachMaTram = Json::array();
    for (int maDinh : ketQuaDatTram.danhSachMaTram) {
        danhSachMaTram.push_back(doiSangMaDinhDuLieu(maDinh));
    }
    ketQua["stationNodeIds"] = danhSachMaTram;
    ketQua["maxTimeMin"] = ketQuaDatTram.thoiGianLonNhatPhut;

    Json danhSachPhanCong = Json::array();
    for (const PhanCongTram& phanCongTram : ketQuaDatTram.danhSachPhanCong) {
        Json phanCong;
        phanCong["nodeId"] = doiSangMaDinhDuLieu(phanCongTram.maDinh);
        phanCong["stationNodeId"] = doiSangMaDinhDuLieu(phanCongTram.maTram);
        phanCong["timeMin"] = phanCongTram.thoiGianPhut;
        danhSachPhanCong.push_back(phanCong);
    }
    ketQua["assignments"] = danhSachPhanCong;
    const string result = ketQua.dump();
    return result;
}

string CoreApi::chayDieuPhoiThamLam(const string& duLieuJson) const {
    if (!yeuCauDoThiDaNap()) {
        return loiTaiViTri("graph/not-loaded");
    }

    Json doiTuongGoc = Json::parse(duLieuJson, nullptr, false);
    if (doiTuongGoc.is_discarded()) {
        return loiTaiViTri("runGreedyDispatch/json");
    }
    if (!doiTuongGoc.is_object()) {
        return loiTaiViTri("runGreedyDispatch/root");
    }

    vector<DuLieuTramDauVao> danhSachTramDauVao;
    if (doiTuongGoc.contains("stations")) {
        const Json& mangTram = doiTuongGoc["stations"];
        if (!mangTram.is_array()) {
            return loiTaiViTri("runGreedyDispatch/stations");
        }

        const int soLuongTramDauVao = mangTram.size();
        for (int i = 0; i < soLuongTramDauVao; ++i) {
            const Json& phanTu = mangTram[i];
            if (!phanTu.is_object()) {
                return loiTaiViTri(moTaChiSo("runGreedyDispatch/stations", i));
            }

            int maDinhDuLieu = 0;
            if (!phanTu.contains("nodeId") ||
                !docSoNguyen(phanTu["nodeId"], maDinhDuLieu)) {
                return loiTaiViTri(moTaChiSo("runGreedyDispatch/stations", i) + "/nodeId");
            }

            int sucChua = 2;
            if (phanTu.contains("capacity")) {
                if (!docSoNguyen(phanTu["capacity"], sucChua) ||
                    sucChua < 1 || sucChua > quanLyTram::SO_XE_TOI_DA) {
                    return loiTaiViTri(moTaChiSo("runGreedyDispatch/stations", i) + "/capacity");
                }
            }

            int xeSanSang = sucChua;
            if (phanTu.contains("available")) {
                if (!docSoNguyen(phanTu["available"], xeSanSang) ||
                    xeSanSang < 0 || xeSanSang > sucChua) {
                    return loiTaiViTri(moTaChiSo("runGreedyDispatch/stations", i) + "/available");
                }
            }

            danhSachTramDauVao.push_back({maDinhDuLieu, sucChua, xeSanSang});
        }
    }

    if (!doiTuongGoc.contains("accidents") || !doiTuongGoc["accidents"].is_array()) {
        return loiTaiViTri("runGreedyDispatch/accidents");
    }

    const Json& mangTaiNan = doiTuongGoc["accidents"];
    vector<TaiNan> danhSachTaiNan;
    const int soLuongTaiNanDauVao = mangTaiNan.size();
    for (int i = 0; i < soLuongTaiNanDauVao; ++i) {
        const Json& phanTu = mangTaiNan[i];
        if (!phanTu.is_object()) {
            return loiTaiViTri(moTaChiSo("runGreedyDispatch/accidents", i));
        }

        int maDinhDuLieu = 0;
        if (!phanTu.contains("nodeId") ||
            !docSoNguyen(phanTu["nodeId"], maDinhDuLieu)) {
            return loiTaiViTri(moTaChiSo("runGreedyDispatch/accidents", i) + "/nodeId");
        }

        int maDinhNoiBo = -1;
        if (!doiSangMaDinhNoiBo(maDinhDuLieu, maDinhNoiBo)) {
            return loiTaiViTri(moTaChiSo("runGreedyDispatch/accidents", i) + "/node-reference");
        }

        int tongSoBenhNhan = 0;
        if (!phanTu.contains("totalPatients") ||
            !docSoNguyen(phanTu["totalPatients"], tongSoBenhNhan) ||
            tongSoBenhNhan < 1) {
            return loiTaiViTri(moTaChiSo("runGreedyDispatch/accidents", i) + "/totalPatients");
        }

        int soBenhNhanDaCuu = 0;
        if (phanTu.contains("rescuedCount")) {
            if (!docSoNguyen(phanTu["rescuedCount"], soBenhNhanDaCuu) ||
                soBenhNhanDaCuu < 0) {
                return loiTaiViTri(moTaChiSo("runGreedyDispatch/accidents", i) + "/rescuedCount");
            }
        }

        int soBenhNhanDaPhanCong = 0;
        if (phanTu.contains("assignedCount")) {
            if (!docSoNguyen(phanTu["assignedCount"], soBenhNhanDaPhanCong) ||
                soBenhNhanDaPhanCong < 0) {
                return loiTaiViTri(moTaChiSo("runGreedyDispatch/accidents", i) + "/assignedCount");
            }
        }

        danhSachTaiNan.push_back(TaiNan(
            maDinhNoiBo, tongSoBenhNhan, soBenhNhanDaCuu, soBenhNhanDaPhanCong));
    }

    quanLyTram danhSachTram;
    sort(danhSachTramDauVao.begin(), danhSachTramDauVao.end(),
         soSanhTramTheoMaDinhDuLieu);

    for (const DuLieuTramDauVao& dauVao : danhSachTramDauVao) {
        int maDinhNoiBo = -1;
        if (!doiSangMaDinhNoiBo(dauVao.maDinhDuLieu, maDinhNoiBo)) {
            return loiTaiViTri("runGreedyDispatch/stations/node-reference");
        }
        if (!danhSachTram.themTram(doThi_, maDinhNoiBo, dauVao.sucChua)) {
            return loiTaiViTri("runGreedyDispatch/addStation");
        }

        const int soXeDaSuDung = dauVao.sucChua - dauVao.xeSanSang;
        if (soXeDaSuDung > 0 &&
            !danhSachTram.suDungXe(maDinhNoiBo, soXeDaSuDung)) {
            return loiTaiViTri("runGreedyDispatch/consume");
        }
    }

    KeHoachDieuPhoi keHoach;
    if (!keHoachDieuPhoi(doThi_, danhSachTram, danhSachTaiNan, keHoach)) {
        return loiTaiViTri("runGreedyDispatch/plan");
    }

    map<int, int> soXeDaSuDungTheoTram;
    const int soLuongTaiNan = danhSachTaiNan.size();
    vector<int> soBenhNhanDuocPhanCongTheoTaiNan(soLuongTaiNan, 0);
    for (const LoTrinhXe& loTrinh : keHoach.danhSachLoTrinh) {
        soXeDaSuDungTheoTram[loTrinh.maDinhTram] += 1;
        if (loTrinh.chiSoTaiNan >= 0 && loTrinh.chiSoTaiNan < soLuongTaiNan) {
            soBenhNhanDuocPhanCongTheoTaiNan[loTrinh.chiSoTaiNan] += 1;
        }
    }

    Json ketQua;
    ketQua["ok"] = true;
    ketQua["shortage"] = keHoach.thieuXe;
    ketQua["totalVictims"] = keHoach.tongSoBenhNhan;
    ketQua["totalDispatched"] = keHoach.tongSoXeDuocDieuPhoi;
    ketQua["totalTimeMin"] = keHoach.tongThoiGianPhut;
    ketQua["maxTimeMin"] = keHoach.thoiGianLonNhatPhut;

    Json danhSachLoTrinh = Json::array();
    for (const LoTrinhXe& loTrinh : keHoach.danhSachLoTrinh) {
        Json ketQuaLoTrinh;
        ketQuaLoTrinh["vehicleId"] = loTrinh.maXe;
        ketQuaLoTrinh["stationNodeId"] = doiSangMaDinhDuLieu(loTrinh.maDinhTram);
        ketQuaLoTrinh["accidentNodeId"] = doiSangMaDinhDuLieu(loTrinh.maDinhTaiNan);
        ketQuaLoTrinh["reachable"] = true;
        ketQuaLoTrinh["timeMin"] = loTrinh.duongDi.thoiGianPhut;
        ketQuaLoTrinh["lengthKm"] = loTrinh.duongDi.lengthKm;

        Json danhSachDinh = Json::array();
        for (int maDinh : loTrinh.duongDi.danhSachDinh) {
            danhSachDinh.push_back(doiSangMaDinhDuLieu(maDinh));
        }
        ketQuaLoTrinh["nodes"] = danhSachDinh;

        Json danhSachCanh = Json::array();
        for (int maCanh : loTrinh.duongDi.danhSachCanh) {
            danhSachCanh.push_back(doiSangMaCanhDuLieu(maCanh));
        }
        ketQuaLoTrinh["edges"] = danhSachCanh;
        danhSachLoTrinh.push_back(ketQuaLoTrinh);
    }
    ketQua["routes"] = danhSachLoTrinh;

    Json danhSachKetQuaTaiNan = Json::array();
    for (int i = 0; i < soLuongTaiNan; ++i) {
        const TaiNan& taiNan = danhSachTaiNan[i];
        const int soBenhNhanDuocPhanCong = soBenhNhanDuocPhanCongTheoTaiNan[i];
        const int soBenhNhanDangCho = taiNan.soBenhNhanDangCho();
        const int soBenhNhanChuaPhucVu = max(0, soBenhNhanDangCho - soBenhNhanDuocPhanCong);

        Json ketQuaMotTaiNan;
        ketQuaMotTaiNan["nodeId"] = doiSangMaDinhDuLieu(taiNan.maDinh);
        ketQuaMotTaiNan["assigned"] = soBenhNhanDuocPhanCong;
        ketQuaMotTaiNan["assignedTotal"] =
            taiNan.soBenhNhanDaPhanCong + soBenhNhanDuocPhanCong;
        ketQuaMotTaiNan["unserved"] = soBenhNhanChuaPhucVu;
        ketQuaMotTaiNan["status"] = layTenTrangThaiTaiNan(taiNan.trangThai());
        danhSachKetQuaTaiNan.push_back(ketQuaMotTaiNan);
    }
    ketQua["accidents"] = danhSachKetQuaTaiNan;

    Json danhSachCapNhatTram = Json::array();
    for (const DuLieuTramDauVao& dauVao : danhSachTramDauVao) {
        int maDinhNoiBo = -1;
        doiSangMaDinhNoiBo(dauVao.maDinhDuLieu, maDinhNoiBo);

        int soXeDaSuDung = 0;
        const map<int, int>::const_iterator viTriTram =
            soXeDaSuDungTheoTram.find(maDinhNoiBo);
        if (viTriTram != soXeDaSuDungTheoTram.end()) {
            soXeDaSuDung = viTriTram->second;
        }

        Json capNhatTram;
        capNhatTram["nodeId"] = dauVao.maDinhDuLieu;
        capNhatTram["available"] = max(0, dauVao.xeSanSang - soXeDaSuDung);
        danhSachCapNhatTram.push_back(capNhatTram);
    }
    ketQua["stationUpdates"] = danhSachCapNhatTram;

    Json danhSachCanhBao = Json::array();
    for (const string& canhBao : keHoach.canhBao) {
        danhSachCanhBao.push_back(canhBao);
    }
    ketQua["warnings"] = danhSachCanhBao;
    const string result = ketQua.dump();
    return result;
}

string CoreApi::datLai() {
    doThi_.xoaDuLieu();
    daNap_ = false;
    maDinhDuLieuSangNoiBo_.clear();
    maDinhNoiBoSangDuLieu_.clear();
    maCanhNoiBoSangDuLieu_.clear();

    Json ketQua;
    ketQua["ok"] = true;
    ketQua["reset"] = true;
    const string result = ketQua.dump();
    return result;
}
