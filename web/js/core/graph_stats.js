// graph_stats.js — Thống kê đồ thị phục vụ hiển thị (Euler/planar bound).
//
// Đây KHÔNG phải thuật toán điều phối. Ba thuật toán chính (Dijkstra,
// K-Center Exact, Greedy Dispatch) chạy trong C++/WASM. Hàm này chỉ cung cấp
// số liệu V/E/F/degree cho panel thống kê và exportStateJSON.

export function analyzeGraph(graph) {
  const nodes = graph.nodeList();
  const edges = graph.edgeList();
  const V = nodes.length;
  const E = edges.length;

  let totalLengthKm = 0;
  for (const e of edges) totalLengthKm += e.lengthKm;

  if (V === 0) {
    return {
      vertices: 0,
      edges: 0,
      components: 0,
      faces: 1,
      oddDegreeCount: 0,
      isolatedCount: 0,
      totalLengthKm: 0,
      avgDegree: 0,
      isConnected: false,
      hasEulerCircuit: false,
      hasEulerPath: false,
      eulerStatusVi: 'Đồ thị rỗng',
      satisfiesPlanarBound: true,
      adjacencyList: [],
    };
  }

  const visited = new Set();
  let components = 0;
  for (const startNode of nodes) {
    if (visited.has(startNode.id)) continue;
    components += 1;
    const queue = [startNode.id];
    visited.add(startNode.id);
    while (queue.length > 0) {
      const u = queue.shift();
      for (const eid of graph.incidentEdges(u)) {
        const e = graph.edge(eid);
        const v = e.u === u ? e.v : e.u;
        if (!visited.has(v)) {
          visited.add(v);
          queue.push(v);
        }
      }
    }
  }

  let oddDegreeCount = 0;
  let isolatedCount = 0;
  const adjacencyList = nodes.map((n) => {
    const inc = graph.incidentEdges(n.id);
    if (inc.length === 0) isolatedCount += 1;
    if (inc.length % 2 !== 0) oddDegreeCount += 1;
    const neighbors = inc
      .map((eid) => {
        const e = graph.edge(eid);
        const otherId = e.u === n.id ? e.v : e.u;
        const otherNode = graph.node(otherId);
        return {
          nodeId: otherId,
          label: otherNode ? otherNode.label : String(otherId),
          edgeId: eid,
          typeName: e.typeName,
          speedKmh: e.speedKmh,
          lengthKm: e.lengthKm,
          timeMin: e.timeMin,
        };
      })
      .sort((a, b) => a.label.localeCompare(b.label));
    return {
      nodeId: n.id,
      label: n.label,
      isIntersection: n.isIntersection,
      degree: inc.length,
      neighbors,
    };
  });

  // Công thức Euler tổng quát trên mặt phẳng: V - E + F = C + 1
  const faces = E - V + components + 1;
  const avgDegree = (2 * E) / V;
  const isConnected = components === 1;
  const nonIsolatedComponents = components - isolatedCount;
  const activeConnected = E > 0 && nonIsolatedComponents <= 1;
  const hasEulerCircuit = activeConnected && oddDegreeCount === 0;
  const hasEulerPath = activeConnected && (oddDegreeCount === 0 || oddDegreeCount === 2);

  let eulerStatusVi = 'Không có đường đi Euler';
  if (E === 0) eulerStatusVi = 'Chưa có cạnh nào';
  else if (!activeConnected) eulerStatusVi = 'Đồ thị không liên thông';
  else if (hasEulerCircuit) eulerStatusVi = 'Có chu trình Euler (mọi đỉnh bậc chẵn)';
  else if (hasEulerPath) eulerStatusVi = 'Có đường đi Euler (đúng 2 đỉnh bậc lẻ)';
  else eulerStatusVi = `Không Euler (${oddDegreeCount} đỉnh bậc lẻ)`;

  const satisfiesPlanarBound = V < 3 || E <= 3 * V - 6;

  return {
    vertices: V,
    edges: E,
    components,
    faces,
    oddDegreeCount,
    isolatedCount,
    totalLengthKm,
    avgDegree,
    isConnected,
    hasEulerCircuit,
    hasEulerPath,
    eulerStatusVi,
    satisfiesPlanarBound,
    adjacencyList,
  };
}
