// core_api.hpp — Facade nhỏ, ổn định cho Web/WASM.
//
// Chỉ expose đúng ba thuật toán của bản rút gọn:
//   1. Dijkstra / shortest duongDi / khoangCach matrix
//   2. K-Center Exact
//   3. Greedy Dispatch một lượt
//
// Toàn bộ input/output là chuỗi JSON để dễ gọi từ JavaScript và dễ kiểm thử
// native. Mọi phương thức trả object có "ok": true/false; lỗi có "error".
#pragma once

#include <map>
#include <string>
#include <vector>

#include "ambulance/graph.hpp"
class CoreApi {
public:
    CoreApi() = default;

    // payload: { "nodes":[{id,x,y,label?,isIntersection?}],
    //            "edges":[{id,u,v,lengthKm,speedKmh?,timeMin?,roadType?}] }
    // Giữ nguyên node/edge ID của payload trong mọi kết quả trả về.
    std::string napDoThi(const std::string& duLieuJson);

    std::string thongTinDoThi() const;

    std::string timDuongDiNganNhat(int maDinhNguon, int maDinhDich) const;
    std::string maTranKhoangCach() const;

    std::string datTramChinhXac(int k) const;

    // payload: { "stations":[{nodeId,number?,capacity,available}],
    //            "accidents":[{nodeId,totalPatients,rescuedCount?,assignedCount?}] }
    // Plan-only: không mutate graph; trả capNhatTram/accident danhSachPhanCong để
    // tầng trình bày áp dụng đúng kết quả C++ (không tự phân công lại).
    std::string chayDieuPhoiThamLam(const std::string& duLieuJson) const;

    std::string datLai();

    // Nhãn kiểm chứng layNenTang; Web hiển thị/log giá trị này.
    static std::string layNenTang();

private:
    std::string loiTaiViTri(const std::string& viTri) const;
    bool yeuCauDoThiDaNap() const;

    bool doiSangMaDinhNoiBo(int maDinhDuLieu, int& maDinhNoiBo) const;
    int doiSangMaDinhDuLieu(int maDinhNoiBo) const;
    int doiSangMaCanhDuLieu(int maCanhNoiBo) const;

    DoThi doThi_;
    bool daNap_ = false;

    std::map<int, int> maDinhDuLieuSangNoiBo_;
    std::map<int, int> maDinhNoiBoSangDuLieu_;
    std::map<int, int> maCanhNoiBoSangDuLieu_;
    std::vector<int> danhSachMaDinhTheoDuLieu_;
    std::vector<int> danhSachMaCanhTheoDuLieu_;
};
