// json_writer.hpp — Bộ ghi JSON tối giản (không phụ thuộc thư viện ngoài)
#pragma once

#include <string>
#include <vector>

using namespace std;


class JsonWriter {
public:
    JsonWriter& beginObject();
    JsonWriter& endObject();
    JsonWriter& beginArray();
    JsonWriter& endArray();
    JsonWriter& key(const string& k);

    JsonWriter& value(const string& v);
    JsonWriter& value(const char* v);
    JsonWriter& value(double v);
    JsonWriter& value(int v);
    JsonWriter& value(bool v);
    JsonWriter& null();

    template <typename T>
    JsonWriter& field(const string& k, const T& v) {
        key(k);
        return value(v);
    }

    const string& str() const { return out_; }
    static string escape(const string& s);

private:
    void beforeValue();
    string out_;
    vector<bool> first_;
    bool afterKey_ = false;
};
