#include "ambulance/dispatch.hpp"

#include <algorithm>

using namespace std;


string incidentStatusName(IncidentStatus trangThai) {
    return trangThai == IncidentStatus::Resolved ? "RESOLVED" : "ACTIVE";
}


struct DispatchPair {
    double arrivalTimeMin;
    int stationIndex;
    int accidentIndex;
};

bool compareDispatchPair(const DispatchPair& capTrai, const DispatchPair& capPhai) {
    if (capTrai.arrivalTimeMin != capPhai.arrivalTimeMin) {
        return capTrai.arrivalTimeMin < capPhai.arrivalTimeMin;
    }
    if (capTrai.stationIndex != capPhai.stationIndex) {
        return capTrai.stationIndex < capPhai.stationIndex;
    }
    return capTrai.accidentIndex < capPhai.accidentIndex;
}

string formatVehicleCode(int soThuTuToanCuc) {
    string chuoiSo = to_string(soThuTuToanCuc);
    if (soThuTuToanCuc < 10) {
        chuoiSo = "0" + chuoiSo;
    }
    return "AMB-" + chuoiSo;
}


// Greedy toàn cục: sắp mọi cặp (trạm, tai nạn) theo thời gian tăng dần, sau đó
// lấy tối đa số xe còn lại của trạm cho nhu cầu còn lại của tai nạn.
// Giữ đúng ngữ nghĩa allocateGreedy() của bản gốc.
// Độ phức tạp: O(S*A log(S*A)).
vector<vector<int>> allocateGreedy(const vector<vector<double>>& maTranThoiGian,
                                   vector<int> soXeConLai, vector<int> soXeCan) {
    const int soLuongTram = maTranThoiGian.size();
    const int soLuongTaiNan = soXeCan.size();
    vector<vector<int>> phanCongXe(soLuongTram, vector<int>(soLuongTaiNan, 0));
    vector<DispatchPair> danhSachCapTramTaiNan;

    for (int chiSoTram = 0; chiSoTram < soLuongTram; ++chiSoTram) {
        for (int taiNan = 0; taiNan < soLuongTaiNan; ++taiNan) {
            if (soXeCan[taiNan] > 0 && maTranThoiGian[chiSoTram][taiNan] < INFINITE_TIME) {
                danhSachCapTramTaiNan.push_back({maTranThoiGian[chiSoTram][taiNan], chiSoTram, taiNan});
            }
        }
    }

    sort(danhSachCapTramTaiNan.begin(), danhSachCapTramTaiNan.end(), compareDispatchPair);

    for (const auto& capPhanCong : danhSachCapTramTaiNan) {
        const int chiSoTram = capPhanCong.stationIndex;
        const int taiNan = capPhanCong.accidentIndex;
        const int soXeDuocPhanCong = min(soXeCan[taiNan], soXeConLai[chiSoTram]);
        if (soXeDuocPhanCong <= 0) continue;

        phanCongXe[chiSoTram][taiNan] += soXeDuocPhanCong;
        soXeCan[taiNan] -= soXeDuocPhanCong;
        soXeConLai[chiSoTram] -= soXeDuocPhanCong;
    }

    return phanCongXe;
}


bool validateAccidents(const Graph& doThi, const vector<Accident>& danhSachTaiNan) {
    if (danhSachTaiNan.empty()) {
        return false;
    }

    int tongSoBenhNhanDangCho = 0;
    const int soLuongTaiNan = danhSachTaiNan.size();

    for (int i = 0; i < soLuongTaiNan; i++) {
        const Accident& taiNan = danhSachTaiNan[i];

        if (!doThi.hasNode(taiNan.nodeId)) {
            return false;
        }

        // Khong de hai tai nan cung nam tren mot node.
        for (int j = 0; j < i; j++) {
            if (danhSachTaiNan[j].nodeId == taiNan.nodeId) {
                return false;
            }
        }

        if (taiNan.totalPatients < 1) {
            return false;
        }
        if (taiNan.rescuedCount < 0 || taiNan.assignedCount < 0) {
            return false;
        }
        if (taiNan.rescuedCount + taiNan.assignedCount > taiNan.totalPatients) {
            return false;
        }

        tongSoBenhNhanDangCho += taiNan.waitingPatients();
    }

    return tongSoBenhNhanDangCho > 0;
}

bool planDispatch(const Graph& doThi, const StationRegistry& quanLyTram,
                  const vector<Accident>& danhSachTaiNan, DispatchPlan& ketQua) {
    ketQua = DispatchPlan();

    if (!validateAccidents(doThi, danhSachTaiNan)) {
        return false;
    }

    int tongSoBenhNhan = 0;
    for (const Accident& taiNan : danhSachTaiNan) {
        tongSoBenhNhan += taiNan.remainingPatients();
    }
    if (tongSoBenhNhan > quanLyTram.totalCapacity()) {
        return false;
    }

    vector<int> danhSachChiSoTaiNanHoatDong;
    const int soLuongTaiNan = danhSachTaiNan.size();
    for (int i = 0; i < soLuongTaiNan; ++i) {
        if (danhSachTaiNan[i].status() == IncidentStatus::Active &&
            danhSachTaiNan[i].waitingPatients() > 0) {
            danhSachChiSoTaiNanHoatDong.push_back(i);
        }
    }

    const vector<Station> danhSachTram = quanLyTram.list();
    const int soLuongTram = danhSachTram.size();
    const int soLuongTaiNanDangHoatDong = danhSachChiSoTaiNanHoatDong.size();

    if (soLuongTram == 0) {
        ketQua.warnings.push_back("Chưa có trạm cứu thương nào trên bản đồ");
    }

    vector<ShortestPathTree> cacCayDuongDi;
    cacCayDuongDi.reserve(danhSachChiSoTaiNanHoatDong.size());
    for (int chiSo : danhSachChiSoTaiNanHoatDong) {
        ShortestPathTree cayDuongDi;
        if (!dijkstra(doThi, danhSachTaiNan[chiSo].nodeId, cayDuongDi)) {
            ketQua = DispatchPlan();
            return false;
        }
        cacCayDuongDi.push_back(cayDuongDi);
    }

    vector<vector<double>> maTranThoiGian(soLuongTram, vector<double>(soLuongTaiNanDangHoatDong, INFINITE_TIME));
    vector<int> soXeConLai(soLuongTram, 0);
    vector<int> soXeCan(soLuongTaiNanDangHoatDong, 0);

    for (int chiSoTram = 0; chiSoTram < soLuongTram; ++chiSoTram) {
        soXeConLai[chiSoTram] = danhSachTram[chiSoTram].available;
        bool coTheDenItNhatMotTaiNan = false;
        for (int taiNan = 0; taiNan < soLuongTaiNanDangHoatDong; ++taiNan) {
            const double thoiGianGio = cacCayDuongDi[taiNan].dist.at(danhSachTram[chiSoTram].nodeId);
            maTranThoiGian[chiSoTram][taiNan] = thoiGianGio * MINUTES_PER_HOUR;
            if (maTranThoiGian[chiSoTram][taiNan] < INFINITE_TIME) coTheDenItNhatMotTaiNan = true;
        }

        if (!coTheDenItNhatMotTaiNan && danhSachTram[chiSoTram].available > 0) {
            Node nutTram;
            doThi.getNode(danhSachTram[chiSoTram].nodeId, nutTram);
            ketQua.warnings.push_back(danhSachTram[chiSoTram].name() + " (" + nutTram.label +
                                      ") không có đường tới điểm tai nạn đang hoạt động nào");
        }
    }

    for (int taiNan = 0; taiNan < soLuongTaiNanDangHoatDong; ++taiNan) {
        soXeCan[taiNan] = danhSachTaiNan[danhSachChiSoTaiNanHoatDong[taiNan]].waitingPatients();
        ketQua.totalVictims += soXeCan[taiNan];
    }

    vector<vector<int>> phanCongXe = allocateGreedy(maTranThoiGian, soXeConLai, soXeCan);

    for (const Accident& taiNan : danhSachTaiNan) {
        AccidentOutcome ketQuaTaiNan;
        ketQuaTaiNan.nodeId = taiNan.nodeId;
        ketQuaTaiNan.totalPatients = taiNan.totalPatients;
        ketQuaTaiNan.rescuedBefore = taiNan.rescuedCount;
        ketQuaTaiNan.status = taiNan.status();
        ketQua.accidents.push_back(ketQuaTaiNan);
    }

    vector<int> soXeBatDauCuaMoiTram(soLuongTram, 1);
    int soThuTuXeTiepTheo = 1;
    for (int chiSoTram = 0; chiSoTram < soLuongTram; ++chiSoTram) {
        soXeBatDauCuaMoiTram[chiSoTram] = soThuTuXeTiepTheo;
        soThuTuXeTiepTheo += danhSachTram[chiSoTram].capacity;
    }

    vector<int> soXeDaPhanCongTaiTram(soLuongTram, 0);
    vector<DispatchPair> thuTuPhanCong;
    for (int chiSoTram = 0; chiSoTram < soLuongTram; ++chiSoTram) {
        for (int taiNan = 0; taiNan < soLuongTaiNanDangHoatDong; ++taiNan) {
            if (phanCongXe[chiSoTram][taiNan] > 0) {
                thuTuPhanCong.push_back({maTranThoiGian[chiSoTram][taiNan], chiSoTram, taiNan});
            }
        }
    }
    sort(thuTuPhanCong.begin(), thuTuPhanCong.end(), compareDispatchPair);

    for (const auto& capPhanCong : thuTuPhanCong) {
        const double thoiGianDenNoi = capPhanCong.arrivalTimeMin;
        const int chiSoTram = capPhanCong.stationIndex;
        const int chiSoTaiNan = capPhanCong.accidentIndex;
        const int chiSoTaiNanGoc = danhSachChiSoTaiNanHoatDong[chiSoTaiNan];

        PathResult duongDiTuTaiNan;
        if (!pathFromTree(doThi, cacCayDuongDi[chiSoTaiNan], danhSachTram[chiSoTram].nodeId,
                          duongDiTuTaiNan)) {
            ketQua = DispatchPlan();
            return false;
        }
        const PathResult duongDiDenTaiNan = reversePath(duongDiTuTaiNan);

        for (int chiSoXe = 0; chiSoXe < phanCongXe[chiSoTram][chiSoTaiNan]; ++chiSoXe) {
            const int chiSoXeTaiTram =
                (danhSachTram[chiSoTram].capacity - danhSachTram[chiSoTram].available) +
                (++soXeDaPhanCongTaiTram[chiSoTram]);

            VehicleRoute loTrinh;
            loTrinh.stationNode = danhSachTram[chiSoTram].nodeId;
            loTrinh.stationNumber = danhSachTram[chiSoTram].number;
            loTrinh.vehicleIndex = chiSoXeTaiTram;
            loTrinh.vehicleId = formatVehicleCode(
                soXeBatDauCuaMoiTram[chiSoTram] + chiSoXeTaiTram - 1);
            loTrinh.accidentNode = danhSachTaiNan[chiSoTaiNanGoc].nodeId;
            loTrinh.accidentIndex = chiSoTaiNanGoc;
            loTrinh.path = duongDiDenTaiNan;

            ketQua.routes.push_back(loTrinh);
            ketQua.accidents[chiSoTaiNanGoc].assigned += 1;
            ketQua.totalDispatched += 1;
            ketQua.totalTimeMin += thoiGianDenNoi;
            ketQua.maxTimeMin = max(ketQua.maxTimeMin, thoiGianDenNoi);
        }
    }

    for (int taiNan = 0; taiNan < soLuongTaiNanDangHoatDong; ++taiNan) {
        const int chiSoTaiNanGoc = danhSachChiSoTaiNanHoatDong[taiNan];
        AccidentOutcome& ketQuaTaiNan = ketQua.accidents[chiSoTaiNanGoc];
        ketQuaTaiNan.unserved = soXeCan[taiNan] - ketQuaTaiNan.assigned;

        if (ketQuaTaiNan.unserved > 0) {
            ketQua.shortage = true;
            Node nutTaiNan;
            doThi.getNode(ketQuaTaiNan.nodeId, nutTaiNan);
            ketQua.warnings.push_back("Còn " + to_string(ketQuaTaiNan.unserved) +
                                      " nạn nhân chưa có xe tại điểm " + nutTaiNan.label);
        }
    }

    return true;
}

bool commitDispatch(StationRegistry& danhSachTram, vector<Accident>& danhSachTaiNan,
                    const DispatchPlan& keHoach) {
    const int soLuongTaiNan = danhSachTaiNan.size();

    for (const VehicleRoute& loTrinh : keHoach.routes) {
        if (loTrinh.accidentIndex < 0 || loTrinh.accidentIndex >= soLuongTaiNan) {
            return false;
        }

        if (!danhSachTram.consume(loTrinh.stationNode, 1)) {
            return false;
        }

        danhSachTaiNan[loTrinh.accidentIndex].assignedCount++;
    }

    return true;
}

bool dispatch(const Graph& doThi, StationRegistry& quanLyTram, vector<Accident>& danhSachTaiNan,
              DispatchPlan& ketQua) {
    if (!planDispatch(doThi, quanLyTram, danhSachTaiNan, ketQua)) {
        return false;
    }
    return commitDispatch(quanLyTram, danhSachTaiNan, ketQua);
}
