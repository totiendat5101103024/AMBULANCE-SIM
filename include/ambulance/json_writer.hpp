// json_writer.hpp — Bộ ghi JSON tối giản (không phụ thuộc thư viện ngoài)
#pragma once

#include <string>
#include <vector>
class JsonWriter {
public:
    JsonWriter& batDauDoiTuong();
    JsonWriter& ketThucDoiTuong();
    JsonWriter& batDauMang();
    JsonWriter& ketThucMang();
    JsonWriter& ghiKhoa(const std::string& k);

    JsonWriter& ghiGiaTri(const std::string& v);
    JsonWriter& ghiGiaTri(const char* v);
    JsonWriter& ghiGiaTri(double v);
    JsonWriter& ghiGiaTri(int v);
    JsonWriter& ghiGiaTri(bool v);
    JsonWriter& ghiRong();

    template <typename T>
    JsonWriter& ghiTruong(const std::string& khoa, const T& giaTri) {
        ghiKhoa(khoa);
        ghiGiaTri(giaTri);
        return *this;
    }

    const std::string& layNoiDung() const {
        return noiDung_;
    }
    static std::string thoatKyTu(const std::string& s);

private:
    void chuanBiGhiGiaTri();
    std::string noiDung_;
    std::vector<bool> danhDauPhanTuDau_;
    bool sauKhoa_ = false;
};
