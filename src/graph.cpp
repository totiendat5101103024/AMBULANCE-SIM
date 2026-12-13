#include "ambulance/graph.hpp"

#include <algorithm>
#include <cmath>

using namespace std;


string taoNhanKieuExcel(int chiSo) {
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

string DoThi::nhanTuDongTiepTheo() {
    while (true) {
        const string nhan = taoNhanKieuExcel(demNhanTuDong_++);
        if (nhan == "I") {
            continue;
        }

        bool nhanDaDuocSuDung = false;
        for (const auto& phanTu : danhSachDinh_) {
            if (phanTu.second.nhan == nhan) {
                nhanDaDuocSuDung = true;
                break;
            }
        }

        if (!nhanDaDuocSuDung) {
            return nhan;
        }
    }
}

string DoThi::nhanGiaoLoTiepTheo() {
    ++demGiaoLo_;
    return "I" + to_string(demGiaoLo_);
}

bool DoThi::themDinh(double toaDoX, double toaDoY, int& maDinhMoi) {
    return themDinh(toaDoX, toaDoY, nhanTuDongTiepTheo(), false, maDinhMoi);
}

bool DoThi::themDinh(double toaDoX, double toaDoY, const string& nhan, bool laGiaoLo,
                    int& maDinhMoi) {
    maDinhMoi = -1;

    if (!isfinite(toaDoX) || !isfinite(toaDoY)) {
        return false;
    }

    Diem viTriMoi;
    viTriMoi.x = toaDoX;
    viTriMoi.y = toaDoY;
    for (const auto& phanTu : danhSachDinh_) {
        if (cungMotDiem(phanTu.second.layToaDo(), viTriMoi)) {
            return false;
        }
    }

    Dinh dinhMoi;
    dinhMoi.id = maDinhTiepTheo_;
    dinhMoi.nhan = nhan;
    dinhMoi.x = toaDoX;
    dinhMoi.y = toaDoY;
    dinhMoi.laGiaoLo = laGiaoLo;

    danhSachDinh_[dinhMoi.id] = dinhMoi;
    danhSachKe_[dinhMoi.id] = set<int>();

    maDinhMoi = maDinhTiepTheo_;
    ++maDinhTiepTheo_;
    return true;
}

bool DoThi::diChuyenDinh(int maDinh, double toaDoX, double toaDoY, bool tinhLaiCanh) {
    if (!isfinite(toaDoX) || !isfinite(toaDoY)) {
        return false;
    }

    auto viTriDinh = danhSachDinh_.find(maDinh);
    auto viTriDanhSachKe = danhSachKe_.find(maDinh);
    if (viTriDinh == danhSachDinh_.end() || viTriDanhSachKe == danhSachKe_.end()) {
        return false;
    }

    Diem viTriMoi;
    viTriMoi.x = toaDoX;
    viTriMoi.y = toaDoY;
    for (const auto& phanTu : danhSachDinh_) {
        if (phanTu.first != maDinh && cungMotDiem(phanTu.second.layToaDo(), viTriMoi)) {
            return false;
        }
    }

    viTriDinh->second.x = toaDoX;
    viTriDinh->second.y = toaDoY;

    if (tinhLaiCanh) {
        for (int maCanh : viTriDanhSachKe->second) {
            Canh& canh = danhSachCanh_.find(maCanh)->second;
            const Dinh& dinhDau = danhSachDinh_.find(canh.u)->second;
            const Dinh& dinhCuoi = danhSachDinh_.find(canh.v)->second;
            const double khoangCachPixel = khoangCach(dinhDau.layToaDo(), dinhCuoi.layToaDo());

            canh.lengthKm = max(1e-4, doiPixelSangKm(khoangCachPixel));
            canh.thoiGianGio = tinhThoiGianDiGio(canh.lengthKm, canh.speedKmh);
            canh.thoiGianPhut = tinhThoiGianDiPhut(canh.lengthKm, canh.speedKmh);
        }
    }

    return true;
}

bool DoThi::xoaDinh(int maDinh) {
    auto viTriDanhSachKe = danhSachKe_.find(maDinh);
    if (viTriDanhSachKe == danhSachKe_.end()) {
        return false;
    }

    // Copy danh sach canh truoc vi xoaCanh se thay doi danhSachKe_.
    const vector<int> danhSachCanhLienQuan(viTriDanhSachKe->second.begin(), viTriDanhSachKe->second.end());
    for (int maCanh : danhSachCanhLienQuan) {
        xoaCanh(maCanh);
    }

    danhSachKe_.erase(maDinh);
    danhSachDinh_.erase(maDinh);
    return true;
}

bool DoThi::themCanh(int dinhDau, int dinhCuoi, LoaiDuong loaiDuong, double chieuDaiKm, double tocDoKmH,
                    int& maCanhMoi) {
    maCanhMoi = -1;

    auto viTriDinhDau = danhSachDinh_.find(dinhDau);
    auto viTriDinhCuoi = danhSachDinh_.find(dinhCuoi);
    if (viTriDinhDau == danhSachDinh_.end() || viTriDinhCuoi == danhSachDinh_.end() || dinhDau == dinhCuoi) {
        return false;
    }

    const double tocDoMacDinh = tocDoMacDinhKmH(loaiDuong);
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
        const double khoangCachPixel = khoangCach(viTriDinhDau->second.layToaDo(), viTriDinhCuoi->second.layToaDo());
        chieuDaiKm = doiPixelSangKm(khoangCachPixel);
    }

    if (!isfinite(chieuDaiKm) || chieuDaiKm <= 0.0) {
        return false;
    }

    if (timCanh(dinhDau, dinhCuoi) != -1) {
        return false;
    }

    Canh canhMoi;
    canhMoi.id = maCanhTiepTheo_;
    canhMoi.u = dinhDau;
    canhMoi.v = dinhCuoi;
    canhMoi.loai = loaiDuong;
    canhMoi.speedKmh = tocDoKmH;
    canhMoi.lengthKm = chieuDaiKm;
    canhMoi.thoiGianGio = tinhThoiGianDiGio(chieuDaiKm, tocDoKmH);
    canhMoi.thoiGianPhut = tinhThoiGianDiPhut(chieuDaiKm, tocDoKmH);

    danhSachCanh_[canhMoi.id] = canhMoi;
    danhSachKe_[dinhDau].insert(canhMoi.id);
    danhSachKe_[dinhCuoi].insert(canhMoi.id);

    maCanhMoi = maCanhTiepTheo_;
    ++maCanhTiepTheo_;
    return true;
}

bool DoThi::themCanhCoThoiGian(int dinhDau, int dinhCuoi, LoaiDuong loaiDuong, double chieuDaiKm, double thoiGianPhut,
                            int& maCanhMoi) {
    maCanhMoi = -1;

    auto viTriDinhDau = danhSachDinh_.find(dinhDau);
    auto viTriDinhCuoi = danhSachDinh_.find(dinhCuoi);
    if (viTriDinhDau == danhSachDinh_.end() || viTriDinhCuoi == danhSachDinh_.end() || dinhDau == dinhCuoi) {
        return false;
    }
    if (!isfinite(chieuDaiKm) || chieuDaiKm <= 0.0) {
        return false;
    }
    if (!isfinite(thoiGianPhut) || thoiGianPhut <= 0.0) {
        return false;
    }

    if (timCanh(dinhDau, dinhCuoi) != -1) {
        return false;
    }

    const double thoiGianGio = thoiGianPhut / SO_PHUT_MOI_GIO;
    const double tocDoKmH = chieuDaiKm / thoiGianGio;
    if (!isfinite(tocDoKmH) || tocDoKmH <= 0.0) {
        return false;
    }

    Canh canhMoi;
    canhMoi.id = maCanhTiepTheo_;
    canhMoi.u = dinhDau;
    canhMoi.v = dinhCuoi;
    canhMoi.loai = loaiDuong;
    canhMoi.speedKmh = tocDoKmH;
    canhMoi.lengthKm = chieuDaiKm;
    canhMoi.thoiGianGio = thoiGianGio;
    canhMoi.thoiGianPhut = thoiGianPhut;

    danhSachCanh_[canhMoi.id] = canhMoi;
    danhSachKe_[dinhDau].insert(canhMoi.id);
    danhSachKe_[dinhCuoi].insert(canhMoi.id);

    maCanhMoi = maCanhTiepTheo_;
    ++maCanhTiepTheo_;
    return true;
}

bool DoThi::xoaCanh(int maCanh) {

    auto viTriCanh = danhSachCanh_.find(maCanh);
    if (viTriCanh == danhSachCanh_.end()) {
        return false;
    }

    auto viTriDinhDau = danhSachKe_.find(viTriCanh->second.u);
    auto viTriDinhCuoi = danhSachKe_.find(viTriCanh->second.v);
    if (viTriDinhDau == danhSachKe_.end() || viTriDinhCuoi == danhSachKe_.end()) {
        return false;
    }

    viTriDinhDau->second.erase(maCanh);
    viTriDinhCuoi->second.erase(maCanh);
    danhSachCanh_.erase(viTriCanh);
    return true;
}

bool DoThi::layDinh(int maDinh, Dinh& ketQua) const {
    ketQua = Dinh();
    auto viTriDinh = danhSachDinh_.find(maDinh);
    if (viTriDinh == danhSachDinh_.end()) {
        return false;
    }

    ketQua = viTriDinh->second;
    return true;
}

bool DoThi::layCanh(int maCanh, Canh& ketQua) const {
    ketQua = Canh();
    auto viTriCanh = danhSachCanh_.find(maCanh);
    if (viTriCanh == danhSachCanh_.end()) {
        return false;
    }

    ketQua = viTriCanh->second;
    return true;
}

vector<Canh> DoThi::layDanhSachCanhLienKe(int maDinh) const {
    vector<Canh> ketQua;

    auto viTriDanhSachKe = danhSachKe_.find(maDinh);
    if (viTriDanhSachKe == danhSachKe_.end()) {
        return ketQua;
    }

    for (int maCanh : viTriDanhSachKe->second) {
        auto viTriCanh = danhSachCanh_.find(maCanh);
        if (viTriCanh != danhSachCanh_.end()) {
            ketQua.push_back(viTriCanh->second);
        }
    }

    return ketQua;
}

bool DoThi::coDinh(int maDinh) const {
    return danhSachDinh_.count(maDinh) > 0;
}

bool DoThi::coCanh(int maCanh) const {
    return danhSachCanh_.count(maCanh) > 0;
}

int DoThi::timCanh(int dinhDau, int dinhCuoi) const {
    auto viTriDanhSachKe = danhSachKe_.find(dinhDau);
    if (viTriDanhSachKe == danhSachKe_.end()) {
        return -1;
    }

    for (int maCanh : viTriDanhSachKe->second) {
        auto viTriCanh = danhSachCanh_.find(maCanh);
        if (viTriCanh != danhSachCanh_.end() && viTriCanh->second.layDinhConLai(dinhDau) == dinhCuoi) {
            return maCanh;
        }
    }

    return -1;
}

vector<int> DoThi::danhSachMaDinh() const {
    vector<int> danhSachMa;
    danhSachMa.reserve(danhSachDinh_.size());
    for (const auto& phanTu : danhSachDinh_) {
        danhSachMa.push_back(phanTu.first);
    }
    return danhSachMa;
}

vector<int> DoThi::layDanhSachMaCanh() const {
    vector<int> danhSachMa;
    danhSachMa.reserve(danhSachCanh_.size());
    for (const auto& phanTu : danhSachCanh_) {
        danhSachMa.push_back(phanTu.first);
    }
    return danhSachMa;
}

int DoThi::timDinhGan(Diem diem, double banKinh) const {
    int maDinhGanNhat = -1;
    double khoangCachGanNhat = banKinh;

    for (const auto& phanTu : danhSachDinh_) {
        const double khoangCachHienTai = khoangCach(phanTu.second.layToaDo(), diem);
        if (khoangCachHienTai <= khoangCachGanNhat) {
            khoangCachGanNhat = khoangCachHienTai;
            maDinhGanNhat = phanTu.first;
        }
    }

    return maDinhGanNhat;
}

bool DoThi::kiemTraBatBien() const {
    if (danhSachKe_.size() != danhSachDinh_.size()) {
        return false;
    }

    set<pair<int, int>> cacCapDinhDaKiemTra;
    for (const auto& phanTu : danhSachCanh_) {
        const Canh& canhHienTai = phanTu.second;
        if (canhHienTai.id != phanTu.first) {
            return false;
        }
        if (!coDinh(canhHienTai.u) || !coDinh(canhHienTai.v)) {
            return false;
        }
        if (canhHienTai.u == canhHienTai.v) {
            return false;
        }

        auto viTriDinhDau = danhSachKe_.find(canhHienTai.u);
        auto viTriDinhCuoi = danhSachKe_.find(canhHienTai.v);
        if (viTriDinhDau == danhSachKe_.end() || viTriDinhCuoi == danhSachKe_.end() ||
            !viTriDinhDau->second.count(canhHienTai.id) || !viTriDinhCuoi->second.count(canhHienTai.id)) {
            return false;
        }

        const auto capDinh = make_pair(min(canhHienTai.u, canhHienTai.v),
                                        max(canhHienTai.u, canhHienTai.v));
        if (!cacCapDinhDaKiemTra.insert(capDinh).second) {
            return false;
        }
        if (!(canhHienTai.lengthKm > 0.0) || !(canhHienTai.thoiGianGio > 0.0)) {
            return false;
        }
        if (fabs(canhHienTai.thoiGianGio - canhHienTai.lengthKm / canhHienTai.speedKmh) > 1e-12) {
            return false;
        }
    }

    for (const auto& phanTu : danhSachKe_) {
        if (!coDinh(phanTu.first)) {
            return false;
        }
        for (int maCanh : phanTu.second) {
            auto viTriCanh = danhSachCanh_.find(maCanh);
            if (viTriCanh == danhSachCanh_.end()) {
                return false;
            }
            if (viTriCanh->second.u != phanTu.first && viTriCanh->second.v != phanTu.first) {
                return false;
            }
        }
    }

    return true;
}

void DoThi::xoaDuLieu() {
    danhSachDinh_.clear();
    danhSachCanh_.clear();
    danhSachKe_.clear();
    maDinhTiepTheo_ = 0;
    maCanhTiepTheo_ = 0;
    demNhanTuDong_ = 0;
    demGiaoLo_ = 0;
}
