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
};

bool soSanhCapDieuPhoi(const CapDieuPhoi& capTrai,
                       const CapDieuPhoi& capPhai) {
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

    const string result = "AMB-" + chuoiSo;
    return result;
}

bool kiemTraDanhSachTaiNan(const DoThi& doThi,
                           const vector<TaiNan>& danhSachTaiNan) {
    if (danhSachTaiNan.empty()) {
        return false;
    }

    int tongSoBenhNhanDangCho = 0;
    const int soLuongTaiNan = danhSachTaiNan.size();

    for (int i = 0; i < soLuongTaiNan; ++i) {
        const TaiNan& taiNan = danhSachTaiNan[i];

        if (!doThi.coDinh(taiNan.maDinh)) {
            return false;
        }

        for (int j = 0; j < i; ++j) {
            if (danhSachTaiNan[j].maDinh == taiNan.maDinh) {
                return false;
            }
        }

        if (taiNan.tongSoBenhNhan < 1) {
            return false;
        }

        if (taiNan.soBenhNhanDaCuu < 0 ||
            taiNan.soBenhNhanDaPhanCong < 0) {
            return false;
        }

        const int soBenhNhanDaXuLy =
            taiNan.soBenhNhanDaCuu + taiNan.soBenhNhanDaPhanCong;
        if (soBenhNhanDaXuLy > taiNan.tongSoBenhNhan) {
            return false;
        }

        tongSoBenhNhanDangCho += taiNan.soBenhNhanDangCho();
    }

    return tongSoBenhNhanDangCho > 0;
}

bool keHoachDieuPhoi(const DoThi& doThi, const quanLyTram& quanLyTram,
                     const vector<TaiNan>& danhSachTaiNan,
                     KeHoachDieuPhoi& ketQua) {
    ketQua = KeHoachDieuPhoi();

    if (!kiemTraDanhSachTaiNan(doThi, danhSachTaiNan)) {
        return false;
    }

    int tongSoBenhNhan = 0;
    const int soLuongTaiNan = danhSachTaiNan.size();

    for (int i = 0; i < soLuongTaiNan; ++i) {
        tongSoBenhNhan += danhSachTaiNan[i].soBenhNhanConLai();
    }

    if (tongSoBenhNhan > quanLyTram.tongSucChua()) {
        return false;
    }

    vector<int> danhSachChiSoTaiNanHoatDong;
    for (int i = 0; i < soLuongTaiNan; ++i) {
        const TaiNan& taiNan = danhSachTaiNan[i];
        if (taiNan.trangThai() == TrangThaiTaiNan::DangHoatDong &&
            taiNan.soBenhNhanDangCho() > 0) {
            danhSachChiSoTaiNanHoatDong.push_back(i);
        }
    }

    const vector<Tram> danhSachTram = quanLyTram.layDanhSachTram();
    const int soLuongTram = danhSachTram.size();
    const int soLuongTaiNanHoatDong = danhSachChiSoTaiNanHoatDong.size();

    if (soLuongTram == 0) {
        ketQua.canhBao.push_back("Chưa có trạm cứu thương nào trên bản đồ");
    }

    vector<CayDuongDiNganNhat> cacCayDuongDi;
    cacCayDuongDi.reserve(soLuongTaiNanHoatDong);

    for (int i = 0; i < soLuongTaiNanHoatDong; ++i) {
        const int chiSoTaiNanGoc = danhSachChiSoTaiNanHoatDong[i];
        const int maDinhTaiNan = danhSachTaiNan[chiSoTaiNanGoc].maDinh;

        CayDuongDiNganNhat cayDuongDi;
        const bool daChayDijkstra = dijkstra(doThi, maDinhTaiNan, cayDuongDi);
        if (!daChayDijkstra) {
            ketQua = KeHoachDieuPhoi();
            return false;
        }

        cacCayDuongDi.push_back(cayDuongDi);
    }

    vector<int> soXeConLai(soLuongTram, 0);
    vector<int> soXeCan(soLuongTaiNanHoatDong, 0);
    for (int i = 0; i < soLuongTram; ++i) {
        soXeConLai[i] = danhSachTram[i].xeSanSang;
    }

    for (int i = 0; i < soLuongTaiNanHoatDong; ++i) {
        const int chiSoTaiNanGoc = danhSachChiSoTaiNanHoatDong[i];
        soXeCan[i] = danhSachTaiNan[chiSoTaiNanGoc].soBenhNhanDangCho();
        ketQua.tongSoBenhNhan += soXeCan[i];
    }

    vector<CapDieuPhoi> danhSachCap;
    vector<bool> tramCoDuongDenTaiNan(soLuongTram, false);

    for (int chiSoTram = 0; chiSoTram < soLuongTram; ++chiSoTram) {
        const int maDinhTram = danhSachTram[chiSoTram].maDinh;

        for (int chiSoTaiNan = 0;
             chiSoTaiNan < soLuongTaiNanHoatDong;
             ++chiSoTaiNan) {
            if (soXeCan[chiSoTaiNan] <= 0) {
                continue;
            }

            const double thoiGianDenPhut =
                cacCayDuongDi[chiSoTaiNan].dist[maDinhTram];
            if (thoiGianDenPhut >= THOI_GIAN_VO_CUNG) {
                continue;
            }

            CapDieuPhoi cap;
            cap.thoiGianDenPhut = thoiGianDenPhut;
            cap.chiSoTram = chiSoTram;
            cap.chiSoTaiNan = chiSoTaiNan;
            danhSachCap.push_back(cap);
            tramCoDuongDenTaiNan[chiSoTram] = true;
        }

        if (!tramCoDuongDenTaiNan[chiSoTram] &&
            danhSachTram[chiSoTram].xeSanSang > 0) {
            Dinh dinhTram;
            doThi.layDinh(maDinhTram, dinhTram);

            const string canhBao = danhSachTram[chiSoTram].layTen() +
                " (" + dinhTram.nhan +
                ") không có đường tới điểm tai nạn đang hoạt động nào";
            ketQua.canhBao.push_back(canhBao);
        }
    }

    sort(danhSachCap.begin(), danhSachCap.end(), soSanhCapDieuPhoi);

    vector<int> soXeBatDauCuaMoiTram(soLuongTram, 1);
    int soThuTuXeTiepTheo = 1;

    for (int i = 0; i < soLuongTram; ++i) {
        soXeBatDauCuaMoiTram[i] = soThuTuXeTiepTheo;
        soThuTuXeTiepTheo += danhSachTram[i].sucChua;
    }

    vector<int> soXeDaPhanCongTaiTram(soLuongTram, 0);

    for (const CapDieuPhoi& cap : danhSachCap) {
        const int chiSoTram = cap.chiSoTram;
        const int chiSoTaiNan = cap.chiSoTaiNan;
        const int soXeDuocPhanCong = min(
            soXeConLai[chiSoTram], soXeCan[chiSoTaiNan]);

        if (soXeDuocPhanCong <= 0) {
            continue;
        }

        const int chiSoTaiNanGoc = danhSachChiSoTaiNanHoatDong[chiSoTaiNan];
        const int maDinhTram = danhSachTram[chiSoTram].maDinh;

        KetQuaDuongDi duongDiTuTaiNan;
        const bool truyVetThanhCong = truyVetDuongDi(
            doThi, cacCayDuongDi[chiSoTaiNan], maDinhTram,
            duongDiTuTaiNan);
        if (!truyVetThanhCong || !duongDiTuTaiNan.coDuongDi) {
            ketQua = KeHoachDieuPhoi();
            return false;
        }

        const KetQuaDuongDi duongDiDenTaiNan =
            daoNguocDuongDi(duongDiTuTaiNan);

        for (int i = 0; i < soXeDuocPhanCong; ++i) {
            ++soXeDaPhanCongTaiTram[chiSoTram];

            const int soXeDaDungTruocDo =
                danhSachTram[chiSoTram].sucChua -
                danhSachTram[chiSoTram].xeSanSang;
            const int chiSoXeTaiTram =
                soXeDaDungTruocDo + soXeDaPhanCongTaiTram[chiSoTram];

            LoTrinhXe loTrinh;
            loTrinh.maDinhTram = maDinhTram;
            loTrinh.soThuTuTram = danhSachTram[chiSoTram].soThuTu;
            loTrinh.chiSoXe = chiSoXeTaiTram;
            loTrinh.maXe = taoMaXe(
                soXeBatDauCuaMoiTram[chiSoTram] + chiSoXeTaiTram - 1);
            loTrinh.maDinhTaiNan = danhSachTaiNan[chiSoTaiNanGoc].maDinh;
            loTrinh.chiSoTaiNan = chiSoTaiNanGoc;
            loTrinh.duongDi = duongDiDenTaiNan;

            ketQua.danhSachLoTrinh.push_back(loTrinh);
            ++ketQua.tongSoXeDuocDieuPhoi;
            ketQua.tongThoiGianPhut += cap.thoiGianDenPhut;
            ketQua.thoiGianLonNhatPhut = max(
                ketQua.thoiGianLonNhatPhut, cap.thoiGianDenPhut);
        }

        soXeConLai[chiSoTram] -= soXeDuocPhanCong;
        soXeCan[chiSoTaiNan] -= soXeDuocPhanCong;
    }

    for (int i = 0; i < soLuongTaiNanHoatDong; ++i) {
        if (soXeCan[i] <= 0) {
            continue;
        }

        ketQua.thieuXe = true;
        const int chiSoTaiNanGoc = danhSachChiSoTaiNanHoatDong[i];
        const int maDinhTaiNan = danhSachTaiNan[chiSoTaiNanGoc].maDinh;

        Dinh dinhTaiNan;
        doThi.layDinh(maDinhTaiNan, dinhTaiNan);

        const string canhBao = "Còn " + to_string(soXeCan[i]) +
            " nạn nhân chưa có xe tại điểm " + dinhTaiNan.nhan;
        ketQua.canhBao.push_back(canhBao);
    }

    return true;
}

bool xacNhanDieuPhoi(quanLyTram& danhSachTram,
                     vector<TaiNan>& danhSachTaiNan,
                     const KeHoachDieuPhoi& keHoach) {
    const int soLuongTaiNan = danhSachTaiNan.size();

    for (const LoTrinhXe& loTrinh : keHoach.danhSachLoTrinh) {
        if (loTrinh.chiSoTaiNan < 0 ||
            loTrinh.chiSoTaiNan >= soLuongTaiNan) {
            return false;
        }

        const bool suDungThanhCong =
            danhSachTram.suDungXe(loTrinh.maDinhTram, 1);
        if (!suDungThanhCong) {
            return false;
        }

        ++danhSachTaiNan[loTrinh.chiSoTaiNan].soBenhNhanDaPhanCong;
    }

    return true;
}

bool dieuPhoi(const DoThi& doThi, quanLyTram& quanLyTram,
              vector<TaiNan>& danhSachTaiNan,
              KeHoachDieuPhoi& ketQua) {
    const bool lapKeHoachThanhCong =
        keHoachDieuPhoi(doThi, quanLyTram, danhSachTaiNan, ketQua);
    if (!lapKeHoachThanhCong) {
        return false;
    }

    const bool xacNhanThanhCong =
        xacNhanDieuPhoi(quanLyTram, danhSachTaiNan, ketQua);
    return xacNhanThanhCong;
}
