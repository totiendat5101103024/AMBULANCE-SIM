// core_api.hpp — Facade nhỏ, ổn định cho Web/WASM.
#pragma once

#include <map>
#include <string>
#include <vector>

#include "ambulance/graph.hpp"

class CoreApi {
public:
    CoreApi() = default;

    std::string napDoThi(const std::string& duLieuJson);
    std::string thongTinDoThi() const;
    std::string timDuongDiNganNhat(int maDinhNguon, int maDinhDich) const;
    std::string maTranKhoangCach() const;
    std::string datTramChinhXac(int k) const;
    std::string chayDieuPhoiThamLam(const std::string& duLieuJson) const;
    std::string datLai();
    static std::string layNenTang();

private:
    std::string loiTaiViTri(const std::string& viTri) const;
    bool yeuCauDoThiDaNap() const;

    bool doiSangMaDinhNoiBo(int maDinhDuLieu, int& maDinhNoiBo) const;
    int doiSangMaDinhDuLieu(int maDinhNoiBo) const;
    int doiSangMaCanhDuLieu(int maCanhNoiBo) const;

    DoThi doThi_;
    bool daNap_ = false;

    // ID đầu vào có thể không liên tục, nên cần map để đổi sang ID nội bộ.
    // Graph cấp ID nội bộ liên tục từ 0, vì vậy vector có thể đổi ngược ID.
    std::map<int, int> maDinhDuLieuSangNoiBo_;
    std::vector<int> maDinhNoiBoSangDuLieu_;
    std::vector<int> maCanhNoiBoSangDuLieu_;
};
