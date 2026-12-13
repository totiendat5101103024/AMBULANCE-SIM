#include "ambulance/core_api.hpp"

#include <algorithm>
#include <cmath>
#include <limits>
#include <set>
#include <utility>

#include "ambulance/dispatch.hpp"
#include "ambulance/json_reader.hpp"
#include "ambulance/json_writer.hpp"
#include "ambulance/road_type.hpp"
#include "ambulance/shortest_path.hpp"
#include "ambulance/station_placement.hpp"
#include "ambulance/stations.hpp"

using namespace std;



struct DuLieuTramDauVao {
    int maDinhDuLieu = -1;
    int sucChua = 0;
    int xeSanSang = 0;
};

bool soSanhTramTheoMaDinhDuLieu(const DuLieuTramDauVao& benTrai,
                                        const DuLieuTramDauVao& benPhai) {
    return benTrai.maDinhDuLieu < benPhai.maDinhDuLieu;
}

bool docSoNguyen(const JsonValue& ghiGiaTri, int& result) {
    if (!ghiGiaTri.laSo()) {
        return false;
    }
    const double soThuTu = ghiGiaTri.laySo();
    if (!isfinite(soThuTu) || floor(soThuTu) != soThuTu) {
        return false;
    }
    if (soThuTu < numeric_limits<int>::min() ||
        soThuTu > numeric_limits<int>::max()) {
        return false;
    }
    result = soThuTu;
    return true;
}

bool docSo(const JsonValue& ghiGiaTri, double& result) {
    if (!ghiGiaTri.laSo()) {
        return false;
    }
    const double soThuTu = ghiGiaTri.laySo();
    if (!isfinite(soThuTu)) {
        return false;
    }
    result = soThuTu;
    return true;
}

string moTaChiSo(const char* moTa, int chiSo) {
    return string(moTa) + "[" + to_string(chiSo) + "]";
}


string CoreApi::layNenTang() {
    return "{\"ok\":true,\"backend\":\"wasm-cpp\"}";
}

string CoreApi::loiTaiViTri(const string& viTri) const {
    JsonWriter boGhi;
    boGhi.batDauDoiTuong();
    boGhi.ghiTruong("ok", false);
    boGhi.ghiTruong("error", viTri);
    boGhi.ketThucDoiTuong();
    return boGhi.layNoiDung();
}

bool CoreApi::yeuCauDoThiDaNap() const {
    return daNap_;
}

bool CoreApi::doiSangMaDinhNoiBo(int maDinhDuLieu, int& maDinhNoiBo) const {
    const auto it = maDinhDuLieuSangNoiBo_.find(maDinhDuLieu);
    if (it == maDinhDuLieuSangNoiBo_.end()) {
        return false;
    }
    maDinhNoiBo = it->second;
    return true;
}

int CoreApi::doiSangMaDinhDuLieu(int maDinhNoiBo) const {
    const auto it = maDinhNoiBoSangDuLieu_.find(maDinhNoiBo);
    if (it == maDinhNoiBoSangDuLieu_.end()) {
        return maDinhNoiBo;
    }

    const int maDinhDuLieu = it->second;
    return maDinhDuLieu;
}

int CoreApi::doiSangMaCanhDuLieu(int maCanhNoiBo) const {
    const auto it = maCanhNoiBoSangDuLieu_.find(maCanhNoiBo);
    if (it == maCanhNoiBoSangDuLieu_.end()) {
        return maCanhNoiBo;
    }

    const int maCanhDuLieu = it->second;
    return maCanhDuLieu;
}

string CoreApi::napDoThi(const string& duLieuJson) {
    JsonValue doiTuongGoc;
    if (!phanTichJson(duLieuJson, doiTuongGoc)) {
        return loiTaiViTri("loadGraph/json");
    }
    if (!doiTuongGoc.laDoiTuong()) {
        return loiTaiViTri("loadGraph/root");
    }

    const JsonValue* danhSachDinh = doiTuongGoc.timGiaTri("nodes");
    const JsonValue* danhSachCanh = doiTuongGoc.timGiaTri("edges");
    if (danhSachDinh == nullptr || !danhSachDinh->laMang()) {
        return loiTaiViTri("loadGraph/nodes");
    }
    if (danhSachCanh == nullptr || !danhSachCanh->laMang()) {
        return loiTaiViTri("loadGraph/edges");
    }
    if (danhSachDinh->rong()) {
        return loiTaiViTri("loadGraph/empty");
    }

    // Bắt đầu trạng thái mới; nếu lỗi giữa chừng thì datLai sạch.
    doThi_.xoaDuLieu();
    daNap_ = false;
    maDinhDuLieuSangNoiBo_.clear();
    maDinhNoiBoSangDuLieu_.clear();
    maCanhNoiBoSangDuLieu_.clear();
    danhSachMaDinhTheoDuLieu_.clear();
    danhSachMaCanhTheoDuLieu_.clear();
    for (int i = 0; i < danhSachDinh->kichThuoc(); ++i) {
        const JsonValue* dinh = danhSachDinh->layPhanTu(i);
        if (dinh == nullptr || !dinh->laDoiTuong()) {
            doThi_.xoaDuLieu();
            return loiTaiViTri(moTaChiSo("loadGraph/nodes", i));
        }

        const JsonValue* giaTriMa = dinh->timGiaTri("id");
        int maDinhDuLieu = 0;
        if (giaTriMa == nullptr || !docSoNguyen(*giaTriMa, maDinhDuLieu)) {
            doThi_.xoaDuLieu();
            return loiTaiViTri(moTaChiSo("loadGraph/nodes", i) + "/id");
        }
        if (maDinhDuLieuSangNoiBo_.count(maDinhDuLieu) != 0) {
            doThi_.xoaDuLieu();
            return loiTaiViTri("loadGraph/duplicate-node-id");
        }

        const JsonValue* giaTriX = dinh->timGiaTri("x");
        const JsonValue* giaTriY = dinh->timGiaTri("y");
        double x = 0.0;
        double y = 0.0;
        if (giaTriX == nullptr || !docSo(*giaTriX, x) ||
            giaTriY == nullptr || !docSo(*giaTriY, y)) {
            doThi_.xoaDuLieu();
            return loiTaiViTri(moTaChiSo("loadGraph/nodes", i) + "/position");
        }

        string nhan = "N" + to_string(maDinhDuLieu);
        const JsonValue* giaTriNhan = dinh->timGiaTri("label");
        if (giaTriNhan != nullptr && giaTriNhan->laChuoi()) {
            nhan = giaTriNhan->layChuoi();
        }
        bool laGiaoLo = false;
        const JsonValue* giaTriGiaoLo = dinh->timGiaTri("isIntersection");
        if (giaTriGiaoLo != nullptr && giaTriGiaoLo->laBoolean()) {
            laGiaoLo = giaTriGiaoLo->layBoolean();
        }

        int maDinhNoiBo = -1;
        if (!doThi_.themDinh(x, y, nhan, laGiaoLo, maDinhNoiBo)) {
            doThi_.xoaDuLieu();
            return loiTaiViTri(moTaChiSo("loadGraph/nodes", i) + "/addNode");
        }
        maDinhDuLieuSangNoiBo_[maDinhDuLieu] = maDinhNoiBo;
        maDinhNoiBoSangDuLieu_[maDinhNoiBo] = maDinhDuLieu;
        danhSachMaDinhTheoDuLieu_.push_back(maDinhDuLieu);
    }

    set<int> cacMaCanhDaGap;
    for (int i = 0; i < danhSachCanh->kichThuoc(); ++i) {
        const JsonValue* canh = danhSachCanh->layPhanTu(i);
        if (canh == nullptr || !canh->laDoiTuong()) {
            doThi_.xoaDuLieu();
            return loiTaiViTri(moTaChiSo("loadGraph/edges", i));
        }

        const JsonValue* giaTriMa = canh->timGiaTri("id");
        int maDinhDuLieu = 0;
        if (giaTriMa == nullptr || !docSoNguyen(*giaTriMa, maDinhDuLieu)) {
            doThi_.xoaDuLieu();
            return loiTaiViTri(moTaChiSo("loadGraph/edges", i) + "/id");
        }
        if (!cacMaCanhDaGap.insert(maDinhDuLieu).second) {
            doThi_.xoaDuLieu();
            return loiTaiViTri("loadGraph/duplicate-edge-id");
        }

        const JsonValue* giaTriU = canh->timGiaTri("u");
        const JsonValue* giaTriV = canh->timGiaTri("v");
        int uDuLieu = 0;
        int vDuLieu = 0;
        if (giaTriU == nullptr || !docSoNguyen(*giaTriU, uDuLieu) ||
            giaTriV == nullptr || !docSoNguyen(*giaTriV, vDuLieu)) {
            doThi_.xoaDuLieu();
            return loiTaiViTri(moTaChiSo("loadGraph/edges", i) + "/endpoints");
        }

        int uNoiBo = -1;
        int vNoiBo = -1;
        if (!doiSangMaDinhNoiBo(uDuLieu, uNoiBo) || !doiSangMaDinhNoiBo(vDuLieu, vNoiBo)) {
            doThi_.xoaDuLieu();
            return loiTaiViTri(moTaChiSo("loadGraph/edges", i) + "/node-reference");
        }

        const JsonValue* giaTriChieuDai = canh->timGiaTri("lengthKm");
        double lengthKm = 0.0;
        if (giaTriChieuDai == nullptr || !docSo(*giaTriChieuDai, lengthKm) || lengthKm <= 0.0) {
            doThi_.xoaDuLieu();
            return loiTaiViTri(moTaChiSo("loadGraph/edges", i) + "/lengthKm");
        }

        LoaiDuong loai = LoaiDuong::DuongNoiBo;
        const JsonValue* giaTriLoai = canh->timGiaTri("roadType");
        if (giaTriLoai != nullptr && giaTriLoai->laChuoi()) {
            LoaiDuong daPhanTich = LoaiDuong::DuongNoiBo;
            if (!docLoaiDuongTuChuoi(giaTriLoai->layChuoi(), daPhanTich)) {
                doThi_.xoaDuLieu();
                return loiTaiViTri(moTaChiSo("loadGraph/edges", i) + "/roadType");
            }
            loai = daPhanTich;
        }

        int canhNoiBo = -1;
        bool daThem = false;
        const JsonValue* giaTriThoiGian = canh->timGiaTri("timeMin");
        if (giaTriThoiGian != nullptr) {
            double thoiGianPhut = 0.0;
            if (!docSo(*giaTriThoiGian, thoiGianPhut) || thoiGianPhut <= 0.0) {
                doThi_.xoaDuLieu();
                return loiTaiViTri(moTaChiSo("loadGraph/edges", i) + "/timeMin");
            }
            daThem = doThi_.themCanhCoThoiGian(uNoiBo, vNoiBo, loai, lengthKm, thoiGianPhut,
                                           canhNoiBo);
        } else {
            double speedKmh = 0.0;
            const JsonValue* giaTriTocDo = canh->timGiaTri("speedKmh");
            if (giaTriTocDo != nullptr) {
                if (!docSo(*giaTriTocDo, speedKmh) || speedKmh <= 0.0) {
                    doThi_.xoaDuLieu();
                    return loiTaiViTri(moTaChiSo("loadGraph/edges", i) + "/speedKmh");
                }
            }
            daThem = doThi_.themCanh(uNoiBo, vNoiBo, loai, lengthKm, speedKmh,
                                   canhNoiBo);
        }

        if (!daThem) {
            doThi_.xoaDuLieu();
            return loiTaiViTri(moTaChiSo("loadGraph/edges", i) + "/addEdge");
        }
        maCanhNoiBoSangDuLieu_[canhNoiBo] = maDinhDuLieu;
        danhSachMaCanhTheoDuLieu_.push_back(maDinhDuLieu);
    }

    daNap_ = true;

    JsonWriter boGhi;
    boGhi.batDauDoiTuong();
    boGhi.ghiTruong("ok", true);
    boGhi.ghiTruong("nodeCount", doThi_.soLuongDinh());
    boGhi.ghiTruong("edgeCount", doThi_.soLuongCanh());
    boGhi.ghiKhoa("nodeIds").batDauMang();
    for (int id : danhSachMaDinhTheoDuLieu_) {
        boGhi.ghiGiaTri(id);
    }
    boGhi.ketThucMang();
    boGhi.ghiKhoa("edgeIds").batDauMang();
    for (int id : danhSachMaCanhTheoDuLieu_) {
        boGhi.ghiGiaTri(id);
    }
    boGhi.ketThucMang();
    boGhi.ketThucDoiTuong();
    return boGhi.layNoiDung();
}

string CoreApi::thongTinDoThi() const {
    JsonWriter boGhi;
    boGhi.batDauDoiTuong();
    boGhi.ghiTruong("ok", true);
    boGhi.ghiTruong("backend", "wasm-cpp");
    boGhi.ghiTruong("loaded", daNap_);
    boGhi.ghiTruong("nodeCount", doThi_.soLuongDinh());
    boGhi.ghiTruong("edgeCount", doThi_.soLuongCanh());
    boGhi.ghiKhoa("nodeIds").batDauMang();
    for (int id : danhSachMaDinhTheoDuLieu_) {
        boGhi.ghiGiaTri(id);
    }
    boGhi.ketThucMang();
    boGhi.ghiKhoa("edgeIds").batDauMang();
    for (int id : danhSachMaCanhTheoDuLieu_) {
        boGhi.ghiGiaTri(id);
    }
    boGhi.ketThucMang();
    boGhi.ketThucDoiTuong();
    return boGhi.layNoiDung();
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
    if (!timDuongDiNganNhatTrenDoThi(doThi_, maDinhNguonNoiBo, maDinhDichNoiBo, duongDi)) {
        return loiTaiViTri("shortestPath/dijkstra");
    }

    JsonWriter boGhi;
    boGhi.batDauDoiTuong();
    boGhi.ghiTruong("ok", true);
    boGhi.ghiTruong("reachable", duongDi.coDuongDi);
    boGhi.ghiTruong("source", maDinhNguonDuLieu);
    boGhi.ghiTruong("target", maDinhDichDuLieu);

    if (duongDi.coDuongDi) {
        boGhi.ghiTruong("timeMin", duongDi.thoiGianPhut);
        boGhi.ghiTruong("lengthKm", duongDi.lengthKm);
        boGhi.ghiKhoa("nodes").batDauMang();
        for (int maDinh : duongDi.danhSachDinh) {
            boGhi.ghiGiaTri(doiSangMaDinhDuLieu(maDinh));
        }
        boGhi.ketThucMang();
        boGhi.ghiKhoa("edges").batDauMang();
        for (int maCanh : duongDi.danhSachCanh) {
            boGhi.ghiGiaTri(doiSangMaCanhDuLieu(maCanh));
        }
        boGhi.ketThucMang();
    }

    boGhi.ketThucDoiTuong();
    return boGhi.layNoiDung();
}

string CoreApi::maTranKhoangCach() const {
    if (!yeuCauDoThiDaNap()) {
        return loiTaiViTri("graph/not-loaded");
    }

    MaTranKhoangCach maTran;
    if (!dijkstraTatCaCapDinh(doThi_, maTran)) {
        return loiTaiViTri("distanceMatrix/dijkstra");
    }

    JsonWriter boGhi;
    boGhi.batDauDoiTuong();
    boGhi.ghiTruong("ok", true);
    boGhi.ghiTruong("unit", "min");
    boGhi.ghiKhoa("nodeIds").batDauMang();
    for (int maDinhNoiBo : maTran.danhSachMaDinh) {
        boGhi.ghiGiaTri(doiSangMaDinhDuLieu(maDinhNoiBo));
    }
    boGhi.ketThucMang();

    boGhi.ghiKhoa("timeMin").batDauMang();
    for (const auto& row : maTran.thoiGian) {
        boGhi.batDauMang();
        for (double hours : row) {
            if (hours >= THOI_GIAN_VO_CUNG) {
                boGhi.ghiRong();
            } else {
                boGhi.ghiGiaTri(hours * SO_PHUT_MOI_GIO);
            }
        }
        boGhi.ketThucMang();
    }
    boGhi.ketThucMang();
    boGhi.ketThucDoiTuong();
    return boGhi.layNoiDung();
}

string CoreApi::datTramChinhXac(int k) const {
    if (!yeuCauDoThiDaNap()) {
        return loiTaiViTri("graph/not-loaded");
    }

    KetQuaDatTramChinhXac ketQuaDatTram;
    if (!tinhViTriDatTramChinhXac(doThi_, k, ketQuaDatTram)) {
        return loiTaiViTri("placeStationsExact/search");
    }

    JsonWriter boGhi;
    boGhi.batDauDoiTuong();
    boGhi.ghiTruong("ok", true);
    boGhi.ghiTruong("exact", true);
    boGhi.ghiTruong("k", k);
    boGhi.ghiTruong("maxTimeMin", ketQuaDatTram.thoiGianLonNhatPhut);
    boGhi.ghiKhoa("stationNodeIds").batDauMang();
    for (int maDinh : ketQuaDatTram.danhSachMaTram) {
        boGhi.ghiGiaTri(doiSangMaDinhDuLieu(maDinh));
    }
    boGhi.ketThucMang();
    boGhi.ghiKhoa("assignments").batDauMang();
    for (const PhanCongTram& phanCongTram : ketQuaDatTram.danhSachPhanCong) {
        boGhi.batDauDoiTuong();
        boGhi.ghiTruong("nodeId", doiSangMaDinhDuLieu(phanCongTram.maDinh));
        boGhi.ghiTruong("stationNodeId", doiSangMaDinhDuLieu(phanCongTram.maTram));
        boGhi.ghiTruong("timeMin", phanCongTram.thoiGianPhut);
        boGhi.ketThucDoiTuong();
    }
    boGhi.ketThucMang();
    boGhi.ketThucDoiTuong();
    return boGhi.layNoiDung();
}

string CoreApi::chayDieuPhoiThamLam(const string& duLieuJson) const {
    if (!yeuCauDoThiDaNap()) {
        return loiTaiViTri("graph/not-loaded");
    }

    JsonValue doiTuongGoc;
    if (!phanTichJson(duLieuJson, doiTuongGoc)) {
        return loiTaiViTri("runGreedyDispatch/json");
    }
    if (!doiTuongGoc.laDoiTuong()) {
        return loiTaiViTri("runGreedyDispatch/root");
    }

    vector<DuLieuTramDauVao> danhSachTramDauVao;

    const JsonValue* mangTram = doiTuongGoc.timGiaTri("stations");
    if (mangTram != nullptr) {
        if (!mangTram->laMang()) {
            return loiTaiViTri("runGreedyDispatch/stations");
        }
        for (int i = 0; i < mangTram->kichThuoc(); ++i) {
            const JsonValue* phanTu = mangTram->layPhanTu(i);
            if (phanTu == nullptr || !phanTu->laDoiTuong()) {
                return loiTaiViTri(moTaChiSo("runGreedyDispatch/stations", i));
            }
            int maDinhDuLieu = 0;
            const JsonValue* giaTriDinh = phanTu->timGiaTri("nodeId");
            if (giaTriDinh == nullptr || !docSoNguyen(*giaTriDinh, maDinhDuLieu)) {
                return loiTaiViTri(moTaChiSo("runGreedyDispatch/stations", i) + "/nodeId");
            }
            int sucChua = 2;
            const JsonValue* giaTriSucChua = phanTu->timGiaTri("capacity");
            if (giaTriSucChua != nullptr) {
                if (!docSoNguyen(*giaTriSucChua, sucChua) || sucChua < 1 || sucChua > quanLyTram::SO_XE_TOI_DA) {
                    return loiTaiViTri(moTaChiSo("runGreedyDispatch/stations", i) + "/capacity");
                }
            }
            int xeSanSang = sucChua;
            const JsonValue* giaTriXeSanSang = phanTu->timGiaTri("available");
            if (giaTriXeSanSang != nullptr) {
                if (!docSoNguyen(*giaTriXeSanSang, xeSanSang) || xeSanSang < 0 || xeSanSang > sucChua) {
                    return loiTaiViTri(moTaChiSo("runGreedyDispatch/stations", i) + "/available");
                }
            }
            danhSachTramDauVao.push_back({maDinhDuLieu, sucChua, xeSanSang});
        }
    }

    struct DuLieuTaiNanDauVao {
        int maDinhDuLieu = -1;
        TaiNan taiNan;
    };
    vector<DuLieuTaiNanDauVao> danhSachTaiNanDauVao;
    vector<TaiNan> danhSachKetQuaTaiNan;

    const JsonValue* mangTaiNan = doiTuongGoc.timGiaTri("accidents");
    if (mangTaiNan == nullptr || !mangTaiNan->laMang()) {
        return loiTaiViTri("runGreedyDispatch/accidents");
    }
    for (int i = 0; i < mangTaiNan->kichThuoc(); ++i) {
        const JsonValue* phanTu = mangTaiNan->layPhanTu(i);
        if (phanTu == nullptr || !phanTu->laDoiTuong()) {
            return loiTaiViTri(moTaChiSo("runGreedyDispatch/accidents", i));
        }
        int maDinhDuLieu = 0;
        const JsonValue* giaTriDinh = phanTu->timGiaTri("nodeId");
        if (giaTriDinh == nullptr || !docSoNguyen(*giaTriDinh, maDinhDuLieu)) {
            return loiTaiViTri(moTaChiSo("runGreedyDispatch/accidents", i) + "/nodeId");
        }
        int maDinhNoiBo = -1;
        if (!doiSangMaDinhNoiBo(maDinhDuLieu, maDinhNoiBo)) {
            return loiTaiViTri(moTaChiSo("runGreedyDispatch/accidents", i) + "/node-reference");
        }

        int tongSoBenhNhan = 0;
        const JsonValue* giaTriTong = phanTu->timGiaTri("totalPatients");
        if (giaTriTong == nullptr || !docSoNguyen(*giaTriTong, tongSoBenhNhan) ||
            tongSoBenhNhan < 1) {
            return loiTaiViTri(moTaChiSo("runGreedyDispatch/accidents", i) + "/totalPatients");
        }
        int soBenhNhanDaCuu = 0;
        const JsonValue* giaTriDaCuu = phanTu->timGiaTri("rescuedCount");
        if (giaTriDaCuu != nullptr) {
            if (!docSoNguyen(*giaTriDaCuu, soBenhNhanDaCuu) || soBenhNhanDaCuu < 0) {
                return loiTaiViTri(moTaChiSo("runGreedyDispatch/accidents", i) + "/rescuedCount");
            }
        }
        int soBenhNhanDaPhanCong = 0;
        const JsonValue* giaTriDaPhanCong = phanTu->timGiaTri("assignedCount");
        if (giaTriDaPhanCong != nullptr) {
            if (!docSoNguyen(*giaTriDaPhanCong, soBenhNhanDaPhanCong) || soBenhNhanDaPhanCong < 0) {
                return loiTaiViTri(moTaChiSo("runGreedyDispatch/accidents", i) + "/assignedCount");
            }
        }

        danhSachTaiNanDauVao.push_back({maDinhDuLieu,
                                  TaiNan(maDinhNoiBo, tongSoBenhNhan, soBenhNhanDaCuu,
                                           soBenhNhanDaPhanCong)});
        danhSachKetQuaTaiNan.push_back(TaiNan(maDinhNoiBo, tongSoBenhNhan, soBenhNhanDaCuu, soBenhNhanDaPhanCong));
    }

    quanLyTram danhSachTram;
    // Sắp xếp theo node ID để việc cấp số trạm/vehicle ID deterministic.
    sort(danhSachTramDauVao.begin(), danhSachTramDauVao.end(), soSanhTramTheoMaDinhDuLieu);

    for (const DuLieuTramDauVao& dauVao : danhSachTramDauVao) {
        int maDinhNoiBo = -1;
        if (!doiSangMaDinhNoiBo(dauVao.maDinhDuLieu, maDinhNoiBo)) {
            return loiTaiViTri("runGreedyDispatch/stations/node-reference");
        }
        if (!danhSachTram.themTram(doThi_, maDinhNoiBo, dauVao.sucChua)) {
            return loiTaiViTri("runGreedyDispatch/addStation");
        }
        const int soXeDaSuDung = dauVao.sucChua - dauVao.xeSanSang;
        if (soXeDaSuDung > 0 && !danhSachTram.suDungXe(maDinhNoiBo, soXeDaSuDung)) {
            return loiTaiViTri("runGreedyDispatch/consume");
        }
    }

    KeHoachDieuPhoi keHoach;
    if (!keHoachDieuPhoi(doThi_, danhSachTram, danhSachKetQuaTaiNan, keHoach)) {
        return loiTaiViTri("runGreedyDispatch/plan");
    }

    // Thống kê số xe dùng theo từng trạm để trả về availability sau lượt.
    map<int, int> soXeDaSuDungTheoTram;
    for (const LoTrinhXe& loTrinh : keHoach.danhSachLoTrinh) {
        soXeDaSuDungTheoTram[loTrinh.maDinhTram] += 1;
    }

    JsonWriter boGhi;
    boGhi.batDauDoiTuong();
    boGhi.ghiTruong("ok", true);
    boGhi.ghiTruong("shortage", keHoach.thieuXe);
    boGhi.ghiTruong("totalVictims", keHoach.tongSoBenhNhan);
    boGhi.ghiTruong("totalDispatched", keHoach.tongSoXeDuocDieuPhoi);
    boGhi.ghiTruong("totalTimeMin", keHoach.tongThoiGianPhut);
    boGhi.ghiTruong("maxTimeMin", keHoach.thoiGianLonNhatPhut);

    boGhi.ghiKhoa("routes").batDauMang();
    for (const LoTrinhXe& loTrinh : keHoach.danhSachLoTrinh) {
        boGhi.batDauDoiTuong();
        boGhi.ghiTruong("vehicleId", loTrinh.maXe);
        boGhi.ghiTruong("stationNodeId", doiSangMaDinhDuLieu(loTrinh.maDinhTram));
        boGhi.ghiTruong("accidentNodeId", doiSangMaDinhDuLieu(loTrinh.maDinhTaiNan));
        boGhi.ghiTruong("reachable", true);
        boGhi.ghiTruong("timeMin", loTrinh.duongDi.thoiGianPhut);
        boGhi.ghiTruong("lengthKm", loTrinh.duongDi.lengthKm);
        boGhi.ghiKhoa("nodes").batDauMang();
        for (int maDinh : loTrinh.duongDi.danhSachDinh) {
            boGhi.ghiGiaTri(doiSangMaDinhDuLieu(maDinh));
        }
        boGhi.ketThucMang();
        boGhi.ghiKhoa("edges").batDauMang();
        for (int maCanh : loTrinh.duongDi.danhSachCanh) {
            boGhi.ghiGiaTri(doiSangMaCanhDuLieu(maCanh));
        }
        boGhi.ketThucMang();
        boGhi.ketThucDoiTuong();
    }
    boGhi.ketThucMang();

    boGhi.ghiKhoa("accidents").batDauMang();
    const int soLuongTaiNan = keHoach.danhSachKetQuaTaiNan.size();
    for (int i = 0; i < soLuongTaiNan; ++i) {
        const KetQuaTaiNan& ketQuaTaiNan = keHoach.danhSachKetQuaTaiNan[i];
        const int soLuongDaPhanCongTruocDo = danhSachTaiNanDauVao[i].taiNan.soBenhNhanDaPhanCong;
        boGhi.batDauDoiTuong();
        boGhi.ghiTruong("nodeId", danhSachTaiNanDauVao[i].maDinhDuLieu);
        boGhi.ghiTruong("assigned", ketQuaTaiNan.soBenhNhanDuocPhanCong);
        boGhi.ghiTruong("assignedTotal", soLuongDaPhanCongTruocDo + ketQuaTaiNan.soBenhNhanDuocPhanCong);
        boGhi.ghiTruong("unserved", ketQuaTaiNan.soBenhNhanChuaPhucVu);
        boGhi.ghiTruong("status", layTenTrangThaiTaiNan(ketQuaTaiNan.trangThai));
        boGhi.ketThucDoiTuong();
    }
    boGhi.ketThucMang();

    boGhi.ghiKhoa("stationUpdates").batDauMang();
    for (const DuLieuTramDauVao& dauVao : danhSachTramDauVao) {
        int maDinhNoiBo = -1;
        doiSangMaDinhNoiBo(dauVao.maDinhDuLieu, maDinhNoiBo);
        const auto phanTuTram = soXeDaSuDungTheoTram.find(maDinhNoiBo);
        int soXeDaSuDung = 0;
        if (phanTuTram != soXeDaSuDungTheoTram.end()) {
            soXeDaSuDung = phanTuTram->second;
        }
        boGhi.batDauDoiTuong();
        boGhi.ghiTruong("nodeId", dauVao.maDinhDuLieu);
        boGhi.ghiTruong("available", max(0, dauVao.xeSanSang - soXeDaSuDung));
        boGhi.ketThucDoiTuong();
    }
    boGhi.ketThucMang();

    boGhi.ghiKhoa("warnings").batDauMang();
    for (const string& canhBao : keHoach.canhBao) {
        boGhi.ghiGiaTri(canhBao);
    }
    boGhi.ketThucMang();
    boGhi.ketThucDoiTuong();
    return boGhi.layNoiDung();
}

string CoreApi::datLai() {
    doThi_.xoaDuLieu();
    daNap_ = false;
    maDinhDuLieuSangNoiBo_.clear();
    maDinhNoiBoSangDuLieu_.clear();
    maCanhNoiBoSangDuLieu_.clear();
    danhSachMaDinhTheoDuLieu_.clear();
    danhSachMaCanhTheoDuLieu_.clear();

    JsonWriter boGhi;
    boGhi.batDauDoiTuong();
    boGhi.ghiTruong("ok", true);
    boGhi.ghiTruong("reset", true);
    boGhi.ketThucDoiTuong();
    return boGhi.layNoiDung();
}
