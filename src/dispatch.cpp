#include "ambulance/dispatch.hpp"

#include <algorithm>

using namespace std;


string layTenTrangThaiTaiNan(TrangThaiTaiNan trangThai) {
    if (trangThai == TrangThaiTaiNan::DaGiaiQuyet) {
        return "RESOLVED";
    }

    return "ACTIVE";
}


struct CapDieuPhoi {
    double thoiGianDenPhut;
    int chiSoTram;
    int chiSoTaiNan;
};

bool soSanhCapDieuPhoi(const CapDieuPhoi& capTrai, const CapDieuPhoi& capPhai) {
    if (capTrai.thoiGianDenPhut != capPhai.thoiGianDenPhut) {
        return capTrai.thoiGianDenPhut < capPhai.thoiGianDenPhut;
    }
    if (capTrai.chiSoTram != capPhai.chiSoTram) {
        return capTrai.chiSoTram < capPhai.chiSoTram;
    }
    return capTrai.chiSoTaiNan < capPhai.chiSoTaiNan;
}

string taoMaXe(int soThuTuToanCuc) {
    string chuoiSo = to_string(soThuTuToanCuc);
    if (soThuTuToanCuc < 10) {
        chuoiSo = "0" + chuoiSo;
    }
    return "AMB-" + chuoiSo;
}


// Greedy toàn cục: sắp mọi cặp (trạm, tai nạn) theo thời gian tăng dần, sau đó
// lấy tối đa số xe còn lại của trạm cho nhu cầu còn lại của tai nạn.
// Giữ đúng ngữ nghĩa phanBoThamLam() của bản gốc.
// Độ phức tạp: O(S*A log(S*A)).
vector<vector<int>> phanBoThamLam(const vector<vector<double>>& maTranThoiGian,
                                   vector<int> soXeConLai, vector<int> soXeCan) {
    const int soLuongTram = maTranThoiGian.size();
    const int soLuongTaiNan = soXeCan.size();
    vector<vector<int>> phanCongXe(soLuongTram, vector<int>(soLuongTaiNan, 0));
    vector<CapDieuPhoi> danhSachCapTramTaiNan;

    for (int chiSoTram = 0; chiSoTram < soLuongTram; ++chiSoTram) {
        for (int taiNan = 0; taiNan < soLuongTaiNan; ++taiNan) {
            if (soXeCan[taiNan] > 0 && maTranThoiGian[chiSoTram][taiNan] < THOI_GIAN_VO_CUNG) {
                danhSachCapTramTaiNan.push_back({maTranThoiGian[chiSoTram][taiNan], chiSoTram, taiNan});
            }
        }
    }

    sort(danhSachCapTramTaiNan.begin(), danhSachCapTramTaiNan.end(), soSanhCapDieuPhoi);

    for (const auto& capPhanCong : danhSachCapTramTaiNan) {
        const int chiSoTram = capPhanCong.chiSoTram;
        const int taiNan = capPhanCong.chiSoTaiNan;
        const int soXeDuocPhanCong = min(soXeCan[taiNan], soXeConLai[chiSoTram]);
        if (soXeDuocPhanCong <= 0) {
            continue;
        }

        phanCongXe[chiSoTram][taiNan] += soXeDuocPhanCong;
        soXeCan[taiNan] -= soXeDuocPhanCong;
        soXeConLai[chiSoTram] -= soXeDuocPhanCong;
    }

    return phanCongXe;
}


bool kiemTraDanhSachTaiNan(const DoThi& doThi, const vector<TaiNan>& danhSachTaiNan) {
    if (danhSachTaiNan.empty()) {
        return false;
    }

    int tongSoBenhNhanDangCho = 0;
    const int soLuongTaiNan = danhSachTaiNan.size();

    for (int i = 0; i < soLuongTaiNan; i++) {
        const TaiNan& taiNan = danhSachTaiNan[i];

        if (!doThi.coDinh(taiNan.maDinh)) {
            return false;
        }

        // Khong de hai tai nan cung nam tren mot node.
        for (int j = 0; j < i; j++) {
            if (danhSachTaiNan[j].maDinh == taiNan.maDinh) {
                return false;
            }
        }

        if (taiNan.tongSoBenhNhan < 1) {
            return false;
        }
        if (taiNan.soBenhNhanDaCuu < 0 || taiNan.soBenhNhanDaPhanCong < 0) {
            return false;
        }
        if (taiNan.soBenhNhanDaCuu + taiNan.soBenhNhanDaPhanCong > taiNan.tongSoBenhNhan) {
            return false;
        }

        tongSoBenhNhanDangCho += taiNan.soBenhNhanDangCho();
    }

    return tongSoBenhNhanDangCho > 0;
}

bool keHoachDieuPhoi(const DoThi& doThi, const quanLyTram& quanLyTram,
                  const vector<TaiNan>& danhSachTaiNan, KeHoachDieuPhoi& ketQua) {
    ketQua = KeHoachDieuPhoi();

    if (!kiemTraDanhSachTaiNan(doThi, danhSachTaiNan)) {
        return false;
    }

    int tongSoBenhNhan = 0;
    for (const TaiNan& taiNan : danhSachTaiNan) {
        tongSoBenhNhan += taiNan.soBenhNhanConLai();
    }
    if (tongSoBenhNhan > quanLyTram.tongSucChua()) {
        return false;
    }

    vector<int> danhSachChiSoTaiNanHoatDong;
    const int soLuongTaiNan = danhSachTaiNan.size();
    for (int i = 0; i < soLuongTaiNan; ++i) {
        if (danhSachTaiNan[i].trangThai() == TrangThaiTaiNan::DangHoatDong &&
            danhSachTaiNan[i].soBenhNhanDangCho() > 0) {
            danhSachChiSoTaiNanHoatDong.push_back(i);
        }
    }

    const vector<Tram> danhSachTram = quanLyTram.layDanhSachTram();
    const int soLuongTram = danhSachTram.size();
    const int soLuongTaiNanDangHoatDong = danhSachChiSoTaiNanHoatDong.size();

    if (soLuongTram == 0) {
        ketQua.canhBao.push_back("Chưa có trạm cứu thương nào trên bản đồ");
    }

    vector<CayDuongDiNganNhat> cacCayDuongDi;
    cacCayDuongDi.reserve(danhSachChiSoTaiNanHoatDong.size());
    for (int chiSo : danhSachChiSoTaiNanHoatDong) {
        CayDuongDiNganNhat cayDuongDi;
        if (!dijkstra(doThi, danhSachTaiNan[chiSo].maDinh, cayDuongDi)) {
            ketQua = KeHoachDieuPhoi();
            return false;
        }
        cacCayDuongDi.push_back(cayDuongDi);
    }

    vector<vector<double>> maTranThoiGian(soLuongTram, vector<double>(soLuongTaiNanDangHoatDong, THOI_GIAN_VO_CUNG));
    vector<int> soXeConLai(soLuongTram, 0);
    vector<int> soXeCan(soLuongTaiNanDangHoatDong, 0);

    for (int chiSoTram = 0; chiSoTram < soLuongTram; ++chiSoTram) {
        soXeConLai[chiSoTram] = danhSachTram[chiSoTram].xeSanSang;
        bool coTheDenItNhatMotTaiNan = false;
        for (int taiNan = 0; taiNan < soLuongTaiNanDangHoatDong; ++taiNan) {
            const double thoiGianGio = cacCayDuongDi[taiNan].dist.at(danhSachTram[chiSoTram].maDinh);
            maTranThoiGian[chiSoTram][taiNan] = thoiGianGio * SO_PHUT_MOI_GIO;
            if (maTranThoiGian[chiSoTram][taiNan] < THOI_GIAN_VO_CUNG) {
                coTheDenItNhatMotTaiNan = true;
            }
        }

        if (!coTheDenItNhatMotTaiNan && danhSachTram[chiSoTram].xeSanSang > 0) {
            Dinh nutTram;
            doThi.layDinh(danhSachTram[chiSoTram].maDinh, nutTram);
            ketQua.canhBao.push_back(danhSachTram[chiSoTram].layTen() + " (" + nutTram.nhan +
                                      ") không có đường tới điểm tai nạn đang hoạt động nào");
        }
    }

    for (int taiNan = 0; taiNan < soLuongTaiNanDangHoatDong; ++taiNan) {
        soXeCan[taiNan] = danhSachTaiNan[danhSachChiSoTaiNanHoatDong[taiNan]].soBenhNhanDangCho();
        ketQua.tongSoBenhNhan += soXeCan[taiNan];
    }

    vector<vector<int>> phanCongXe = phanBoThamLam(maTranThoiGian, soXeConLai, soXeCan);

    for (const TaiNan& taiNan : danhSachTaiNan) {
        KetQuaTaiNan ketQuaTaiNan;
        ketQuaTaiNan.maDinh = taiNan.maDinh;
        ketQuaTaiNan.tongSoBenhNhan = taiNan.tongSoBenhNhan;
        ketQuaTaiNan.soBenhNhanDaCuuTruocDo = taiNan.soBenhNhanDaCuu;
        ketQuaTaiNan.trangThai = taiNan.trangThai();
        ketQua.danhSachKetQuaTaiNan.push_back(ketQuaTaiNan);
    }

    vector<int> soXeBatDauCuaMoiTram(soLuongTram, 1);
    int soThuTuXeTiepTheo = 1;
    for (int chiSoTram = 0; chiSoTram < soLuongTram; ++chiSoTram) {
        soXeBatDauCuaMoiTram[chiSoTram] = soThuTuXeTiepTheo;
        soThuTuXeTiepTheo += danhSachTram[chiSoTram].sucChua;
    }

    vector<int> soXeDaPhanCongTaiTram(soLuongTram, 0);
    vector<CapDieuPhoi> thuTuPhanCong;
    for (int chiSoTram = 0; chiSoTram < soLuongTram; ++chiSoTram) {
        for (int taiNan = 0; taiNan < soLuongTaiNanDangHoatDong; ++taiNan) {
            if (phanCongXe[chiSoTram][taiNan] > 0) {
                thuTuPhanCong.push_back({maTranThoiGian[chiSoTram][taiNan], chiSoTram, taiNan});
            }
        }
    }
    sort(thuTuPhanCong.begin(), thuTuPhanCong.end(), soSanhCapDieuPhoi);

    for (const auto& capPhanCong : thuTuPhanCong) {
        const double thoiGianDenNoi = capPhanCong.thoiGianDenPhut;
        const int chiSoTram = capPhanCong.chiSoTram;
        const int chiSoTaiNan = capPhanCong.chiSoTaiNan;
        const int chiSoTaiNanGoc = danhSachChiSoTaiNanHoatDong[chiSoTaiNan];

        KetQuaDuongDi duongDiTuTaiNan;
        if (!truyVetDuongDi(doThi, cacCayDuongDi[chiSoTaiNan], danhSachTram[chiSoTram].maDinh,
                          duongDiTuTaiNan)) {
            ketQua = KeHoachDieuPhoi();
            return false;
        }
        const KetQuaDuongDi duongDiDenTaiNan = daoNguocDuongDi(duongDiTuTaiNan);

        for (int chiSoXe = 0; chiSoXe < phanCongXe[chiSoTram][chiSoTaiNan]; ++chiSoXe) {
            const int chiSoXeTaiTram =
                (danhSachTram[chiSoTram].sucChua - danhSachTram[chiSoTram].xeSanSang) +
                (++soXeDaPhanCongTaiTram[chiSoTram]);

            LoTrinhXe loTrinh;
            loTrinh.maDinhTram = danhSachTram[chiSoTram].maDinh;
            loTrinh.soThuTuTram = danhSachTram[chiSoTram].soThuTu;
            loTrinh.chiSoXe = chiSoXeTaiTram;
            loTrinh.maXe = taoMaXe(
                soXeBatDauCuaMoiTram[chiSoTram] + chiSoXeTaiTram - 1);
            loTrinh.maDinhTaiNan = danhSachTaiNan[chiSoTaiNanGoc].maDinh;
            loTrinh.chiSoTaiNan = chiSoTaiNanGoc;
            loTrinh.duongDi = duongDiDenTaiNan;

            ketQua.danhSachLoTrinh.push_back(loTrinh);
            ketQua.danhSachKetQuaTaiNan[chiSoTaiNanGoc].soBenhNhanDuocPhanCong += 1;
            ketQua.tongSoXeDuocDieuPhoi += 1;
            ketQua.tongThoiGianPhut += thoiGianDenNoi;
            ketQua.thoiGianLonNhatPhut = max(ketQua.thoiGianLonNhatPhut, thoiGianDenNoi);
        }
    }

    for (int taiNan = 0; taiNan < soLuongTaiNanDangHoatDong; ++taiNan) {
        const int chiSoTaiNanGoc = danhSachChiSoTaiNanHoatDong[taiNan];
        KetQuaTaiNan& ketQuaTaiNan = ketQua.danhSachKetQuaTaiNan[chiSoTaiNanGoc];
        ketQuaTaiNan.soBenhNhanChuaPhucVu = soXeCan[taiNan] - ketQuaTaiNan.soBenhNhanDuocPhanCong;

        if (ketQuaTaiNan.soBenhNhanChuaPhucVu > 0) {
            ketQua.thieuXe = true;
            Dinh nutTaiNan;
            doThi.layDinh(ketQuaTaiNan.maDinh, nutTaiNan);
            ketQua.canhBao.push_back("Còn " + to_string(ketQuaTaiNan.soBenhNhanChuaPhucVu) +
                                      " nạn nhân chưa có xe tại điểm " + nutTaiNan.nhan);
        }
    }

    return true;
}

bool xacNhanDieuPhoi(quanLyTram& danhSachTram, vector<TaiNan>& danhSachTaiNan,
                    const KeHoachDieuPhoi& keHoach) {
    const int soLuongTaiNan = danhSachTaiNan.size();

    for (const LoTrinhXe& loTrinh : keHoach.danhSachLoTrinh) {
        if (loTrinh.chiSoTaiNan < 0 || loTrinh.chiSoTaiNan >= soLuongTaiNan) {
            return false;
        }

        if (!danhSachTram.suDungXe(loTrinh.maDinhTram, 1)) {
            return false;
        }

        danhSachTaiNan[loTrinh.chiSoTaiNan].soBenhNhanDaPhanCong++;
    }

    return true;
}

bool dieuPhoi(const DoThi& doThi, quanLyTram& quanLyTram, vector<TaiNan>& danhSachTaiNan,
              KeHoachDieuPhoi& ketQua) {
    if (!keHoachDieuPhoi(doThi, quanLyTram, danhSachTaiNan, ketQua)) {
        return false;
    }
    return xacNhanDieuPhoi(quanLyTram, danhSachTaiNan, ketQua);
}
