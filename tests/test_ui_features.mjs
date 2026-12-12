import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const html = read('../web/index.html');
const panels = read('../web/js/ui/panels.js');
const state = read('../web/js/state.js');
const renderer = read('../web/js/canvas/renderer.js');
const darkCss = read('../web/css/dark-theme.css');
const main = read('../web/js/main.js');

assert.match(html, /id="btnThemeToggle"/, 'giao diện phải có nút chuyển dark mode');
assert.match(html, /dark-theme\.css/, 'HTML phải nạp stylesheet dark mode');
assert.doesNotMatch(html, /id="rightSidebar"|id="guideModal"|id="btnOpenGuide"|id="btnToggleRight"/, 'không hiển thị khu vực Phân tích hoặc Hướng dẫn');
assert.doesNotMatch(html, /data-tab="(fleet|euler|adj|json)"/, 'không còn tab phân tích');
assert.doesNotMatch(html, /Tùy chọn nâng cao|advanced-drawer|chkShowVoronoi|btnPresetWave2|btnLoadDemoSide/, 'không còn bảng thiết lập nâng cao');
assert.doesNotMatch(panels, /chkShowVoronoi|btnPresetWave2|btnLoadDemoSide/, 'không còn handler của bảng thiết lập nâng cao');
assert.doesNotMatch(panels, /syncRightPanel|_renderFleetTab|_renderEulerTab|_renderAdjTab|getAnalysis\(/, 'PanelsUI không còn logic render bảng phân tích');
assert.match(state, /addAccidentOnEdge\(/, 'AppState phải hỗ trợ tai nạn trên cạnh');
assert.match(state, /getDispatchGraph\(/, 'AppState phải tạo đồ thị định tuyến tạm cho điểm tai nạn trên cạnh');
assert.match(renderer, /_drawEdgeIncidents\(/, 'Renderer phải vẽ marker tai nạn trên thân đường');
assert.match(renderer, /mapType === 'schematic'[\s\S]*?_drawRoadsideBuildings\(ctx, state\)/, 'Sơ đồ HCMUE phải vẽ nhà dọc hai bên đường thay vì tô các miền thẳng giữa đỉnh');
assert.match(renderer, /_drawClosedFaces\(ctx, state\)/, 'Bản đồ mẫu vẫn giữ lớp block phố');
assert.doesNotMatch(html, /toastContainer|coreStatusBanner/, 'Không còn popup thông báo hoặc banner trạng thái nổi');
assert.doesNotMatch(main, /toastContainer|coreStatusBanner|core-status-banner/, 'Main không còn thao tác lên lớp popup/banner');
assert.match(main, /showToast\(\)\s*\{\s*\/\/ Popup notifications were removed/, 'Các callback cũ phải không tạo popup');
assert.doesNotMatch(read('../web/css/styles.css') + darkCss + read('../web/css/light-map-theme.css'), /toast-container|toast-item|core-status-banner/, 'Không còn CSS cho popup/banner');
assert.match(darkCss, /html\[data-theme="dark"\]/, 'dark theme phải được điều khiển bằng data-theme');
assert.match(panels, /ambulance-sim-theme/, 'lựa chọn theme phải được lưu trong localStorage');
assert.match(panels, /notify: false/, 'áp dụng theme ban đầu không được gọi refreshUI khi PanelsUI chưa khởi tạo xong');
assert.match(main, /new URL\('..\/data\/hcmue_schematic_10nodes\.json', import\.meta\.url\)/, 'URL dữ liệu HCMUE phải được resolve theo module để chạy ổn định trên Vercel');
const rootHostedDataUrl = new URL('../data/hcmue_schematic_10nodes.json', 'https://example.vercel.app/js/main.js');
const nestedHostedDataUrl = new URL('../data/hcmue_schematic_10nodes.json', 'https://example.vercel.app/web/js/main.js');
assert.equal(rootHostedDataUrl.pathname, '/data/hcmue_schematic_10nodes.json', 'URL phải đúng khi Root Directory là web');
assert.equal(nestedHostedDataUrl.pathname, '/web/data/hcmue_schematic_10nodes.json', 'URL phải đúng khi app được host dưới /web');

console.log('UI FEATURES TESTS: PASS');
