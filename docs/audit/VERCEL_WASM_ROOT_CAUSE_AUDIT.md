# AUDIT: VERCEL WASM DEPLOYMENT FAILURE — AMBULANCE-SIM

- **Ngày audit:** 2026-12-11
- **Site:** https://ambulance-sim-web.vercel.app/
- **Repo local:** `/home/tiendat/Desktop/Coding/Project/LTDT/Đồ_án_cuối_kì_FINAL`
- **Commit đang kiểm tra:** `dced3a7` — `project core` (2026-12-11 16:55:20 +0700), branch `main`, working tree clean
- **Phạm vi:** chỉ đọc (read-only). Không sửa source, không build đè artifact, không commit/push, không đổi cấu hình Vercel.

---

## 1. Executive Summary

**Kết luận: Lỗi KHÔNG nằm ở C++, KHÔNG nằm ở Emscripten loader, KHÔNG nằm ở CORS/MIME/ES Module.**

Nguyên nhân trực tiếp: **hai artifact `web/wasm/ambulance.js` và `web/wasm/ambulance.wasm` chưa bao giờ được commit vào Git** vì bị `.gitignore` dòng 3 (`web/wasm/`) loại bỏ, trong khi Vercel deploy **từ Git repository** và **không có bước build nào** để sinh lại hai file này (repo không có `package.json`, `vercel.json`, CI workflow; không có Emscripten trên môi trường build mặc định của Vercel).

Hệ quả: bản deploy trên Vercel là **đúng commit `dced3a7`** nhưng thiếu thư mục `/wasm/`. Trình duyệt gọi `import('../../wasm/ambulance.js')` → `/wasm/ambulance.js` → Vercel trả **404 NOT_FOUND** → Emscripten module không bao giờ được tải → thông báo `Failed to fetch dynamically imported module: .../wasm/ambulance.js`.

Bằng chứng mạnh nhất (đã kiểm chứng trực tiếp, xem mục 8):

| Kiểm chứng | Kết quả |
|---|---|
| MD5 `index.html`, `main.js`, `ambulance_wasm.js` tải từ site vs. blob trong `HEAD` | **Giống hệt** → bản deploy = đúng commit này |
| `/js/main.js`, `/js/adapters/ambulance_wasm.js`, `/data/hcmue_500m_10nodes.json` | **HTTP 200** |
| `/wasm/ambulance.js`, `/wasm/ambulance.wasm` | **HTTP 404** (`x-vercel-error: NOT_FOUND`) |
| Chạy local `python3 -m http.server --directory web` + Chrome headless | Banner `Lõi WASM đã sẵn sàng · backend wasm-cpp` |
| Chạy Chrome headless với site Vercel | Banner `Không nạp được WASM: Failed to fetch dynamically imported module: https://ambulance-sim-web.vercel.app/wasm/ambulance.js` |
| `git ls-files web/wasm` | **rỗng** (0 file được track) |
| `git check-ignore -v web/wasm/ambulance.js` | `.gitignore:3:web/wasm/` |

Sửa tối thiểu: bỏ `web/wasm/` khỏi `.gitignore` và commit 2 file artifact (đúng byte hiện tại, **không rebuild**), giữ nguyên cấu hình Vercel Root Directory = `web`.

---

## 2. Verified Facts

Chỉ liệt kê các dữ kiện đã trực tiếp kiểm tra bằng lệnh/HTTP/browser trong phiên audit này.

### 2.1. Artifact WASM

| Dữ kiện | Giá trị | Cách kiểm tra |
|---|---|---|
| `web/wasm/ambulance.js` | 41.941 byte, JS text, 2 dòng (dòng 1 là bundle Emscripten minified), MD5 `8cadc35c7e6df2524e6787dbf0580a3d` | `ls -la`, `file`, `md5sum`, `wc -l` |
| `web/wasm/ambulance.wasm` | 241.545 byte, `WebAssembly (wasm) binary module version 0x1 (MVP)`, magic `00 61 73 6d 01 00 00 00`, MD5 `b5104a455b3e52487fb1d856c6cad324` | `file`, `xxd -l 16`, `md5sum` |
| Là output Emscripten | Có: `async function createAmbulanceModule(moduleArg={})`, `export default createAmbulanceModule`, `ENVIRONMENT_IS_WEB/WORKER/NODE`, `locateFile`, `findWasmBinary`, `-sMODULARIZE` style | đọc trực tiếp `web/wasm/ambulance.js` |
| Module format | **ES Module** (`export default`), không phải classic script | `grep 'export default createAmbulanceModule'` |
| Tên file WASM được tham chiếu | Chỉ `ambulance.wasm` (1 lần xuất hiện duy nhất) | `grep -c 'ambulance.wasm'` |
| Cơ chế tìm WASM | `findWasmBinary()`: nếu có `Module.locateFile` thì dùng, ngược lại `new URL("ambulance.wasm", import.meta.url).href` | `grep 'new URL("ambulance.wasm",import.meta.url)'` |
| File phụ thuộc thêm (`.data`, `.worker.js`, `.mem`) | **Không có** (chỉ tham chiếu `ambulance.wasm`) | `grep -o -E '...\.(data\|worker\.js\|wasm\|mem)'` → chỉ `ambulance.wasm` |
| WASM compile bằng WebAssembly API (Node 24) | Thành công | `new WebAssembly.Module(fs.readFileSync(...))` |
| Import section | 19 import, **toàn bộ là `function`** từ module `"a"` (glue JS của Emscripten), không import memory, không cần sidecar | `WebAssembly.Module.imports()` |
| Export section | `memory` + 7 function + `table` | `WebAssembly.Module.exports()` |
| Instantiate + gọi API thật | Thành công: `CoreApi` có `loadGraph, graphInfo, shortestPath, distanceMatrix, placeStationsExact, runGreedyDispatch, reset` | Node ESM import trực tiếp file local |

### 2.2. Build configuration

| Dữ kiện | Giá trị | Vị trí |
|---|---|---|
| Target WASM | `add_executable(ambulance_wasm bindings/wasm_bindings.cpp)` chỉ khi `if(EMSCRIPTEN)` | `CMakeLists.txt:37-38` |
| Flags | `-lembind`, `-sMODULARIZE=1`, `-sEXPORT_ES6=1`, `-sEXPORT_NAME=createAmbulanceModule`, `-sALLOW_MEMORY_GROWTH=1`, `-sENVIRONMENT=web,worker,node` | `CMakeLists.txt:39-46` |
| Output name | `OUTPUT_NAME "ambulance"`, `SUFFIX ".js"` | `CMakeLists.txt:48-49` |
| Output dir | `${CMAKE_CURRENT_SOURCE_DIR}/web/wasm` (ghi thẳng vào source tree, không phải `build/`) | `CMakeLists.txt:50` |
| Bindings | Chỉ expose facade JSON: `CoreApi` + `loadGraph/graphInfo/shortestPath/distanceMatrix/placeStationsExact/runGreedyDispatch/reset`, `backend()` | `bindings/wasm_bindings.cpp:9-20` |
| Script build | **Không có** `package.json`, Makefile target WASM, hay CI workflow. README chỉ dẫn thủ công `emcmake cmake ... && cmake --build build-wasm` | `README.md:30-37` |
| `Makefile` | Chỉ native (`g++`), không có target WASM | `Makefile:1-36` |
| Emscripten trên máy audit | `emcc` **không có trong PATH**; tồn tại `~/emsdk/upstream/emscripten/emcc` (7.0.1) nhưng không dùng để build trong audit (tránh ghi đè artifact) | `command -v emcc`; `ls ~/emsdk/...` |

### 2.3. JavaScript loading pipeline

| Dữ kiện | Giá trị | Vị trí |
|---|---|---|
| Entry point | `<script type="module" src="./js/main.js?v=20261208startupfix1">` | `web/index.html:393` |
| Import adapter | `import { initAmbulanceCore } from './adapters/ambulance_wasm.js'` | `web/js/main.js:10` |
| Khởi tạo core | `await initAmbulanceCore()` trong `_boot()`, lỗi → banner đỏ | `web/js/main.js:75`, `web/js/main.js:83` |
| Dynamic import WASM | `const imported = await import('../../wasm/ambulance.js')` (tương đối với adapter) | `web/js/adapters/ambulance_wasm.js:39` |
| Factory resolution | `imported.default || imported.createAmbulanceModule` | `web/js/adapters/ambulance_wasm.js:40` |
| Kiểm tra CoreApi | `typeof module.CoreApi !== 'function'` → throw | `web/js/adapters/ambulance_wasm.js:45-47` |
| Gọi API thuật toán | `shortestPath` (`state.js:129`), `distanceMatrix` (`state.js:136`), `placeStationsExact` (`state.js:730`), `runGreedyDispatch` (`state.js:1175`) | `web/js/state.js` |
| Fallback JS | **Không có**: adapter and `state.js` đều throw khi core chưa sẵn sàng (`state.js:127`, `726`, `1115-1118`) | đọc code |
| Fetch dữ liệu | `new URL('../data/hcmue_500m_10nodes.json', import.meta.url)` | `web/js/main.js:143-144` |

### 2.4. Git

| Dữ kiện | Giá trị |
|---|---|
| Branch | `main` (up to date với `origin/main`) |
| Remote | `https://github.com/totiendat5101103024/AMBULANCE-SIM.git` |
| Số commit | 1 (`dced3a7 project core`) |
| File tracked | 67 file; trong `web/` chỉ 20 file, **không có** `web/wasm/*` |
| `git status` | clean, không có thay đổi |
| `git ls-files web/wasm` | **rỗng** |
| `git check-ignore -v web/wasm/ambulance.js` | `.gitignore:3:web/wasm/` (rc=0) |
| `git check-ignore -v web/wasm/ambulance.wasm` | `.gitignore:3:web/wasm/` (rc=0) |
| Trạng thái ignored | `git status --ignored --short` → `!! web/wasm/` |
| Git LFS | Không dùng (không có `.gitattributes`, `git lfs` không được cài) |
| Binary thật hay pointer? | Binary thật (magic `0061736d`, 241.545 byte) |
| History của `web/wasm` | `git log --all -- web/wasm` → **rỗng** (chưa từng commit) |

### 2.5. Deployment trên Vercel (quan sát từ ngoài)

| URL | Kết quả |
|---|---|
| `/` | 200, `text/html; charset=utf-8`, 19.925 byte |
| `/index.html` | 200, 19.925 byte |
| `/js/main.js` | 200, `application/javascript`, 28.699 byte |
| `/js/adapters/ambulance_wasm.js` | 200, 8.990 byte |
| `/css/styles.css` | 200, `text/css` |
| `/data/hcmue_500m_10nodes.json` | 200, `application/json`, 370.563 byte |
| `/wasm/ambulance.js` | **404**, `text/plain`, body `The page could not be found / NOT_FOUND`, header `x-vercel-error: NOT_FOUND` |
| `/wasm/ambulance.wasm` | **404**, tương tự |
| `/web/wasm/ambulance.js`, `/web/wasm/ambulance.wasm` | 404, tương tự |
| `/robots.txt`, `/vercel.json`, `/package.json`, `/README.md` | 404 → deployment không chứa file ngoài `web/` |

**MD5 đối chiếu (site ↔ HEAD):**

| File | MD5 trên site | MD5 blob `HEAD` |
|---|---|---|
| `index.html` | `71107e73dd17fee6aa2b9cc72f867849` | `71107e73dd17fee6aa2b9cc72f867849` |
| `js/main.js` | `6daaa25b7a04f9f0ef341fe70aa54c34` | `6daaa25b7a04f9f0ef341fe70aa54c34` |
| `js/adapters/ambulance_wasm.js` | `2ad0b838379e053f4cda3e5469209544` | `2ad0b838379e053f4cda3e5469209544` |

→ Deployment hiện tại là **đúng nội dung repo tại HEAD**, chỉ thiếu `web/wasm/`.

### 2.6. Runtime

| Kiểm tra | Kết quả |
|---|---|
| Node import trực tiếp `web/wasm/ambulance.js` (ESM, có `package.json {"type":"module"}` copy tạm ở `/tmp`), instantiate | OK, `CoreApi: function`, 7 method đúng |
| Gọi `loadGraph` + `shortestPath(0,2)` + `distanceMatrix` + `placeStationsExact(1)` | Trả JSON đúng: `reachable:true, timeMin:2, lengthKm:0.2, nodes:[0,1,2], edges:[0,1]`; matrix `[[0,1,2],[1,0,1],[2,1,0]]`; `stationNodeIds:[1]` |
| `runGreedyDispatch` với accidents rỗng | `{"ok":false,"error":"Chưa có điểm bị thương nào để điều phối"}` (đúng nghiệp vụ) |
| Local static server `python3 -m http.server --directory web` | `/wasm/ambulance.js` 200 `text/javascript`; `/wasm/ambulance.wasm` 200 **`application/wasm`** |
| Chrome headless (local) | `coreStatusBanner` = `is-ready hidden` → `Lõi WASM đã sẵn sàng · backend wasm-cpp`; `coreBackendBadge` = `wasm-cpp` |
| Chrome headless (site Vercel) | `coreStatusBanner` = `is-error` → `Không nạp được WASM: Failed to fetch dynamically imported module: https://ambulance-sim-web.vercel.app/wasm/ambulance.js`; badge = `WASM · lỗi nạp` |
| Test JS end-to-end dùng adapter thật | `node tests/test_hcmue_dataset.mjs` PASS; `node tests/test_random_accidents.mjs` PASS; `node tests/test_demo_accident_lock.mjs` PASS |

---

## 3. Architecture and Loading Pipeline

### 3.1. Pipeline thực tế (đã xác minh)

```text
web/index.html:393
  <script type="module" src="./js/main.js?v=...">
        │
        ▼
web/js/main.js:10        import { initAmbulanceCore } from './adapters/ambulance_wasm.js'
web/js/main.js:75        await initAmbulanceCore()   (trong AmbulanceSimApp._boot)
        │
        ▼
web/js/adapters/ambulance_wasm.js:39
  const imported = await import('../../wasm/ambulance.js')
        │   resolve theo URL của adapter:
        │   /js/adapters/ambulance_wasm.js  +  ../../wasm/ambulance.js
        ▼
  /wasm/ambulance.js                  ← ESM, export default createAmbulanceModule
        │   findWasmBinary():  new URL("ambulance.wasm", import.meta.url).href
        ▼
  /wasm/ambulance.wasm                ← fetch(url, { credentials: 'same-origin' })
        │
        ▼
  WebAssembly.instantiate(...)  →  module.CoreApi  →  new CoreApi()
        │
        ▼
web/js/state.js  (shortestPath:129, distanceMatrix:136, placeStationsExact:730, runGreedyDispatch:1175)
```

Không có file nào khác import WASM adapter (đã grep toàn bộ `web/js`): chỉ `main.js:10` và `state.js:7`.

### 3.2. Điểm quan trọng về đường dẫn

- Adapter dùng đường dẫn **tương đối** `../../wasm/ambulance.js`. Với URL `/js/adapters/ambulance_wasm.js`, trình duyệt resolve thành `/wasm/ambulance.js` — đúng như URL trong thông báo lỗi.
- Emscripten resolve binary bằng `new URL("ambulance.wasm", import.meta.url)` → `/wasm/ambulance.wasm`. Đây là cách **an toàn với subpath**, không dùng đường dẫn tuyệt đối `/wasm/...` hard-code.
- `index.html` dùng `./js/main.js`, `./css/...` → cũng tương đối, chạy được ở domain root hoặc subpath.
- Kết luận: pipeline hợp lệ; lỗi chỉ là **thiếu file tại đích đến**.

### 3.3. Mô hình deploy suy ra từ bằng chứng

```text
GitHub repo (67 file tracked)
      │  git clone / build (KHÔNG build WASM)
      ▼
Vercel project, Root Directory = web/  (suy ra: / index.html = web/index.html,
      │                                  /js, /css, /data truy cập trực tiếp)
      ▼
CDN output = nội dung web/ tại commit dced3a7
      └── /wasm/ KHÔNG TỒN TẠI  ← vì web/wasm/ bị .gitignore và chưa từng commit
```

---

## 4. Findings

| ID | Finding | Evidence | Severity | Status |
|---|---|---|---|---|
| F-01 | `web/wasm/ambulance.js` và `.wasm` **không được Git track**, bị `.gitignore:3` loại bỏ | `git ls-files web/wasm` rỗng; `git check-ignore -v` → `.gitignore:3:web/wasm/`; `git status --ignored` → `!! web/wasm/` | **Critical** | CONFIRMED |
| F-02 | Vercel deployment **không chứa** `/wasm/*` → 404 NOT_FOUND | `curl -I /wasm/ambulance.js` → 404 + `x-vercel-error: NOT_FOUND`; `/wasm/ambulance.wasm` 404 | **Critical** | CONFIRMED |
| F-03 | Adapter dynamic-import đúng `/wasm/ambulance.js`, lỗi hiển thị chính URL đó → lỗi là **tải file**, không phải khởi tạo WASM | `web/js/adapters/ambulance_wasm.js:39`; banner lỗi chứa `.../wasm/ambulance.js` | High (triệu chứng) | CONFIRMED |
| F-04 | Bản deploy đúng là commit `dced3a7` và Root Directory hiệu dụng = `web/` | MD5 site == blob HEAD cho `index.html`, `main.js`, adapter; `/README.md` 404, `/data/...` 200 | High (định vị) | CONFIRMED |
| F-05 | Repo **không có build step** sinh WASM khi deploy (không `package.json`, không `vercel.json`, không CI) | `find` không thấy; `Makefile` chỉ native; README chỉ dẫn build thủ công | High (nguyên nhân gốc phụ) | CONFIRMED |
| F-06 | Artifact WASM hợp lệ, khớp loader (cùng cặp JS+WASM), không cần file phụ | compile OK; instantiate OK; `CoreApi` 7 method; chỉ tham chiếu `ambulance.wasm` | — | **NOT AN ISSUE** |
| F-07 | Cấu hình Emscripten đúng: MODULARIZE + EXPORT_ES6 + EXPORT_NAME, output vào `web/wasm/ambulance.js` | `CMakeLists.txt:37-50`; JS có `export default createAmbulanceModule` | — | **NOT AN ISSUE** |
| F-08 | CORS / MIME / ES module / dynamic import không phải nguyên nhân | Local (cùng Chrome) chạy OK; 404 body là Vercel NOT_FOUND; local `.wasm` = `application/wasm` | — | **NOT AN ISSUE** |
| F-09 | Không có JS fallback âm thầm; lỗi được ném và hiển thị rõ | `ambulance_wasm.js:11-16,51-55`; `state.js:127,726,1115-1118`; `main.js:83` | — | **NOT AN ISSUE** |
| F-10 | Không có Git LFS pointer; binary thật | magic bytes `0061736d`; không `.gitattributes`; `git lfs` không cài | — | **NOT AN ISSUE** |
| F-11 | Không có `vercel.json` / `.vercelignore` trong repo → cấu hình deploy chỉ nằm ở Dashboard, không version-control | `find`; `/vercel.json` 404 | Medium (rủi ro cấu hình) | **UNVERIFIED** (cần thông tin Dashboard) |
| F-12 | MIME `application/wasm` và cache-header sau khi thêm file: chưa kiểm chứng được trên Vercel | Không thể test khi file còn 404 | Low | **UNVERIFIED** |
| F-13 | `emcc` không có trong PATH trên máy hiện tại (chỉ có `~/emsdk`), nên artifact không thể tái tạo nhanh; rebuild sẽ đổi hash | `command -v emcc` rỗng; `~/emsdk/upstream/emscripten/emcc` 7.0.1 | Medium (vận hành) | CONFIRMED |
| F-14 | `README.md` trỏ tới các doc không tồn tại (`docs/ARCHITECTURE.md`, `docs/API.md`, `docs/WASM_INTEGRATION.md`...) | `ls docs` chỉ có `huong_dan/` | Low (không liên quan nguyên nhân) | CONFIRMED |

---

## 5. Root Cause

### 5.1. Root cause chính (CONFIRMED)

**Artifact WASM bị loại khỏi Git trong khi Vercel deploy trực tiếp từ Git và không build WASM.**

Chuỗi nhân quả có bằng chứng đầy đủ:

1. `.gitignore:3` chứa `web/wasm/` → toàn bộ thư mục bị ignore.
2. `git ls-files web/wasm` rỗng; `git log --all -- web/wasm` rỗng → hai file chưa từng vào repository.
3. Vercel deployment hiện tại = đúng commit `dced3a7` (MD5 khớp 3 file) nhưng `/wasm/*` trả 404 của nền tảng (`x-vercel-error: NOT_FOUND`), tức file không nằm trong output deploy.
4. Repo không có cơ chế sinh lại artifact lúc deploy: không `package.json` (không có build/install step), không `vercel.json`, không workflow CI, `Makefile` không có target WASM, README chỉ dẫn build thủ công ở máy dev.
5. → `/wasm/ambulance.js` không tồn tại → dynamic import thất bại → banner `Không nạp được WASM`.

Đây là lỗi **delivery/deployment**, không phải lỗi runtime code.

### 5.2. Root cause phụ (CONFIRMED)

- **Thiếu pipeline build/deploy WASM:** CMake ghi artifact trực tiếp vào source tree (`CMakeLists.txt:50`) và không có script/CI nào chạy Emscripten, nên "nguồn sự thật" của artifact chỉ là máy dev. Việc ignore `web/wasm/` là hợp lý với output build, nhưng mâu thuẫn với thực tế repo **không có build step** — dẫn tới artifact vừa là output vừa là runtime asset bắt buộc.
- **Cấu hình deploy không được version-control:** không có `vercel.json`, nên Root Directory/Build/Output chỉ nằm trong Dashboard (chưa xác minh được — F-11).

### 5.3. Giả thuyết đã loại trừ (kèm bằng chứng)

| Giả thuyết | Bằng chứng loại trừ |
|---|---|
| Lỗi C++ / thuật toán | WASM local chạy đúng Dijkstra, Distance Matrix, K-Center, Greedy; 3 test `.mjs` pass; banner lỗi xảy ra **trước** khi module được nạp |
| WASM binary hỏng / sai phiên bản | `WebAssembly.Module` compile OK; instantiate OK; `CoreApi` đủ 7 method |
| JS loader tham chiếu sai tên file `.wasm` | JS chỉ tham chiếu `ambulance.wasm`; `new URL("ambulance.wasm", import.meta.url)` resolve đúng; local chạy OK |
| Thiếu file `.data` / `.worker.js` | Không có tham chiếu nào ngoài `ambulance.wasm`; import section chỉ 19 function từ glue |
| Đường dẫn tuyệt đối / lỗi subpath | Tất cả dùng đường dẫn tương đối (`../../wasm/...`, `new URL(..., import.meta.url)`, `./js/main.js`) |
| CORS | Cùng origin; Vercel trả 404 chứ không phải lỗi CORS; local cùng browser chạy OK |
| MIME type `.wasm` | 404 xảy ra trước khi kiểm tra MIME; local serve `application/wasm` và chạy OK |
| Trình duyệt không hỗ trợ ES module/dynamic import | Chrome headless (cùng browser) chạy OK với local server |
| Rewrite/redirect sai trên Vercel | Không có `vercel.json`; 404 là `x-vercel-error: NOT_FOUND` của nền tảng |
| Deploy nhầm repo root thay vì `web/` | `/` và `/index.html` trả đúng `web/index.html`; `/js`, `/css`, `/data` 200; `/README.md` 404 |
| Git LFS pointer | Binary thật, magic bytes hợp lệ, không `.gitattributes` |
| Vercel cache cũ | `x-vercel-cache: HIT` nhưng MD5 khớp HEAD hiện tại → không phải stale deploy |
| Root cause do nhánh/remote sai | `main` up-to-date `origin/main`; remote đúng repo `AMBULANCE-SIM` |

### 5.4. Giả thuyết chưa xác minh (cần dữ liệu)

- Vercel Dashboard: Root Directory, Framework Preset, Build Command, Output Directory, Install Command, "Ignored Build Step", và việc project có bật Git integration với repo này hay deploy bằng `vercel` CLI (F-11). Bằng chứng ngoài cho thấy Root Directory = `web` và không có build.
- Header `Content-Type: application/wasm` sau khi file được deploy (F-12). Vercel mặc định map `.wasm` → `application/wasm`, nhưng chưa thể xác nhận khi URL còn 404.

---

## 6. Vercel Deployment Diagnosis

### 6.1. Đánh giá cấu hình hiện tại

- Không có `vercel.json`/`.vercelignore`/`package.json` trong repo → mọi cấu hình đến từ Dashboard.
- Suy ra từ HTTP: Root Directory hiệu dụng = `web/`, không có build (file tĩnh được serve nguyên trạng), không SPA rewrite (vì `/robots.txt` 404 chứ không fallback về `index.html`).
- Kết luận: cấu hình đó **đúng** cho kiến trúc hiện tại; chỉ thiếu artifact trong Git.

### 6.2. Cấu hình đề xuất (phương án chọn)

| Trường | Giá trị | Ghi chú |
|---|---|---|
| Root Directory | `web` | Giữ nguyên như hiện tại |
| Framework Preset | `Other` | Site tĩnh, không framework |
| Build Command | *(để trống / `None`)* | Không có build step; artifact đã commit |
| Output Directory | *(để trống → mặc định là root của Root Directory)* | Không dùng `dist/` |
| Install Command | *(để trống)* | Không có dependency Node |
| Node.js Version | không quan trọng | Không chạy Node lúc deploy |
| Static asset handling | Serve nguyên trạng `web/` gồm `wasm/ambulance.js`, `wasm/ambulance.wasm` | Dự kiến Vercel map `.wasm` → `application/wasm` (cần xác nhận sau deploy) |
| MIME header | Không bắt buộc | Chỉ thêm nếu sau deploy MIME sai (xem 6.4) |

### 6.3. So sánh phương án

| Phương án | Ưu | Nhược | Kết luận |
|---|---|---|---|
| **A. Commit artifact WASM + bỏ ignore** | Tối thiểu, không phụ thuộc toolchain, deploy tức thì, giữ nguyên code | Binary trong Git (~283 KB, chấp nhận được); phải commit lại khi rebuild | **CHỌN** |
| B. Build WASM trên Vercel (cài emsdk trong Build Command) | Không commit binary | Tải/cài Emscripten (~1–2 GB) mỗi build, chậm, dễ vỡ, vượt thời gian build; cần `package.json`/script | Không khuyến nghị |
| C. Đổi output WASM sang thư mục được track (ví dụ `web/js/wasm/`) | Tránh ignore nhầm | Phải sửa `CMakeLists.txt:50` + `ambulance_wasm.js:39`, rebuild, đổi hash; vẫn phải commit binary | Không cần thiết |
| D. Deploy bằng `vercel --prod` từ máy local | Upload cả file bị ignore, chạy ngay | Mất tính GitOps/tái lập; deploy sau này từ Git sẽ lỗi lại | Không khuyến nghị |

### 6.4. `vercel.json` tuỳ chọn (chỉ khi cần kiểm soát header)

Nếu muốn cố định MIME/cache (không bắt buộc):

```json
{
  "headers": [
    {
      "source": "/wasm/(.*).wasm",
      "headers": [
        { "key": "Content-Type", "value": "application/wasm" },
        { "key": "Cache-Control", "value": "public, max-age=31536000, immutable" }
      ]
    },
    {
      "source": "/wasm/(.*).js",
      "headers": [
        { "key": "Content-Type", "value": "application/javascript; charset=utf-8" }
      ]
    }
  ]
}
```

Lưu ý: file phải đặt tại **Root Directory** (tức `web/vercel.json` nếu Root Directory = `web`), không phải repo root. Không thêm rewrite/redirect để tránh thay đổi hành vi hiện tại.

---

## 7. Git Diagnosis

| Câu hỏi | Kết luận |
|---|---|
| Hai file WASM có được track? | **Không.** `git ls-files web/wasm` → rỗng |
| Bị `.gitignore` loại bỏ? | **Có.** `.gitignore:3` = `web/wasm/`; `git check-ignore` rc=0 cho cả 2 file |
| Có phải Git LFS pointer? | Không. Binary thật, magic `00 61 73 6d` |
| Khác biệt local vs commit? | Không. Working tree clean; `web/wasm` không nằm trong commit |
| Commit hiện tại có đủ `web/wasm/`? | **Không.** `git ls-tree -r HEAD` chỉ có 20 file trong `web/`, không có `wasm/` |
| Remote/branch đúng? | `origin = github.com/totiendat5101103024/AMBULANCE-SIM.git`, branch `main`, up-to-date |
| Lịch sử | Chỉ 1 commit `dced3a7`; chưa từng có `web/wasm` trong history |

**Hệ quả:** bất kỳ deploy nào lấy nguồn từ Git (Vercel Git integration, CI clone, người khác clone repo) đều **không có** WASM.

---

## 8. Test Results

### 8.1. Lệnh đã chạy & kết quả

| # | Lệnh | Kết quả |
|---|---|---|
| 1 | `git status` / `git log --oneline` | clean; 1 commit `dced3a7 project core` |
| 2 | `git ls-files web/wasm` | rỗng |
| 3 | `git check-ignore -v web/wasm/ambulance.js` | `.gitignore:3:web/wasm/` |
| 4 | `file web/wasm/*` | JS text; WebAssembly binary module version 0x1 |
| 5 | `xxd -l 16 web/wasm/ambulance.wasm` | `0061 736d 0100 0000 ...` |
| 6 | `md5sum web/wasm/*` | JS `8cadc35...`, WASM `b5104a4...` |
| 7 | `node` + `WebAssembly.Module` | compile OK; 19 import function từ `"a"`; export memory + 7 function + table |
| 8 | `node` ESM import `ambulance.js` + `factory()` | instantiate OK, `CoreApi` function |
| 9 | `node` gọi `loadGraph/shortestPath/distanceMatrix/placeStationsExact/runGreedyDispatch` | JSON đúng như mục 2.6; greedy rỗng trả lỗi nghiệp vụ đúng |
| 10 | `python3 -m http.server 8765 --directory web` + `curl` | `/` 200; `/wasm/ambulance.js` 200 `text/javascript`; `/wasm/ambulance.wasm` 200 `application/wasm` |
| 11 | Chrome headless local | Banner `is-ready` → WASM chạy |
| 12 | Chrome headless site Vercel | Banner `is-error` → đúng thông báo lỗi như báo cáo |
| 13 | `curl` 11 URL trên Vercel | 200 cho html/js/css/data; 404 cho `/wasm/*`, `/web/wasm/*`, `/vercel.json`, `/package.json`, `/README.md` |
| 14 | MD5 site vs `git show HEAD:...` | Khớp 3/3 file |
| 15 | `node tests/test_hcmue_dataset.mjs` | PASS (10 nodes, 18 edges, 1146 basemap roads) |
| 16 | `node tests/test_random_accidents.mjs` | PASS (3 incidents/5 victims, 4 xe) |
| 17 | `node tests/test_demo_accident_lock.mjs` | PASS (T01–T12) |
| 18 | `command -v emcc` | không có trong PATH; `~/emsdk/.../emcc` 7.0.1 tồn tại |

### 8.2. Giới hạn kiểm thử (không tuyên bố quá mức)

- **Không rebuild WASM**: bị cấm trong nhiệm vụ (sẽ ghi đè artifact). Vì vậy chưa kiểm chứng "build từ source ra đúng byte hiện tại". Tuy nhiên artifact hiện tại đã được chứng minh hợp lệ và khớp loader.
- **Không chạy native C++ build/ctest**: không cần cho root cause; tránh tạo thư mục `build/` trong source khi audit.
- **Không truy cập Vercel Dashboard** → các trường cấu hình (Root Directory, Build Command, Git integration) là **suy luận từ HTTP**, đánh dấu UNVERIFIED.
- **Chưa kiểm chứng MIME `.wasm` trên Vercel** vì file chưa tồn tại trên deployment.
- Kiểm tra ESM trong Node dùng bản copy tạm ở `/tmp` kèm `package.json {"type":"module"}` (không tạo file trong repo).
- Test `.mjs` chạy với Node v24.22.1 (module syntax detection), dùng adapter + WASM thật trong `web/wasm` (local).

---

## 9. Minimal Fix Plan

Thứ tự thực hiện, mỗi bước tối thiểu và kiểm chứng được. **Chưa thực hiện trong audit này.**

### Bước 1 — Bỏ ignore cho artifact WASM
- **File:** `.gitignore`
- **Thay đổi:** xoá dòng 3 `web/wasm/` (giữ nguyên `build/`, `build-*/`, `*.o`, `*.a`, `.cache/`). Không dùng `!web/wasm/` đơn thuần vì Git không un-ignore file nằm trong thư mục bị ignore.
- **Lý do:** artifact là runtime asset bắt buộc; repo không có build step để sinh lại khi deploy.
- **Kết quả mong đợi:** Git nhìn thấy 2 file là untracked.
- **Kiểm chứng:** `git check-ignore -v web/wasm/ambulance.js` → không output, rc=1; `git status --short` → `?? web/wasm/`.

### Bước 2 — Commit đúng artifact hiện tại (không rebuild)
- **File:** `web/wasm/ambulance.js` (41.941 B, MD5 `8cadc35c...`), `web/wasm/ambulance.wasm` (241.545 B, MD5 `b5104a45...`)
- **Thay đổi:** `git add web/wasm/ambulance.js web/wasm/ambulance.wasm` → commit → push `main`.
- **Lý do:** đưa asset vào nguồn deploy; tránh rebuild làm đổi binary/không tái lập (emcc không có trong PATH).
- **Kết quả mong đợi:** `web/wasm` xuất hiện trong commit.
- **Kiểm chứng:** `git ls-files web/wasm` → 2 dòng; `git cat-file -s HEAD:web/wasm/ambulance.wasm` → `241545`; `git show HEAD:web/wasm/ambulance.js | md5sum` → `8cadc35c...`.

### Bước 3 — (Khuyến nghị) Ghi lại cấu hình Vercel trong repo
- **File:** `web/vercel.json` (nếu Root Directory = `web`) — nội dung như mục 6.4, hoặc tối thiểu `{}` kèm ghi chú.
- **Lý do:** loại bỏ phụ thuộc cấu hình Dashboard không được version-control (F-11); cố định MIME `.wasm`.
- **Kết quả mong đợi:** cấu hình tĩnh rõ ràng, review được trong PR.
- **Kiểm chứng:** deploy lại, `curl -I /wasm/ambulance.wasm` → 200 + `content-type: application/wasm`.

### Bước 4 — Redeploy & xác minh
- **Hành động:** push (Vercel Git integration tự deploy) hoặc `vercel --prod` từ Root Directory `web`.
- **Kiểm chứng:** xem mục 10.

### Bước 5 — (Tuỳ chọn) Chống tái diễn
- **File:** `README.md` (mục Build) hoặc script CI nhỏ.
- **Thay đổi:** ghi rõ "artifact `web/wasm/` phải được commit" và/hoặc thêm check `test -f web/wasm/ambulance.wasm` trước khi deploy.
- **Lý do:** ngăn lần rebuild sau bị ignore lại.
- **Kiểm chứng:** CI/check fail khi thiếu file.

**Không cần** sửa: `CMakeLists.txt`, `bindings/wasm_bindings.cpp`, `web/js/**`, `web/index.html`, cấu trúc thư mục, hay bất kỳ thuật toán C++/JS nào.

---

## 10. Acceptance Criteria

Sau khi áp dụng fix, tất cả tiêu chí sau phải đạt:

| # | Tiêu chí | Cách kiểm |
|---|---|---|
| 1 | `/` trả HTTP 200 | `curl -sI https://ambulance-sim-web.vercel.app/` |
| 2 | `/wasm/ambulance.js` trả 200, `application/javascript` | `curl -sI .../wasm/ambulance.js` |
| 3 | `/wasm/ambulance.wasm` trả 200, `application/wasm` | `curl -sI .../wasm/ambulance.wasm` |
| 4 | JS loader tải được WASM binary | Chrome DevTools Network: `ambulance.wasm` 200; không có lỗi `Failed to fetch dynamically imported module` |
| 5 | Module khởi tạo thành công trên browser | Banner `Lõi WASM đã sẵn sàng · backend wasm-cpp`; badge `WASM · wasm-cpp` |
| 6 | Dijkstra hoạt động qua WASM | Chọn 2 đỉnh → tuyến đường + thời gian hiển thị; kết quả khớp C++ |
| 7 | Distance Matrix hoạt động qua WASM | Nạp mẫu HCMUE → không lỗi; K-Center/Voronoi dùng matrix từ C++ |
| 8 | Exact K-Center hoạt động qua WASM | "Đặt trạm tự động" → toast `K-Center Exact (C++/WASM)` |
| 9 | Greedy Dispatch hoạt động qua WASM | "Xuất kích Điều phối" → tuyến xe + phân công từ C++ |
| 10 | Không có JS fallback âm thầm | Code không chứa fallback; khi cố tình chặn `/wasm/*` phải hiện banner lỗi đỏ, không có kết quả giả |
| 11 | Native C++ tests không bị ảnh hưởng | Không sửa `src/`, `include/`, `tests/` → `cmake -S . -B build && ctest` vẫn pass |
| 12 | Repo tái lập được từ Git | `git clone` mới → có `web/wasm/ambulance.js` + `.wasm`, chạy `python3 -m http.server --directory web` là dùng được |

---

## Phụ lục A — Thông tin cần người dùng cung cấp (để đóng các mục UNVERIFIED)

1. Vercel Project Settings → General:
   - **Root Directory** (dự kiến `web`).
   - **Framework Preset** (dự kiến `Other`).
   - **Build & Development Settings**: Build Command, Output Directory, Install Command, Node.js Version.
   - **Ignored Build Step** (có đang bỏ qua build không).
2. Project có đang bật **Git integration** với `github.com/totiendat5101103024/AMBULANCE-SIM` không, branch production là `main`?
3. Deploy gần nhất có phải từ commit `dced3a7` (hoặc commit khác)?
4. (Sau khi fix) Response header của `/wasm/ambulance.wasm`.
