// json_reader.hpp — Bộ đọc JSON tối giản dùng cho hợp đồng API WASM.
// Chỉ hỗ trợ đúng tập con JSON cần thiết (object/array/string/number/bool/null),
// nhưng validate cú pháp đầy đủ để không âm thầm nhận dữ liệu sai.
#pragma once

#include <map>
#include <string>
#include <vector>

using namespace std;


class JsonValue {
public:
    enum class Type { Null, Bool, Number, String, Array, Object };

    JsonValue() = default;

    Type type() const { return type_; }
    bool isNull() const { return type_ == Type::Null; }
    bool isBool() const { return type_ == Type::Bool; }
    bool isNumber() const { return type_ == Type::Number; }
    bool isString() const { return type_ == Type::String; }
    bool isArray() const { return type_ == Type::Array; }
    bool isObject() const { return type_ == Type::Object; }

    bool asBool(bool fallback = false) const { return type_ == Type::Bool ? bool_ : fallback; }
    double asNumber(double fallback = 0.0) const { return type_ == Type::Number ? number_ : fallback; }
    const string& asString() const { return string_; }
    const vector<JsonValue>& asArray() const { return array_; }
    const map<string, JsonValue>& asObject() const { return object_; }

    int size() const;
    bool empty() const { return size() == 0; }

    bool has(const string& key) const;
    const JsonValue* find(const string& key) const;
    const JsonValue* at(int index) const;

    // Chỉ dùng bên trong parser.
    static JsonValue makeBool(bool value);
    static JsonValue makeNumber(double value);
    static JsonValue makeString(string value);
    static JsonValue makeArray(vector<JsonValue> value);
    static JsonValue makeObject(map<string, JsonValue> value);

private:
    Type type_ = Type::Null;
    bool bool_ = false;
    double number_ = 0.0;
    string string_;
    vector<JsonValue> array_;
    map<string, JsonValue> object_;
};

// Trả false nếu JSON sai cú pháp hoặc vượt giới hạn nesting.
bool parseJson(const string& text, JsonValue& result);
