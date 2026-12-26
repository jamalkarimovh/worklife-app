import L from 'leaflet';
import { AZERBAIJAN_REGIONS } from '../../core/countryConfig.ts';

export type MapColorTheme = 'light' | 'dark';

export interface WorkLifeMapPalette {
  land: string;
  waterAndBlocks: string;
  roadFill: string;
  roadCasing: string;
  accent: string;
  routeGlow: string;
  labelText: string;
  cardBg: string;
  cardBorder: string;
}

/**
 * Official Map #4 Palette — Obsidian Gold Pro
 */
export const OBSIDIAN_GOLD_PRO_PALETTE: WorkLifeMapPalette = {
  land: '#111113',
  waterAndBlocks: '#1C1C20',
  roadFill: '#2D2D33',
  roadCasing: '#3A3A42',
  accent: '#F59E0B',
  routeGlow: 'rgba(245, 158, 11, 0.32)',
  labelText: '#A1A1AA',
  cardBg: '#18181B',
  cardBorder: '#27272A',
};

export const BAKU_MAP_PALETTE: Record<MapColorTheme, WorkLifeMapPalette> = {
  light: OBSIDIAN_GOLD_PRO_PALETTE,
  dark: OBSIDIAN_GOLD_PRO_PALETTE,
};

function tileXToLng(x: number, z: number): number {
  return (x / Math.pow(2, z)) * 360 - 180;
}

function tileYToLat(y: number, z: number): number {
  const n = Math.PI - (2 * Math.PI * y) / Math.pow(2, z);
  return (180 / Math.PI) * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n)));
}

function projectToTilePx(
  lat: number,
  lng: number,
  west: number,
  east: number,
  north: number,
  south: number,
  size: number
): [number, number] {
  const px = ((lng - west) / (east - west)) * size;
  const py = ((north - lat) / (north - south)) * size;
  return [px, py];
}

const BAKU_LANDMARKS: Array<{ name: string; lat: number; lng: number; kind: 'metro' | 'district' }> = [
  { name: 'M 28 May', lat: 40.3794, lng: 49.8481, kind: 'metro' },
  { name: 'M Gənclik', lat: 40.3999, lng: 49.8505, kind: 'metro' },
  { name: 'M Nərimanov', lat: 40.4029, lng: 49.8706, kind: 'metro' },
  { name: 'M Elmlər', lat: 40.3752, lng: 49.8154, kind: 'metro' },
  { name: 'M Nizami', lat: 40.3792, lng: 49.8295, kind: 'metro' },
  { name: 'M Xətai', lat: 40.3832, lng: 49.8712, kind: 'metro' },
  { name: 'M Koroğlu', lat: 40.4202, lng: 49.9182, kind: 'metro' },
  { name: 'Yasamal', lat: 40.3835, lng: 49.805, kind: 'district' },
  { name: 'Ağ Şəhər', lat: 40.382, lng: 49.8985, kind: 'district' },
  { name: 'İçərişəhər', lat: 40.3661, lng: 49.8352, kind: 'district' },
  { name: 'Nərimanov r.', lat: 40.411, lng: 49.8671, kind: 'district' },
];

const BAKU_ROADS: Array<{ width: number; oneWay?: boolean; pts: Array<[number, number]> }> = [
  // Neftçilər pr. (Bulvar sahili)
  {
    width: 4,
    pts: [
      [40.348, 49.831],
      [40.367, 49.839],
      [40.374, 49.856],
      [40.378, 49.885],
      [40.383, 49.915],
    ],
  },
  // Heydər Əliyev pr.
  {
    width: 4.5,
    pts: [
      [40.386, 49.854],
      [40.397, 49.869],
      [40.409, 49.886],
      [40.419, 49.912],
    ],
  },
  // Azadlıq pr.
  {
    width: 3.5,
    pts: [
      [40.372, 49.845],
      [40.388, 49.844],
      [40.409, 49.841],
      [40.431, 49.841],
    ],
  },
  // Rəşid Behbudov küç. (one-way southbound segment)
  {
    width: 2.8,
    oneWay: true,
    pts: [
      [40.396, 49.847],
      [40.384, 49.846],
      [40.373, 49.848],
    ],
  },
  // Tbilisi pr.
  {
    width: 3.8,
    pts: [
      [40.385, 49.829],
      [40.396, 49.819],
      [40.408, 49.808],
      [40.418, 49.798],
    ],
  },
  // Babək pr.
  {
    width: 3.8,
    pts: [
      [40.386, 49.874],
      [40.391, 49.902],
      [40.395, 49.935],
    ],
  },
  // Ziya Bünyadov pr.
  {
    width: 3.5,
    pts: [
      [40.416, 49.821],
      [40.419, 49.856],
      [40.422, 49.895],
      [40.421, 49.921],
    ],
  },
  // Mətbuat / İnşaatçılar / Yasamal
  {
    width: 2.8,
    pts: [
      [40.372, 49.805],
      [40.378, 49.825],
      [40.381, 49.848],
    ],
  },
  // Təbriz küç. (one-way westbound/north corridor)
  {
    width: 2.8,
    oneWay: true,
    pts: [
      [40.388, 49.852],
      [40.398, 49.861],
      [40.409, 49.871],
    ],
  },
  // Xətai pr.
  {
    width: 2.8,
    pts: [
      [40.381, 49.853],
      [40.383, 49.871],
      [40.385, 49.895],
    ],
  },
];

// Key Baku traffic intersections with traffic signals & pedestrian crossings
const BAKU_TRAFFIC_NODES: Array<[number, number]> = [
  [40.3794, 49.8481], // 28 May
  [40.3999, 49.8505], // Gənclik
  [40.4029, 49.8706], // Nərimanov
  [40.385, 49.829], // Tbilisi / 20 Yanvar corridor
  [40.3752, 49.8154], // Elmlər
  [40.3832, 49.8712], // Xətai
];

// Approximate Caspian Sea Bay polygon south-east of Baku Boulevard
const CASPIAN_SEA_POLY: Array<[number, number]> = [
  [40.345, 49.832],
  [40.365, 49.842],
  [40.372, 49.859],
  [40.376, 49.889],
  [40.381, 49.935],
  [40.31, 49.96],
  [40.31, 49.82],
];

/**
 * Custom 4-color minimalist Bolt/Uber-inspired vector Canvas tile layer for Baku.
 * Renders cleanly offline/online with Light and Dark themes, one-way street markers,
 * intersections, and metro/district labels.
 */
export function createBakuCanvasTileLayer(theme: MapColorTheme = 'light'): L.GridLayer {
  const palette = BAKU_MAP_PALETTE[theme];

  const BakuLayer = L.GridLayer.extend({
    createTile(coords: L.Coords): HTMLElement {
      const tile = document.createElement('canvas');
      const size = this.getTileSize();
      tile.width = size.x;
      tile.height = size.y;
      tile.setAttribute('data-map-theme', theme);

      const ctx = tile.getContext('2d');
      if (!ctx) return tile;

      const s = size.x;
      const west = tileXToLng(coords.x, coords.z);
      const east = tileXToLng(coords.x + 1, coords.z);
      const north = tileYToLat(coords.y, coords.z);
      const south = tileYToLat(coords.y + 1, coords.z);

      // 1. Minimalist urban land base
      ctx.fillStyle = palette.land;
      ctx.fillRect(0, 0, s, s);

      // 2. Subtle Bolt/Uber geometric block grid
      ctx.strokeStyle = palette.waterAndBlocks;
      ctx.lineWidth = 1;
      const step = 32;
      for (let i = 0; i <= s; i += step) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, s);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(0, i);
        ctx.lineTo(s, i);
        ctx.stroke();
      }

      // 3. Caspian Sea Bay (Color #2)
      ctx.fillStyle = palette.waterAndBlocks;
      ctx.beginPath();
      CASPIAN_SEA_POLY.forEach(([lat, lng], idx) => {
        const [px, py] = projectToTilePx(lat, lng, west, east, north, south, s);
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.closePath();
      ctx.fill();

      // 4. Road casing & crisp road fill (Color #3 + #4)
      for (const road of BAKU_ROADS) {
        ctx.strokeStyle = palette.roadCasing;
        ctx.lineWidth = road.width + 2.5;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        road.pts.forEach(([lat, lng], idx) => {
          const [px, py] = projectToTilePx(lat, lng, west, east, north, south, s);
          if (idx === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.stroke();

        ctx.strokeStyle = palette.roadFill;
        ctx.lineWidth = road.width;
        ctx.beginPath();
        road.pts.forEach(([lat, lng], idx) => {
          const [px, py] = projectToTilePx(lat, lng, west, east, north, south, s);
          if (idx === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.stroke();

        // One-way direction indicator dots/ticks
        if (road.oneWay && road.pts.length >= 2) {
          const [p1Lat, p1Lng] = road.pts[0];
          const [p2Lat, p2Lng] = road.pts[1];
          const midLat = (p1Lat + p2Lat) / 2;
          const midLng = (p1Lng + p2Lng) / 2;
          const [mx, my] = projectToTilePx(midLat, midLng, west, east, north, south, s);
          if (mx >= 0 && mx <= s && my >= 0 && my <= s) {
            ctx.fillStyle = palette.accent;
            ctx.beginPath();
            ctx.arc(mx, my, 2, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // 5. Intersection traffic signal nodes (Obsidian Gold Pro accent)
      for (const [nLat, nLng] of BAKU_TRAFFIC_NODES) {
        const [nx, ny] = projectToTilePx(nLat, nLng, west, east, north, south, s);
        if (nx < -8 || nx > s + 8 || ny < -8 || ny > s + 8) continue;
        ctx.fillStyle = palette.cardBg;
        ctx.beginPath();
        ctx.arc(nx, ny, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = palette.roadCasing;
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.fillStyle = palette.accent;
        ctx.beginPath();
        ctx.arc(nx, ny, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }

      // 6. Landmarks (Metro, Districts & All-Azerbaijan cities/regions using Color #4 accent)
      ctx.font = 'bold 10px sans-serif';
      for (const lm of BAKU_LANDMARKS) {
        const [px, py] = projectToTilePx(lm.lat, lm.lng, west, east, north, south, s);
        if (px < -40 || px > s + 40 || py < -20 || py > s + 20) continue;

        if (lm.kind === 'metro') {
          ctx.fillStyle = palette.accent;
          ctx.beginPath();
          ctx.arc(px, py, 3.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = lm.kind === 'metro' ? palette.accent : palette.labelText;
        ctx.fillText(lm.name, px + 6, py + 3);
      }

      for (const reg of AZERBAIJAN_REGIONS) {
        const [px, py] = projectToTilePx(reg.coords.lat, reg.coords.lng, west, east, north, south, s);
        if (px < -50 || px > s + 50 || py < -20 || py > s + 20) continue;
        ctx.fillStyle = palette.accent;
        ctx.beginPath();
        ctx.arc(px, py, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = palette.labelText;
        ctx.fillText(reg.nameAz, px + 6, py + 3);
      }

      return tile;
    },
  });

  return new (BakuLayer as unknown as new (opts?: L.GridLayerOptions) => L.GridLayer)({
    zIndex: 1,
    updateWhenZooming: false,
    updateWhenIdle: true,
    keepBuffer: 1,
  });
}
