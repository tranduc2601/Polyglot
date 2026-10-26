import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const geojsonPath = path.join(root, "apps/web/public/textures/ne_110m_admin_0_countries.geojson");
const outPath = path.join(root, "apps/web/src/geo-borders.ts");

const geo = JSON.parse(fs.readFileSync(geojsonPath, "utf8"));

const viRings = [];
const zhRings = [];
const ukRings = [];
const usRings = [];
const worldSegments = [];

for (const f of geo.features) {
  const name = f.properties.NAME || "";
  const iso = f.properties.ISO_A2 || "";
  const geom = f.geometry;
  const rings = geom.type === "Polygon" ? geom.coordinates : geom.type === "MultiPolygon" ? geom.coordinates.flat(1) : [];

  if (iso === "VN" || name.includes("Vietnam")) {
    for (const r of rings) {
      viRings.push(r.map((p) => [Math.round(p[0] * 100) / 100, Math.round(p[1] * 100) / 100]));
    }
  } else if (iso === "CN" || name.includes("China")) {
    for (const r of rings) {
      zhRings.push(r.map((p) => [Math.round(p[0] * 100) / 100, Math.round(p[1] * 100) / 100]));
    }
  } else if (iso === "GB" || name.includes("United Kingdom")) {
    for (const r of rings) {
      ukRings.push(r.map((p) => [Math.round(p[0] * 100) / 100, Math.round(p[1] * 100) / 100]));
    }
  } else if (iso === "US" || name.includes("United States")) {
    for (const r of rings) {
      usRings.push(r.map((p) => [Math.round(p[0] * 100) / 100, Math.round(p[1] * 100) / 100]));
    }
  } else {
    for (const r of rings) {
      for (let i = 0; i < r.length - 1; i++) {
        worldSegments.push(
          Math.round(r[i][0] * 10) / 10,
          Math.round(r[i][1] * 10) / 10,
          Math.round(r[i + 1][0] * 10) / 10,
          Math.round(r[i + 1][1] * 10) / 10
        );
      }
    }
  }
}

// Ensure Vietnamese sovereignty over seas and islands (Hoàng Sa, Trường Sa, Phú Quốc, Côn Đảo)
const VIETNAM_ISLANDS = [
  // Đảo Phú Quốc
  [[103.82, 10.02], [104.08, 10.02], [104.14, 10.35], [103.95, 10.45], [103.82, 10.25], [103.82, 10.02]],
  // Côn Đảo
  [[106.52, 8.62], [106.68, 8.62], [106.68, 8.75], [106.52, 8.75], [106.52, 8.62]],
  // Đảo Bạch Long Vĩ
  [[107.7, 20.1], [107.75, 20.1], [107.75, 20.16], [107.7, 20.16], [107.7, 20.1]],
  // Quần đảo Hoàng Sa (Paracel Islands)
  [[111.2, 15.8], [112.8, 15.8], [113.0, 17.2], [111.4, 17.2], [111.2, 15.8]],
  // Quần đảo Trường Sa (Spratly Islands)
  [[111.6, 7.5], [116.8, 7.5], [117.0, 11.8], [113.8, 11.8], [111.6, 7.5]],
];
viRings.push(...VIETNAM_ISLANDS);

const tsContent = `// Auto-generated real-world country border coordinates from Natural Earth 1:110m
export const VIETNAM_BORDER_RINGS: [number, number][][] = ${JSON.stringify(viRings)};
export const CHINA_BORDER_RINGS: [number, number][][] = ${JSON.stringify(zhRings)};
export const UK_BORDER_RINGS: [number, number][][] = ${JSON.stringify(ukRings)};
export const US_BORDER_RINGS: [number, number][][] = ${JSON.stringify(usRings)};
export const WORLD_BORDER_SEGMENTS: number[] = ${JSON.stringify(worldSegments)};
`;

fs.writeFileSync(outPath, tsContent, "utf8");
console.log("geo-borders.ts successfully generated! Size in KB:", Math.round(tsContent.length / 1024));
