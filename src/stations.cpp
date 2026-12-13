#include "ambulance/stations.hpp"

#include <algorithm>

using namespace std;



bool soSanhTramTheoSoThuTu(const Tram& tramBenTrai, const Tram& tramBenPhai) {
    return tramBenTrai.soThuTu < tramBenPhai.soThuTu;
}


bool quanLyTram::kiemTraSoXe(int soLuongXe) const {
    if (soLuongXe < SO_XE_TOI_THIEU || soLuongXe > SO_XE_TOI_DA) {
        return false;
    }

    return true;
}

bool quanLyTram::themTram(const DoThi& doThi, int maDinh, int soLuongXe) {

    if (!doThi.coDinh(maDinh)) {
        return false;
    }

    if (coTram(maDinh)) {
        return false;
    }

    if (!kiemTraSoXe(soLuongXe)) {
        return false;
    }

    Tram tramMoi;
    tramMoi.maDinh = maDinh;
    tramMoi.soThuTu = soThuTuTiepTheo_;
    tramMoi.sucChua = soLuongXe;
    tramMoi.xeSanSang = soLuongXe;

    danhSachTram_[maDinh] = tramMoi;
    ++soThuTuTiepTheo_;
    return true;
}

bool quanLyTram::xoaTram(int maDinh) {

    auto viTriTram = danhSachTram_.find(maDinh);
    if (viTriTram == danhSachTram_.end()) {
        return false;
    }

    danhSachTram_.erase(viTriTram);
    return true;
}

bool quanLyTram::datSoXe(int maDinh, int soLuongXe) {

    if (!kiemTraSoXe(soLuongXe)) {
        return false;
    }

    auto viTriTram = danhSachTram_.find(maDinh);
    if (viTriTram == danhSachTram_.end()) {
        return false;
    }

    viTriTram->second.sucChua = soLuongXe;
    viTriTram->second.xeSanSang = soLuongXe;
    return true;
}


vector<Tram> quanLyTram::layDanhSachTram() const {
    vector<Tram> ketQua;
    for (const auto& phanTu : danhSachTram_) {
        ketQua.push_back(phanTu.second);
    }

    sort(ketQua.begin(), ketQua.end(), soSanhTramTheoSoThuTu);
    return ketQua;
}

int quanLyTram::tongSucChua() const {
    int tongSoXe = 0;
    for (const auto& phanTu : danhSachTram_) {
        tongSoXe += phanTu.second.sucChua;
    }
    return tongSoXe;
}

int quanLyTram::tongXeSanSang() const {
    int tongSoXe = 0;
    for (const auto& phanTu : danhSachTram_) {
        tongSoXe += phanTu.second.xeSanSang;
    }
    return tongSoXe;
}

bool quanLyTram::suDungXe(int maDinh, int soLuong) {

    auto viTriTram = danhSachTram_.find(maDinh);
    if (viTriTram == danhSachTram_.end()) {
        return false;
    }

    if (soLuong < 0 || soLuong > viTriTram->second.xeSanSang) {
        return false;
    }

    viTriTram->second.xeSanSang -= soLuong;
    return true;
}


void quanLyTram::datLaiXeSanSang() {
    for (auto& phanTu : danhSachTram_) {
        phanTu.second.xeSanSang = phanTu.second.sucChua;
    }
}

void quanLyTram::dongBoVoiDoThi(const DoThi& doThi) {
    for (auto viTriTram = danhSachTram_.begin(); viTriTram != danhSachTram_.end();) {
        if (!doThi.coDinh(viTriTram->first)) {
            viTriTram = danhSachTram_.erase(viTriTram);
        } else {
            ++viTriTram;
        }
    }
}

void quanLyTram::xoaTatCaTram() {
    danhSachTram_.clear();
    soThuTuTiepTheo_ = 1;
}
