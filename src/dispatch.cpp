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
    double thoiGianDenPhut = 0.0;
    int chiSoTram = -1;
    int chiSoTaiNan = -1;
    int soXeDuocPhanCong = 0;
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
            const double thoiGianDenPhut =
                cacCayDuongDi[taiNan].dist.at(danhSachTram[chiSoTram].maDinh);
            maTranThoiGian[chiSoTram][taiNan] = thoiGianDenPhut;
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

    // Tao va sap xep cac cap tram - tai nan mot lan theo thoi gian den.
    vector<CapDieuPhoi> danhSachCap;
    for (int chiSoTram = 0; chiSoTram < soLuongTram; ++chiSoTram) {
        for (int chiSoTaiNan = 0; chiSoTaiNan < soLuongTaiNanDangHoatDong; ++chiSoTaiNan) {
            if (soXeCan[chiSoTaiNan] > 0 &&
                maTranThoiGian[chiSoTram][chiSoTaiNan] < THOI_GIAN_VO_CUNG) {
                CapDieuPhoi cap;
                cap.thoiGianDenPhut = maTranThoiGian[chiSoTram][chiSoTaiNan];
                cap.chiSoTram = chiSoTram;
                cap.chiSoTaiNan = chiSoTaiNan;
                danhSachCap.push_back(cap);
            }
        }
    }

    sort(danhSachCap.begin(), danhSachCap.end(), soSanhCapDieuPhoi);

    // Phan bo xe ngay tren danh sach da sap xep, khong can ma tran phan cong.
    for (CapDieuPhoi& cap : danhSachCap) {
        const int chiSoTram = cap.chiSoTram;
        const int chiSoTaiNan = cap.chiSoTaiNan;
        const int soXeDuocPhanCong = min(soXeConLai[chiSoTram], soXeCan[chiSoTaiNan]);

        cap.soXeDuocPhanCong = soXeDuocPhanCong;
        soXeConLai[chiSoTram] -= soXeDuocPhanCong;
        soXeCan[chiSoTaiNan] -= soXeDuocPhanCong;
    }

    vector<int> soXeBatDauCuaMoiTram(soLuongTram, 1);
    int soThuTuXeTiepTheo = 1;
    for (int chiSoTram = 0; chiSoTram < soLuongTram; ++chiSoTram) {
        soXeBatDauCuaMoiTram[chiSoTram] = soThuTuXeTiepTheo;
        soThuTuXeTiepTheo += danhSachTram[chiSoTram].sucChua;
    }

    vector<int> soXeDaPhanCongTaiTram(soLuongTram, 0);

    for (const CapDieuPhoi& capPhanCong : danhSachCap) {
        if (capPhanCong.soXeDuocPhanCong <= 0) {
            continue;
        }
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

        for (int chiSoXe = 0; chiSoXe < capPhanCong.soXeDuocPhanCong; ++chiSoXe) {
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
            ketQua.tongSoXeDuocDieuPhoi += 1;
            ketQua.tongThoiGianPhut += thoiGianDenNoi;
            ketQua.thoiGianLonNhatPhut = max(ketQua.thoiGianLonNhatPhut, thoiGianDenNoi);
        }
    }

    for (int taiNan = 0; taiNan < soLuongTaiNanDangHoatDong; ++taiNan) {
        const int soBenhNhanChuaPhucVu = soXeCan[taiNan];
        if (soBenhNhanChuaPhucVu > 0) {
            ketQua.thieuXe = true;
            const int chiSoTaiNanGoc = danhSachChiSoTaiNanHoatDong[taiNan];
            Dinh nutTaiNan;
            doThi.layDinh(danhSachTaiNan[chiSoTaiNanGoc].maDinh, nutTaiNan);
            ketQua.canhBao.push_back("Còn " + to_string(soBenhNhanChuaPhucVu) +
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
