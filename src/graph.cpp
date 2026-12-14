#include "ambulance/graph.hpp"

#include <algorithm>
#include <cmath>

using namespace std;

string taoNhan(int chiSo) {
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
        const string nhan = taoNhan(demNhanTuDong_);
        ++demNhanTuDong_;

        if (nhan == "I") {
            continue;
        }

        bool nhanDaDuocSuDung = false;
        for (const Dinh& dinh : danhSachDinh_) {
            if (dinh.dangHoatDong && dinh.nhan == nhan) {
                nhanDaDuocSuDung = true;
                break;
            }
        }

        if (!nhanDaDuocSuDung) {
            return nhan;
        }
    }
}

bool DoThi::themDinh(double toaDoX, double toaDoY, int& maDinhMoi) {
    const string nhan = nhanTuDongTiepTheo();
    return themDinh(toaDoX, toaDoY, nhan, false, maDinhMoi);
}

bool DoThi::themDinh(double toaDoX, double toaDoY, const string& nhan,
                     bool laGiaoLo, int& maDinhMoi) {
    maDinhMoi = -1;

    if (!isfinite(toaDoX) || !isfinite(toaDoY)) {
        return false;
    }

    Diem viTriMoi;
    viTriMoi.x = toaDoX;
    viTriMoi.y = toaDoY;

    for (const Dinh& dinh : danhSachDinh_) {
        if (!dinh.dangHoatDong) {
            continue;
        }

        if (cungMotDiem(dinh.layToaDo(), viTriMoi)) {
            return false;
        }
    }

    Dinh dinhMoi;
    dinhMoi.id = maDinhTiepTheo_;
    dinhMoi.nhan = nhan;
    dinhMoi.x = toaDoX;
    dinhMoi.y = toaDoY;
    dinhMoi.laGiaoLo = laGiaoLo;
    dinhMoi.dangHoatDong = true;

    danhSachDinh_.push_back(dinhMoi);

    const int soChiSoDinh = maDinhTiepTheo_ + 1;
    for (vector<double>& hang : maTranTrongSo_) {
        hang.push_back(THOI_GIAN_VO_CUNG);
    }

    vector<double> hangMoi(soChiSoDinh, THOI_GIAN_VO_CUNG);
    hangMoi[maDinhTiepTheo_] = 0.0;
    maTranTrongSo_.push_back(hangMoi);

    maDinhMoi = maDinhTiepTheo_;
    ++maDinhTiepTheo_;
    ++soLuongDinh_;
    return true;
}

bool DoThi::diChuyenDinh(int maDinh, double toaDoX, double toaDoY,
                         bool tinhLaiCanh) {
    if (!isfinite(toaDoX) || !isfinite(toaDoY)) {
        return false;
    }

    if (!coDinh(maDinh)) {
        return false;
    }

    Diem viTriMoi;
    viTriMoi.x = toaDoX;
    viTriMoi.y = toaDoY;

    for (const Dinh& dinh : danhSachDinh_) {
        if (!dinh.dangHoatDong || dinh.id == maDinh) {
            continue;
        }

        if (cungMotDiem(dinh.layToaDo(), viTriMoi)) {
            return false;
        }
    }

    danhSachDinh_[maDinh].x = toaDoX;
    danhSachDinh_[maDinh].y = toaDoY;

    if (tinhLaiCanh) {
        for (Canh& canh : danhSachCanh_) {
            if (!canh.dangHoatDong) {
                continue;
            }

            if (canh.u != maDinh && canh.v != maDinh) {
                continue;
            }

            const Dinh& dinhDau = danhSachDinh_[canh.u];
            const Dinh& dinhCuoi = danhSachDinh_[canh.v];
            const double khoangCachPixel = khoangCach(
                dinhDau.layToaDo(), dinhCuoi.layToaDo());

            canh.lengthKm = max(1e-4, doiPixelSangKm(khoangCachPixel));
            canh.thoiGianPhut = tinhThoiGianDiPhut(
                canh.lengthKm, canh.speedKmh);

            maTranTrongSo_[canh.u][canh.v] = canh.thoiGianPhut;
            maTranTrongSo_[canh.v][canh.u] = canh.thoiGianPhut;
        }
    }

    return true;
}

bool DoThi::xoaDinh(int maDinh) {
    if (!coDinh(maDinh)) {
        return false;
    }

    for (Canh& canh : danhSachCanh_) {
        if (!canh.dangHoatDong) {
            continue;
        }

        if (canh.u == maDinh || canh.v == maDinh) {
            canh.dangHoatDong = false;
            --soLuongCanh_;
        }
    }

    for (int i = 0; i < maDinhTiepTheo_; ++i) {
        maTranTrongSo_[maDinh][i] = THOI_GIAN_VO_CUNG;
        maTranTrongSo_[i][maDinh] = THOI_GIAN_VO_CUNG;
    }

    danhSachDinh_[maDinh].dangHoatDong = false;
    --soLuongDinh_;
    return true;
}

bool DoThi::themCanh(int dinhDau, int dinhCuoi, LoaiDuong loaiDuong,
                     double chieuDaiKm, double tocDoKmH, int& maCanhMoi) {
    maCanhMoi = -1;

    if (!coDinh(dinhDau) || !coDinh(dinhCuoi) || dinhDau == dinhCuoi) {
        return false;
    }

    const double tocDoMacDinh = tocDoMacDinhKmH(loaiDuong);
    if (!isfinite(tocDoMacDinh) || tocDoMacDinh <= 0.0) {
        return false;
    }

    if (!isfinite(tocDoKmH)) {
        return false;
    }

    if (tocDoKmH <= 0.0) {
        tocDoKmH = tocDoMacDinh;
    }

    if (chieuDaiKm <= 0.0) {
        const double khoangCachPixel = khoangCach(
            danhSachDinh_[dinhDau].layToaDo(),
            danhSachDinh_[dinhCuoi].layToaDo());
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
    canhMoi.thoiGianPhut = tinhThoiGianDiPhut(
        chieuDaiKm, tocDoKmH);
    canhMoi.dangHoatDong = true;

    danhSachCanh_.push_back(canhMoi);
    maTranTrongSo_[dinhDau][dinhCuoi] = canhMoi.thoiGianPhut;
    maTranTrongSo_[dinhCuoi][dinhDau] = canhMoi.thoiGianPhut;

    maCanhMoi = maCanhTiepTheo_;
    ++maCanhTiepTheo_;
    ++soLuongCanh_;
    return true;
}

bool DoThi::themCanhCoThoiGian(int dinhDau, int dinhCuoi,
                               LoaiDuong loaiDuong, double chieuDaiKm,
                               double thoiGianPhut, int& maCanhMoi) {
    maCanhMoi = -1;

    if (!coDinh(dinhDau) || !coDinh(dinhCuoi) || dinhDau == dinhCuoi) {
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

    const double tocDoKmH = chieuDaiKm * SO_PHUT_MOI_GIO / thoiGianPhut;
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
    canhMoi.thoiGianPhut = thoiGianPhut;
    canhMoi.dangHoatDong = true;

    danhSachCanh_.push_back(canhMoi);
    maTranTrongSo_[dinhDau][dinhCuoi] = thoiGianPhut;
    maTranTrongSo_[dinhCuoi][dinhDau] = thoiGianPhut;

    maCanhMoi = maCanhTiepTheo_;
    ++maCanhTiepTheo_;
    ++soLuongCanh_;
    return true;
}

bool DoThi::xoaCanh(int maCanh) {
    if (!coCanh(maCanh)) {
        return false;
    }

    const Canh& canh = danhSachCanh_[maCanh];
    maTranTrongSo_[canh.u][canh.v] = THOI_GIAN_VO_CUNG;
    maTranTrongSo_[canh.v][canh.u] = THOI_GIAN_VO_CUNG;

    danhSachCanh_[maCanh].dangHoatDong = false;
    --soLuongCanh_;
    return true;
}

bool DoThi::layDinh(int maDinh, Dinh& ketQua) const {
    ketQua = Dinh();

    if (!coDinh(maDinh)) {
        return false;
    }

    ketQua = danhSachDinh_[maDinh];
    return true;
}

bool DoThi::layCanh(int maCanh, Canh& ketQua) const {
    ketQua = Canh();

    if (!coCanh(maCanh)) {
        return false;
    }

    ketQua = danhSachCanh_[maCanh];
    return true;
}


bool DoThi::coDinh(int maDinh) const {
    if (maDinh < 0 || maDinh >= maDinhTiepTheo_) {
        return false;
    }

    return danhSachDinh_[maDinh].dangHoatDong;
}

bool DoThi::coCanh(int maCanh) const {
    if (maCanh < 0 || maCanh >= maCanhTiepTheo_) {
        return false;
    }

    return danhSachCanh_[maCanh].dangHoatDong;
}

int DoThi::timCanh(int dinhDau, int dinhCuoi) const {
    if (!coDinh(dinhDau) || !coDinh(dinhCuoi)) {
        return -1;
    }

    for (const Canh& canh : danhSachCanh_) {
        if (!canh.dangHoatDong) {
            continue;
        }

        if ((canh.u == dinhDau && canh.v == dinhCuoi) ||
            (canh.u == dinhCuoi && canh.v == dinhDau)) {
            return canh.id;
        }
    }

    return -1;
}

double DoThi::layTrongSo(int dinhDau, int dinhCuoi) const {
    if (!coDinh(dinhDau) || !coDinh(dinhCuoi)) {
        return THOI_GIAN_VO_CUNG;
    }

    return maTranTrongSo_[dinhDau][dinhCuoi];
}

vector<int> DoThi::danhSachMaDinh() const {
    vector<int> ketQua;

    for (const Dinh& dinh : danhSachDinh_) {
        if (dinh.dangHoatDong) {
            ketQua.push_back(dinh.id);
        }
    }

    return ketQua;
}

vector<int> DoThi::layDanhSachMaCanh() const {
    vector<int> ketQua;

    for (const Canh& canh : danhSachCanh_) {
        if (canh.dangHoatDong) {
            ketQua.push_back(canh.id);
        }
    }

    return ketQua;
}

bool DoThi::kiemTraBatBien() const {
    const int soChiSoDinhTrongVector = danhSachDinh_.size();
    const int soChiSoCanhTrongVector = danhSachCanh_.size();
    const int soHangMaTran = maTranTrongSo_.size();

    if (soChiSoDinhTrongVector != maDinhTiepTheo_) {
        return false;
    }

    if (soChiSoCanhTrongVector != maCanhTiepTheo_) {
        return false;
    }

    if (soHangMaTran != maDinhTiepTheo_) {
        return false;
    }

    int soDinhHoatDong = 0;
    int soCanhHoatDong = 0;

    vector<vector<bool>> coCanhTrongDoThi(
        maDinhTiepTheo_, vector<bool>(maDinhTiepTheo_, false));

    for (int u = 0; u < maDinhTiepTheo_; ++u) {
        const int soCot = maTranTrongSo_[u].size();
        if (soCot != maDinhTiepTheo_) {
            return false;
        }

        if (danhSachDinh_[u].id != u) {
            return false;
        }

        if (danhSachDinh_[u].dangHoatDong) {
            ++soDinhHoatDong;

            if (!isfinite(danhSachDinh_[u].x) ||
                !isfinite(danhSachDinh_[u].y)) {
                return false;
            }

            if (maTranTrongSo_[u][u] != 0.0) {
                return false;
            }
        } else {
            if (maTranTrongSo_[u][u] != THOI_GIAN_VO_CUNG) {
                return false;
            }
        }

        for (int v = 0; v < maDinhTiepTheo_; ++v) {
            if (maTranTrongSo_[u][v] != maTranTrongSo_[v][u]) {
                return false;
            }

            if (!danhSachDinh_[u].dangHoatDong ||
                !danhSachDinh_[v].dangHoatDong) {
                if (maTranTrongSo_[u][v] != THOI_GIAN_VO_CUNG) {
                    return false;
                }
            }
        }
    }

    for (int maCanh = 0; maCanh < maCanhTiepTheo_; ++maCanh) {
        const Canh& canh = danhSachCanh_[maCanh];

        if (canh.id != maCanh) {
            return false;
        }

        if (!canh.dangHoatDong) {
            continue;
        }

        ++soCanhHoatDong;

        if (!coDinh(canh.u) || !coDinh(canh.v) || canh.u == canh.v) {
            return false;
        }

        if (!isfinite(canh.lengthKm) || canh.lengthKm <= 0.0) {
            return false;
        }

        if (!isfinite(canh.speedKmh) || canh.speedKmh <= 0.0) {
            return false;
        }

        if (!isfinite(canh.thoiGianPhut) || canh.thoiGianPhut <= 0.0) {
            return false;
        }

        if (coCanhTrongDoThi[canh.u][canh.v]) {
            return false;
        }

        coCanhTrongDoThi[canh.u][canh.v] = true;
        coCanhTrongDoThi[canh.v][canh.u] = true;

        if (fabs(maTranTrongSo_[canh.u][canh.v] - canh.thoiGianPhut) > 1e-12) {
            return false;
        }

        const double thoiGianTheoTocDo = tinhThoiGianDiPhut(
            canh.lengthKm, canh.speedKmh);

        if (fabs(canh.thoiGianPhut - thoiGianTheoTocDo) > 1e-12) {
            return false;
        }
    }

    if (soDinhHoatDong != soLuongDinh_) {
        return false;
    }

    if (soCanhHoatDong != soLuongCanh_) {
        return false;
    }

    for (int u = 0; u < maDinhTiepTheo_; ++u) {
        for (int v = u + 1; v < maDinhTiepTheo_; ++v) {
            const bool coTrongSo =
                maTranTrongSo_[u][v] < THOI_GIAN_VO_CUNG;
            const bool coCanh = coCanhTrongDoThi[u][v];

            if (coTrongSo != coCanh) {
                return false;
            }
        }
    }

    return true;
}

void DoThi::xoaDuLieu() {
    danhSachDinh_.clear();
    danhSachCanh_.clear();
    maTranTrongSo_.clear();

    soLuongDinh_ = 0;
    soLuongCanh_ = 0;
    maDinhTiepTheo_ = 0;
    maCanhTiepTheo_ = 0;
    demNhanTuDong_ = 0;
}
