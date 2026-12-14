#include "ambulance/station_placement.hpp"

#include <algorithm>

#include "ambulance/shortest_path.hpp"

using namespace std;

const double SAI_SO_SO_SANH = 1e-12;

void timToHopTram(const MaTranKhoangCach& maTranThoiGian,
                  int soTramCanDat, int viTriBatDau,
                  vector<int>& cacViTriTramDangChon,
                  vector<vector<double>>& thoiGianDenTramGanNhat,
                  vector<int>& phuongAnTotNhat,
                  double& thoiGianXaNhatTotNhat) {
    const int soLuongDinh = maTranThoiGian.soLuongDinh();
    const int soTramDaChon = cacViTriTramDangChon.size();

    if (soTramDaChon == soTramCanDat) {
        double thoiGianXaNhatHienTai = 0.0;

        for (int i = 0; i < soLuongDinh; ++i) {
            const double thoiGian =
                thoiGianDenTramGanNhat[soTramDaChon][i];
            thoiGianXaNhatHienTai = max(
                thoiGianXaNhatHienTai, thoiGian);
        }

        if (phuongAnTotNhat.empty() ||
            thoiGianXaNhatHienTai <
                thoiGianXaNhatTotNhat - SAI_SO_SO_SANH) {
            thoiGianXaNhatTotNhat = thoiGianXaNhatHienTai;
            phuongAnTotNhat = cacViTriTramDangChon;
        }

        return;
    }

    const int soTramConThieu = soTramCanDat - soTramDaChon;
    const int viTriTramCuoi = soLuongDinh - soTramConThieu;

    for (int chiSoTram = viTriBatDau;
         chiSoTram <= viTriTramCuoi;
         ++chiSoTram) {
        for (int chiSoDinh = 0;
             chiSoDinh < soLuongDinh;
             ++chiSoDinh) {
            const double thoiGianCu =
                thoiGianDenTramGanNhat[soTramDaChon][chiSoDinh];
            const double thoiGianMoi =
                maTranThoiGian.thoiGian[chiSoTram][chiSoDinh];

            thoiGianDenTramGanNhat[soTramDaChon + 1][chiSoDinh] =
                min(thoiGianCu, thoiGianMoi);
        }

        cacViTriTramDangChon.push_back(chiSoTram);

        timToHopTram(
            maTranThoiGian,
            soTramCanDat,
            chiSoTram + 1,
            cacViTriTramDangChon,
            thoiGianDenTramGanNhat,
            phuongAnTotNhat,
            thoiGianXaNhatTotNhat
        );

        cacViTriTramDangChon.pop_back();
    }
}

bool tinhViTriDatTramChinhXac(const DoThi& doThi, int soTramCanDat,
                              KetQuaDatTramChinhXac& ketQua) {
    ketQua = KetQuaDatTramChinhXac();

    const int soLuongDinh = doThi.soLuongDinh();
    if (soLuongDinh == 0) {
        return false;
    }

    if (soTramCanDat < 1 || soTramCanDat > soLuongDinh) {
        return false;
    }

    MaTranKhoangCach maTranThoiGian;
    const bool taoMaTranThanhCong =
        dijkstraTatCaCapDinh(doThi, maTranThoiGian);
    if (!taoMaTranThanhCong) {
        return false;
    }

    vector<int> cacViTriTramDangChon;
    vector<int> phuongAnTotNhat;

    const int soLuongDinhTrongMaTran = maTranThoiGian.soLuongDinh();
    vector<vector<double>> thoiGianDenTramGanNhat(
        soTramCanDat + 1,
        vector<double>(soLuongDinhTrongMaTran, THOI_GIAN_VO_CUNG)
    );

    double thoiGianXaNhatTotNhat = THOI_GIAN_VO_CUNG;

    timToHopTram(
        maTranThoiGian,
        soTramCanDat,
        0,
        cacViTriTramDangChon,
        thoiGianDenTramGanNhat,
        phuongAnTotNhat,
        thoiGianXaNhatTotNhat
    );

    if (phuongAnTotNhat.empty() ||
        thoiGianXaNhatTotNhat >= THOI_GIAN_VO_CUNG) {
        return false;
    }

    ketQua.chinhXac = true;
    ketQua.thoiGianLonNhatPhut = thoiGianXaNhatTotNhat;

    for (int chiSoTram : phuongAnTotNhat) {
        const int maTram = maTranThoiGian.danhSachMaDinh[chiSoTram];
        ketQua.danhSachMaTram.push_back(maTram);
    }

    for (int chiSoDinh = 0;
         chiSoDinh < soLuongDinhTrongMaTran;
         ++chiSoDinh) {
        int maTramGanNhat = -1;
        double thoiGianGanNhat = THOI_GIAN_VO_CUNG;

        for (int chiSoTram : phuongAnTotNhat) {
            const double thoiGian =
                maTranThoiGian.thoiGian[chiSoTram][chiSoDinh];

            if (thoiGian < thoiGianGanNhat) {
                thoiGianGanNhat = thoiGian;
                maTramGanNhat =
                    maTranThoiGian.danhSachMaDinh[chiSoTram];
            }
        }

        PhanCongTram phanCong;
        phanCong.maDinh = maTranThoiGian.danhSachMaDinh[chiSoDinh];
        phanCong.maTram = maTramGanNhat;
        phanCong.thoiGianPhut = thoiGianGanNhat;
        ketQua.danhSachPhanCong.push_back(phanCong);
    }

    return true;
}
