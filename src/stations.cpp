#include "ambulance/stations.hpp"

using namespace std;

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

    danhSachTram_.push_back(tramMoi);
    ++soThuTuTiepTheo_;
    return true;
}

bool quanLyTram::xoaTram(int maDinh) {
    const int soLuongTram = danhSachTram_.size();

    for (int i = 0; i < soLuongTram; ++i) {
        if (danhSachTram_[i].maDinh == maDinh) {
            danhSachTram_.erase(danhSachTram_.begin() + i);
            return true;
        }
    }

    return false;
}

bool quanLyTram::datSoXe(int maDinh, int soLuongXe) {
    if (!kiemTraSoXe(soLuongXe)) {
        return false;
    }

    const int soLuongTram = danhSachTram_.size();
    for (int i = 0; i < soLuongTram; ++i) {
        if (danhSachTram_[i].maDinh == maDinh) {
            danhSachTram_[i].sucChua = soLuongXe;
            danhSachTram_[i].xeSanSang = soLuongXe;
            return true;
        }
    }

    return false;
}

bool quanLyTram::coTram(int maDinh) const {
    const int soLuongTram = danhSachTram_.size();

    for (int i = 0; i < soLuongTram; ++i) {
        if (danhSachTram_[i].maDinh == maDinh) {
            return true;
        }
    }

    return false;
}

vector<Tram> quanLyTram::layDanhSachTram() const {
    const vector<Tram> result = danhSachTram_;
    return result;
}

int quanLyTram::tongSucChua() const {
    int tongSoXe = 0;
    const int soLuongTram = danhSachTram_.size();

    for (int i = 0; i < soLuongTram; ++i) {
        tongSoXe += danhSachTram_[i].sucChua;
    }

    return tongSoXe;
}

int quanLyTram::tongXeSanSang() const {
    int tongSoXe = 0;
    const int soLuongTram = danhSachTram_.size();

    for (int i = 0; i < soLuongTram; ++i) {
        tongSoXe += danhSachTram_[i].xeSanSang;
    }

    return tongSoXe;
}

bool quanLyTram::suDungXe(int maDinh, int soLuong) {
    const int soLuongTram = danhSachTram_.size();

    for (int i = 0; i < soLuongTram; ++i) {
        if (danhSachTram_[i].maDinh != maDinh) {
            continue;
        }

        if (soLuong < 0 || soLuong > danhSachTram_[i].xeSanSang) {
            return false;
        }

        danhSachTram_[i].xeSanSang -= soLuong;
        return true;
    }

    return false;
}

void quanLyTram::datLaiXeSanSang() {
    const int soLuongTram = danhSachTram_.size();

    for (int i = 0; i < soLuongTram; ++i) {
        danhSachTram_[i].xeSanSang = danhSachTram_[i].sucChua;
    }
}

void quanLyTram::dongBoVoiDoThi(const DoThi& doThi) {
    int i = 0;
    int soLuongTram = danhSachTram_.size();

    while (i < soLuongTram) {
        if (!doThi.coDinh(danhSachTram_[i].maDinh)) {
            danhSachTram_.erase(danhSachTram_.begin() + i);
            --soLuongTram;
        } else {
            ++i;
        }
    }
}

void quanLyTram::xoaTatCaTram() {
    danhSachTram_.clear();
    soThuTuTiepTheo_ = 1;
}
