// json_reader.hpp — Bộ đọc JSON tối giản dùng cho hợp đồng API WASM.
// Chỉ hỗ trợ đúng tập con JSON cần thiết (object/array/std::string/soThuTu/bool/null),
// nhưng validate cú pháp đầy đủ để không âm thầm nhận dữ liệu sai.
#pragma once

#include <map>
#include <string>
#include <vector>
class JsonValue {
public:
    enum class LoaiGiaTri { Rong, Boolean, So, Chuoi, Mang, DoiTuong };

    JsonValue() = default;

    LoaiGiaTri loai() const {
        return loai_;
    }
    bool laRong() const {
        const bool result = loai_ == LoaiGiaTri::Rong;
        return result;
    }
    bool laBoolean() const {
        const bool result = loai_ == LoaiGiaTri::Boolean;
        return result;
    }
    bool laSo() const {
        const bool result = loai_ == LoaiGiaTri::So;
        return result;
    }
    bool laChuoi() const {
        const bool result = loai_ == LoaiGiaTri::Chuoi;
        return result;
    }
    bool laMang() const {
        const bool result = loai_ == LoaiGiaTri::Mang;
        return result;
    }
    bool laDoiTuong() const {
        const bool result = loai_ == LoaiGiaTri::DoiTuong;
        return result;
    }

    bool layBoolean(bool giaTriMacDinh = false) const {
        if (loai_ == LoaiGiaTri::Boolean) {
            return giaTriBoolean_;
        }
        return giaTriMacDinh;
    }
    double laySo(double giaTriMacDinh = 0.0) const {
        if (loai_ == LoaiGiaTri::So) {
            return giaTriSo_;
        }
        return giaTriMacDinh;
    }
    const std::string& layChuoi() const {
        return giaTriChuoi_;
    }
    const std::vector<JsonValue>& layMang() const {
        return giaTriMang_;
    }
    const std::map<std::string, JsonValue>& layDoiTuong() const {
        return giaTriDoiTuong_;
    }

    int kichThuoc() const;
    bool rong() const {
        const bool result = kichThuoc() == 0;
        return result;
    }

    bool coKhoa(const std::string& khoa) const;
    const JsonValue* timGiaTri(const std::string& khoa) const;
    const JsonValue* layPhanTu(int chiSo) const;

    // Chỉ dùng bên trong bộ phân tích JSON.
    static JsonValue taoBoolean(bool giaTri);
    static JsonValue taoSo(double giaTri);
    static JsonValue taoChuoi(std::string giaTri);
    static JsonValue taoMang(std::vector<JsonValue> giaTri);
    static JsonValue taoDoiTuong(std::map<std::string, JsonValue> giaTri);

private:
    LoaiGiaTri loai_ = LoaiGiaTri::Rong;
    bool giaTriBoolean_ = false;
    double giaTriSo_ = 0.0;
    std::string giaTriChuoi_;
    std::vector<JsonValue> giaTriMang_;
    std::map<std::string, JsonValue> giaTriDoiTuong_;
};

// Trả false nếu JSON sai cú pháp hoặc vượt giới hạn nesting.
bool phanTichJson(const std::string& chuoi, JsonValue& result);
