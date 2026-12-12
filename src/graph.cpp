#include "ambulance/graph.hpp"

#include <algorithm>
#include <cmath>

using namespace std;


string excelStyleLabel(int chiSo) {
    string nhan;
    int soDuong = chiSo + 1;

    while (soDuong > 0) {
        const int phanDu = (soDuong - 1) % 26;
        nhan.push_back('A' + phanDu);
        soDuong = (soDuong - 1) / 26;
    }

    reverse(nhan.begin(), nhan.end());
    return nhan;
}

string Graph::nextAutoLabel() {
    while (true) {
        const string nhan = excelStyleLabel(autoLabelCounter_++);
        if (nhan == "I") {
            continue;
        }

        bool nhanDaDuocSuDung = false;
        for (const auto& phanTu : nodes_) {
            if (phanTu.second.label == nhan) {
                nhanDaDuocSuDung = true;
                break;
            }
        }

        if (!nhanDaDuocSuDung) {
            return nhan;
        }
    }
}

string Graph::nextIntersectionLabel() {
    ++intersectionCounter_;
    return "I" + to_string(intersectionCounter_);
}

bool Graph::addNode(double toaDoX, double toaDoY, int& maDinhMoi) {
    return addNode(toaDoX, toaDoY, nextAutoLabel(), false, maDinhMoi);
}

bool Graph::addNode(double toaDoX, double toaDoY, const string& nhan, bool laGiaoLo,
                    int& maDinhMoi) {
    maDinhMoi = -1;

    if (!isfinite(toaDoX) || !isfinite(toaDoY)) {
        return false;
    }

    const Point viTriMoi{toaDoX, toaDoY};
    for (const auto& phanTu : nodes_) {
        if (samePoint(phanTu.second.pos(), viTriMoi)) {
            return false;
        }
    }

    Node dinhMoi;
    dinhMoi.id = nextNodeId_;
    dinhMoi.label = nhan;
    dinhMoi.x = toaDoX;
    dinhMoi.y = toaDoY;
    dinhMoi.isIntersection = laGiaoLo;

    nodes_[dinhMoi.id] = dinhMoi;
    adj_[dinhMoi.id] = set<int>();

    maDinhMoi = nextNodeId_;
    ++nextNodeId_;
    return true;
}

bool Graph::moveNode(int maDinh, double toaDoX, double toaDoY, bool tinhLaiCanh) {
    if (!isfinite(toaDoX) || !isfinite(toaDoY)) {
        return false;
    }

    auto viTriDinh = nodes_.find(maDinh);
    auto viTriDanhSachKe = adj_.find(maDinh);
    if (viTriDinh == nodes_.end() || viTriDanhSachKe == adj_.end()) {
        return false;
    }

    const Point viTriMoi{toaDoX, toaDoY};
    for (const auto& phanTu : nodes_) {
        if (phanTu.first != maDinh && samePoint(phanTu.second.pos(), viTriMoi)) {
            return false;
        }
    }

    viTriDinh->second.x = toaDoX;
    viTriDinh->second.y = toaDoY;

    if (tinhLaiCanh) {
        for (int maCanh : viTriDanhSachKe->second) {
            Edge& canh = edges_.find(maCanh)->second;
            const Node& dinhDau = nodes_.find(canh.u)->second;
            const Node& dinhCuoi = nodes_.find(canh.v)->second;
            const double khoangCachPixel = distance(dinhDau.pos(), dinhCuoi.pos());

            canh.lengthKm = max(1e-4, pixelsToKm(khoangCachPixel));
            canh.timeH = travelTimeHours(canh.lengthKm, canh.speedKmh);
            canh.timeMin = travelTimeMinutes(canh.lengthKm, canh.speedKmh);
        }
    }

    return true;
}

bool Graph::removeNode(int maDinh) {
    auto viTriDanhSachKe = adj_.find(maDinh);
    if (viTriDanhSachKe == adj_.end()) {
        return false;
    }

    // Copy danh sach canh truoc vi removeEdge se thay doi adj_.
    const vector<int> danhSachCanhLienQuan(viTriDanhSachKe->second.begin(), viTriDanhSachKe->second.end());
    for (int maCanh : danhSachCanhLienQuan) {
        removeEdge(maCanh);
    }

    adj_.erase(maDinh);
    nodes_.erase(maDinh);
    return true;
}

bool Graph::addEdge(int dinhDau, int dinhCuoi, RoadType loaiDuong, double chieuDaiKm, double tocDoKmH,
                    int& maCanhMoi) {
    maCanhMoi = -1;

    auto viTriDinhDau = nodes_.find(dinhDau);
    auto viTriDinhCuoi = nodes_.find(dinhCuoi);
    if (viTriDinhDau == nodes_.end() || viTriDinhCuoi == nodes_.end() || dinhDau == dinhCuoi) {
        return false;
    }

    const double tocDoMacDinh = defaultSpeedKmh(loaiDuong);
    if (tocDoMacDinh <= 0.0) {
        return false;
    }

    if (!isfinite(tocDoKmH)) {
        return false;
    }

    if (tocDoKmH <= 0.0) {
        tocDoKmH = tocDoMacDinh;
    }

    if (chieuDaiKm <= 0.0) {
        const double khoangCachPixel = distance(viTriDinhDau->second.pos(), viTriDinhCuoi->second.pos());
        chieuDaiKm = pixelsToKm(khoangCachPixel);
    }

    if (!isfinite(chieuDaiKm) || chieuDaiKm <= 0.0) {
        return false;
    }

    if (findEdge(dinhDau, dinhCuoi) != -1) {
        return false;
    }

    Edge canhMoi;
    canhMoi.id = nextEdgeId_;
    canhMoi.u = dinhDau;
    canhMoi.v = dinhCuoi;
    canhMoi.type = loaiDuong;
    canhMoi.speedKmh = tocDoKmH;
    canhMoi.lengthKm = chieuDaiKm;
    canhMoi.timeH = travelTimeHours(chieuDaiKm, tocDoKmH);
    canhMoi.timeMin = travelTimeMinutes(chieuDaiKm, tocDoKmH);

    edges_[canhMoi.id] = canhMoi;
    adj_[dinhDau].insert(canhMoi.id);
    adj_[dinhCuoi].insert(canhMoi.id);

    maCanhMoi = nextEdgeId_;
    ++nextEdgeId_;
    return true;
}

bool Graph::addEdgeWithTime(int dinhDau, int dinhCuoi, RoadType loaiDuong, double chieuDaiKm, double thoiGianPhut,
                            int& maCanhMoi) {
    maCanhMoi = -1;

    auto viTriDinhDau = nodes_.find(dinhDau);
    auto viTriDinhCuoi = nodes_.find(dinhCuoi);
    if (viTriDinhDau == nodes_.end() || viTriDinhCuoi == nodes_.end() || dinhDau == dinhCuoi) {
        return false;
    }
    if (!isfinite(chieuDaiKm) || chieuDaiKm <= 0.0) {
        return false;
    }
    if (!isfinite(thoiGianPhut) || thoiGianPhut <= 0.0) {
        return false;
    }

    if (findEdge(dinhDau, dinhCuoi) != -1) {
        return false;
    }

    const double thoiGianGio = thoiGianPhut / MINUTES_PER_HOUR;
    const double tocDoKmH = chieuDaiKm / thoiGianGio;
    if (!isfinite(tocDoKmH) || tocDoKmH <= 0.0) {
        return false;
    }

    Edge canhMoi;
    canhMoi.id = nextEdgeId_;
    canhMoi.u = dinhDau;
    canhMoi.v = dinhCuoi;
    canhMoi.type = loaiDuong;
    canhMoi.speedKmh = tocDoKmH;
    canhMoi.lengthKm = chieuDaiKm;
    canhMoi.timeH = thoiGianGio;
    canhMoi.timeMin = thoiGianPhut;

    edges_[canhMoi.id] = canhMoi;
    adj_[dinhDau].insert(canhMoi.id);
    adj_[dinhCuoi].insert(canhMoi.id);

    maCanhMoi = nextEdgeId_;
    ++nextEdgeId_;
    return true;
}

bool Graph::removeEdge(int maCanh) {

    auto viTriCanh = edges_.find(maCanh);
    if (viTriCanh == edges_.end()) {
        return false;
    }

    auto viTriDinhDau = adj_.find(viTriCanh->second.u);
    auto viTriDinhCuoi = adj_.find(viTriCanh->second.v);
    if (viTriDinhDau == adj_.end() || viTriDinhCuoi == adj_.end()) {
        return false;
    }

    viTriDinhDau->second.erase(maCanh);
    viTriDinhCuoi->second.erase(maCanh);
    edges_.erase(viTriCanh);
    return true;
}

bool Graph::getNode(int maDinh, Node& ketQua) const {
    ketQua = Node();
    auto viTriDinh = nodes_.find(maDinh);
    if (viTriDinh == nodes_.end()) {
        return false;
    }

    ketQua = viTriDinh->second;
    return true;
}

bool Graph::getEdge(int maCanh, Edge& ketQua) const {
    ketQua = Edge();
    auto viTriCanh = edges_.find(maCanh);
    if (viTriCanh == edges_.end()) {
        return false;
    }

    ketQua = viTriCanh->second;
    return true;
}

vector<Edge> Graph::getIncidentEdges(int maDinh) const {
    vector<Edge> ketQua;

    auto viTriDanhSachKe = adj_.find(maDinh);
    if (viTriDanhSachKe == adj_.end()) {
        return ketQua;
    }

    for (int maCanh : viTriDanhSachKe->second) {
        auto viTriCanh = edges_.find(maCanh);
        if (viTriCanh != edges_.end()) {
            ketQua.push_back(viTriCanh->second);
        }
    }

    return ketQua;
}

bool Graph::hasNode(int maDinh) const {
    return nodes_.count(maDinh) > 0;
}

bool Graph::hasEdge(int maCanh) const {
    return edges_.count(maCanh) > 0;
}

int Graph::findEdge(int dinhDau, int dinhCuoi) const {
    auto viTriDanhSachKe = adj_.find(dinhDau);
    if (viTriDanhSachKe == adj_.end()) {
        return -1;
    }

    for (int maCanh : viTriDanhSachKe->second) {
        auto viTriCanh = edges_.find(maCanh);
        if (viTriCanh != edges_.end() && viTriCanh->second.other(dinhDau) == dinhCuoi) {
            return maCanh;
        }
    }

    return -1;
}

vector<int> Graph::nodeIds() const {
    vector<int> danhSachMa;
    danhSachMa.reserve(nodes_.size());
    for (const auto& phanTu : nodes_) {
        danhSachMa.push_back(phanTu.first);
    }
    return danhSachMa;
}

vector<int> Graph::edgeIds() const {
    vector<int> danhSachMa;
    danhSachMa.reserve(edges_.size());
    for (const auto& phanTu : edges_) {
        danhSachMa.push_back(phanTu.first);
    }
    return danhSachMa;
}

int Graph::findNodeNear(Point diem, double banKinh) const {
    int maDinhGanNhat = -1;
    double khoangCachGanNhat = banKinh;

    for (const auto& phanTu : nodes_) {
        const double khoangCachHienTai = distance(phanTu.second.pos(), diem);
        if (khoangCachHienTai <= khoangCachGanNhat) {
            khoangCachGanNhat = khoangCachHienTai;
            maDinhGanNhat = phanTu.first;
        }
    }

    return maDinhGanNhat;
}

bool Graph::checkInvariants() const {
    if (adj_.size() != nodes_.size()) {
        return false;
    }

    set<pair<int, int>> cacCapDinhDaKiemTra;
    for (const auto& phanTu : edges_) {
        const Edge& canhHienTai = phanTu.second;
        if (canhHienTai.id != phanTu.first) {
            return false;
        }
        if (!hasNode(canhHienTai.u) || !hasNode(canhHienTai.v)) {
            return false;
        }
        if (canhHienTai.u == canhHienTai.v) {
            return false;
        }

        auto viTriDinhDau = adj_.find(canhHienTai.u);
        auto viTriDinhCuoi = adj_.find(canhHienTai.v);
        if (viTriDinhDau == adj_.end() || viTriDinhCuoi == adj_.end() ||
            !viTriDinhDau->second.count(canhHienTai.id) || !viTriDinhCuoi->second.count(canhHienTai.id)) {
            return false;
        }

        const auto capDinh = make_pair(min(canhHienTai.u, canhHienTai.v),
                                        max(canhHienTai.u, canhHienTai.v));
        if (!cacCapDinhDaKiemTra.insert(capDinh).second) {
            return false;
        }
        if (!(canhHienTai.lengthKm > 0.0) || !(canhHienTai.timeH > 0.0)) {
            return false;
        }
        if (fabs(canhHienTai.timeH - canhHienTai.lengthKm / canhHienTai.speedKmh) > 1e-12) {
            return false;
        }
    }

    for (const auto& phanTu : adj_) {
        if (!hasNode(phanTu.first)) {
            return false;
        }
        for (int maCanh : phanTu.second) {
            auto viTriCanh = edges_.find(maCanh);
            if (viTriCanh == edges_.end()) {
                return false;
            }
            if (viTriCanh->second.u != phanTu.first && viTriCanh->second.v != phanTu.first) {
                return false;
            }
        }
    }

    return true;
}

void Graph::clear() {
    nodes_.clear();
    edges_.clear();
    adj_.clear();
    nextNodeId_ = 0;
    nextEdgeId_ = 0;
    autoLabelCounter_ = 0;
    intersectionCounter_ = 0;
}
