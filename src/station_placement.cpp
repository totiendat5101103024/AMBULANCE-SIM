#include "ambulance/station_placement.hpp"

#include <algorithm>

#include "ambulance/road_type.hpp"
#include "ambulance/shortest_path.hpp"

using namespace std;

const double SAI_SO_SO_SANH = 1e-12;

// Thu cac to hop k dinh lam tram bang de quy.
void timToHopTram(const MaTranKhoangCach& maTranThoiGian, int soTramCanDat,
                    int viTriBatDau, vector<int>& cacViTriTramDangChon,
                    vector<vector<double>>& thoiGianDenTramGanNhat,
                    vector<int>& phuongAnTotNhat, double& thoiGianXaNhatTotNhat) {
    const int soLuongDinh = maTranThoiGian.soLuongDinh();
    const int soTramDaChon = cacViTriTramDangChon.size();

    // Da chon du k tram: tinh thoi gian xa nhat den tram gan nhat.
    if (soTramDaChon == soTramCanDat) {
        double thoiGianXaNhatHienTai = 0.0;

        for (int chiSoDinh = 0; chiSoDinh < soLuongDinh; chiSoDinh++) {
            thoiGianXaNhatHienTai = max(
                thoiGianXaNhatHienTai,
                thoiGianDenTramGanNhat[soTramDaChon][chiSoDinh]
            );
        }

        if (phuongAnTotNhat.empty() ||
            thoiGianXaNhatHienTai < thoiGianXaNhatTotNhat - SAI_SO_SO_SANH) {
            thoiGianXaNhatTotNhat = thoiGianXaNhatHienTai;
            phuongAnTotNhat = cacViTriTramDangChon;
        }
        return;
    }

    // Thu tung dinh lam tram tiep theo. Chi chon index lon hon tram truoc.
    for (int chiSoTram = viTriBatDau;
         chiSoTram <= soLuongDinh - (soTramCanDat - soTramDaChon);
         chiSoTram++) {

        for (int chiSoDinh = 0; chiSoDinh < soLuongDinh; chiSoDinh++) {
            thoiGianDenTramGanNhat[soTramDaChon + 1][chiSoDinh] = min(
                thoiGianDenTramGanNhat[soTramDaChon][chiSoDinh],
                maTranThoiGian.thoiGian[chiSoTram][chiSoDinh]
            );
        }

        cacViTriTramDangChon.push_back(chiSoTram);

        timToHopTram(
            maTranThoiGian, soTramCanDat, chiSoTram + 1,
            cacViTriTramDangChon, thoiGianDenTramGanNhat,
            phuongAnTotNhat, thoiGianXaNhatTotNhat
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
    if (!dijkstraTatCaCapDinh(doThi, maTranThoiGian)) {
        return false;
    }

    vector<int> cacViTriTramDangChon;
    vector<int> phuongAnTotNhat;
    vector<vector<double>> thoiGianDenTramGanNhat(
        soTramCanDat + 1,
        vector<double>(maTranThoiGian.soLuongDinh(), THOI_GIAN_VO_CUNG)
    );
    double thoiGianXaNhatTotNhat = THOI_GIAN_VO_CUNG;

    timToHopTram(
        maTranThoiGian, soTramCanDat, 0, cacViTriTramDangChon,
        thoiGianDenTramGanNhat, phuongAnTotNhat, thoiGianXaNhatTotNhat
    );

    if (phuongAnTotNhat.empty() || thoiGianXaNhatTotNhat >= THOI_GIAN_VO_CUNG) {
        // Tu choi neu khong co nghiem huu han phu moi node.
        // Khong bo qua node bi co lap va khong coi THOI_GIAN_VO_CUNG la nghiem hop le.
        return false;
    }

    ketQua.chinhXac = true;
    ketQua.thoiGianLonNhatPhut = thoiGianXaNhatTotNhat * SO_PHUT_MOI_GIO;

    for (int chiSoTram : phuongAnTotNhat) {
        ketQua.danhSachMaTram.push_back(maTranThoiGian.danhSachMaDinh[chiSoTram]);
    }

    for (int chiSoDinh = 0; chiSoDinh < maTranThoiGian.soLuongDinh(); chiSoDinh++) {
        int maTramGanNhat = -1;
        double thoiGianGanNhat = THOI_GIAN_VO_CUNG;

        // Cac tram da theo thu tu tang dan; dung '<' de uu tien node ID nho hon.
        for (int chiSoTram : phuongAnTotNhat) {
            double thoiGian = maTranThoiGian.thoiGian[chiSoTram][chiSoDinh];

            if (thoiGian < thoiGianGanNhat) {
                thoiGianGanNhat = thoiGian;
                maTramGanNhat = maTranThoiGian.danhSachMaDinh[chiSoTram];
            }
        }

        PhanCongTram phanCong;
        phanCong.maDinh = maTranThoiGian.danhSachMaDinh[chiSoDinh];
        phanCong.maTram = maTramGanNhat;
        phanCong.thoiGianPhut = thoiGianGanNhat * SO_PHUT_MOI_GIO;
        ketQua.danhSachPhanCong.push_back(phanCong);
    }

    return true;
}
