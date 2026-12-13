#include "ambulance/json_writer.hpp"

#include <cmath>
#include <cstdio>

using namespace std;


string JsonWriter::thoatKyTu(const string& s) {
    string chuoiKetQua = "\"";
    for (const char ch : s) {
        const auto c = static_cast<unsigned char>(ch);
        switch (c) {
            case '"':
                chuoiKetQua += "\\\"";
                break;
            case '\\':
                chuoiKetQua += "\\\\";
                break;
            case '\n':
                chuoiKetQua += "\\n";
                break;
            case '\r':
                chuoiKetQua += "\\r";
                break;
            case '\t':
                chuoiKetQua += "\\t";
                break;
            default:
                if (c < 0x20) {
                    char boDemNho[8];
                    snprintf(boDemNho, sizeof(boDemNho), "\\u%04x", static_cast<unsigned>(c));
                    chuoiKetQua += boDemNho;
                } else {
                    chuoiKetQua += ch;
                }
        }
    }
    chuoiKetQua += "\"";
    return chuoiKetQua;
}

void JsonWriter::chuanBiGhiGiaTri() {
    if (sauKhoa_) {
        sauKhoa_ = false;
        return;
    }
    if (!danhDauPhanTuDau_.empty()) {
        if (!danhDauPhanTuDau_.back()) {
            noiDung_ += ",";
        }
        danhDauPhanTuDau_.back() = false;
    }
}

JsonWriter& JsonWriter::batDauDoiTuong() {
    chuanBiGhiGiaTri();
    noiDung_ += "{";
    danhDauPhanTuDau_.push_back(true);
    return *this;
}

JsonWriter& JsonWriter::ketThucDoiTuong() {
    noiDung_ += "}";
    danhDauPhanTuDau_.pop_back();
    return *this;
}

JsonWriter& JsonWriter::batDauMang() {
    chuanBiGhiGiaTri();
    noiDung_ += "[";
    danhDauPhanTuDau_.push_back(true);
    return *this;
}

JsonWriter& JsonWriter::ketThucMang() {
    noiDung_ += "]";
    danhDauPhanTuDau_.pop_back();
    return *this;
}

JsonWriter& JsonWriter::ghiKhoa(const string& k) {
    chuanBiGhiGiaTri();
    noiDung_ += thoatKyTu(k);
    noiDung_ += ":";
    sauKhoa_ = true;
    return *this;
}

JsonWriter& JsonWriter::ghiGiaTri(const string& v) {
    chuanBiGhiGiaTri();
    noiDung_ += thoatKyTu(v);
    return *this;
}

JsonWriter& JsonWriter::ghiGiaTri(const char* v) {
    const string giaTri = string(v);
    return ghiGiaTri(giaTri);
}

JsonWriter& JsonWriter::ghiGiaTri(double v) {
    chuanBiGhiGiaTri();
    if (!isfinite(v)) {
        noiDung_ += "null";
    } else {
        char boDemNho[32];
        snprintf(boDemNho, sizeof(boDemNho), "%.12g", v);
        noiDung_ += boDemNho;
    }
    return *this;
}

JsonWriter& JsonWriter::ghiGiaTri(int v) {
    chuanBiGhiGiaTri();
    noiDung_ += to_string(v);
    return *this;
}

JsonWriter& JsonWriter::ghiGiaTri(bool v) {
    chuanBiGhiGiaTri();
    if (v) {
        noiDung_ += "true";
    } else {
        noiDung_ += "false";
    }
    return *this;
}

JsonWriter& JsonWriter::ghiRong() {
    chuanBiGhiGiaTri();
    noiDung_ += "null";
    return *this;
}
