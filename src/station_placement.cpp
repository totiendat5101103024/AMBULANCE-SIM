#include "ambulance/station_placement.hpp"

#include <algorithm>

#include "ambulance/road_type.hpp"
#include "ambulance/shortest_path.hpp"

using namespace std;

const double SAI_SO_SO_SANH = 1e-12;

// Thu cac to hop k dinh lam tram bang de quy.
void searchStations(const DistanceMatrix& maTranThoiGian, int soTramCanDat,
                    int viTriBatDau, vector<int>& cacViTriTramDangChon,
                    vector<vector<double>>& thoiGianDenTramGanNhat,
                    vector<int>& phuongAnTotNhat, double& thoiGianXaNhatTotNhat) {
    const int soLuongDinh = maTranThoiGian.size();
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
                maTranThoiGian.time[chiSoTram][chiSoDinh]
            );
        }

        cacViTriTramDangChon.push_back(chiSoTram);

        searchStations(
            maTranThoiGian, soTramCanDat, chiSoTram + 1,
            cacViTriTramDangChon, thoiGianDenTramGanNhat,
            phuongAnTotNhat, thoiGianXaNhatTotNhat
        );

        cacViTriTramDangChon.pop_back();
    }
}


bool calculateStationPlacement(const Graph& doThi, int soTramCanDat,
                               ExactPlacementResult& ketQua) {
    ketQua = ExactPlacementResult();

    const int soLuongDinh = doThi.nodeCount();
    if (soLuongDinh == 0) {
        return false;
    }
    if (soTramCanDat < 1 || soTramCanDat > soLuongDinh) {
        return false;
    }

    DistanceMatrix maTranThoiGian;
    if (!allPairsDijkstra(doThi, maTranThoiGian)) {
        return false;
    }

    vector<int> cacViTriTramDangChon;
    vector<int> phuongAnTotNhat;
    vector<vector<double>> thoiGianDenTramGanNhat(
        soTramCanDat + 1,
        vector<double>(maTranThoiGian.size(), INFINITE_TIME)
    );
    double thoiGianXaNhatTotNhat = INFINITE_TIME;

    searchStations(
        maTranThoiGian, soTramCanDat, 0, cacViTriTramDangChon,
        thoiGianDenTramGanNhat, phuongAnTotNhat, thoiGianXaNhatTotNhat
    );

    if (phuongAnTotNhat.empty() || thoiGianXaNhatTotNhat >= INFINITE_TIME) {
        // Tu choi neu khong co nghiem huu han phu moi node.
        // Khong bo qua node bi co lap va khong coi INFINITE_TIME la nghiem hop le.
        return false;
    }

    ketQua.exact = true;
    ketQua.maxTimeMin = thoiGianXaNhatTotNhat * MINUTES_PER_HOUR;

    for (int chiSoTram : phuongAnTotNhat) {
        ketQua.stationNodeIds.push_back(maTranThoiGian.nodeIds[chiSoTram]);
    }

    for (int chiSoDinh = 0; chiSoDinh < maTranThoiGian.size(); chiSoDinh++) {
        int maTramGanNhat = -1;
        double thoiGianGanNhat = INFINITE_TIME;

        // Cac tram da theo thu tu tang dan; dung '<' de uu tien node ID nho hon.
        for (int chiSoTram : phuongAnTotNhat) {
            double thoiGian = maTranThoiGian.time[chiSoTram][chiSoDinh];

            if (thoiGian < thoiGianGanNhat) {
                thoiGianGanNhat = thoiGian;
                maTramGanNhat = maTranThoiGian.nodeIds[chiSoTram];
            }
        }

        StationAssignment phanCong;
        phanCong.nodeId = maTranThoiGian.nodeIds[chiSoDinh];
        phanCong.stationNodeId = maTramGanNhat;
        phanCong.timeMin = thoiGianGanNhat * MINUTES_PER_HOUR;
        ketQua.assignments.push_back(phanCong);
    }

    return true;
}
