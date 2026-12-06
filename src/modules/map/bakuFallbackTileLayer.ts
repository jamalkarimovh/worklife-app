import L from 'leaflet';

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
  { name: 'Yasamal', lat: 40.3835, lng: 49.805, kind: 'district' },
  { name: 'Ağ Şəhər', lat: 40.382, lng: 49.8985, kind: 'district' },
  { name: 'İçərişəhər', lat: 40.3661, lng: 49.8352, kind: 'district' },
  { name: 'Nərimanov r.', lat: 40.411, lng: 49.8671, kind: 'district' },
];

const BAKU_ROADS: Array<{ width: number; pts: Array<[number, number]> }> = [
  // Neftçilər pr. (Bulvar sahili)
  {
    width: 3.5,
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
    width: 4,
    pts: [
      [40.386, 49.854],
      [40.397, 49.869],
      [40.409, 49.886],
      [40.419, 49.912],
    ],
  },
  // Azadlıq pr.
  {
    width: 3,
    pts: [
      [40.372, 49.845],
      [40.388, 49.844],
      [40.409, 49.841],
      [40.431, 49.841],
    ],
  },
  // Tbilisi pr.
  {
    width: 3.5,
    pts: [
      [40.385, 49.829],
      [40.396, 49.819],
      [40.408, 49.808],
      [40.418, 49.798],
    ],
  },
  // Babək pr.
  {
    width: 3.5,
    pts: [
      [40.386, 49.874],
      [40.391, 49.902],
      [40.395, 49.935],
    ],
  },
  // Mətbuat / Yasamal
  {
    width: 2.5,
    pts: [
      [40.372, 49.805],
      [40.378, 49.825],
      [40.381, 49.848],
    ],
  },
  // Təbriz küç.
  {
    width: 2.5,
    pts: [
      [40.388, 49.852],
      [40.398, 49.861],
      [40.409, 49.871],
    ],
  },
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
 * Local Canvas vector/grid Baku map layer so WorkLife maps ALWAYS render immediately
 * even when external OpenStreetMap / CartoDB tile servers are offline or blocked.
 */
export function createBakuCanvasTileLayer(): L.GridLayer {
  const BakuLayer = L.GridLayer.extend({
    createTile(coords: L.Coords): HTMLElement {
      const tile = document.createElement('canvas');
      const size = this.getTileSize();
      tile.width = size.x;
      tile.height = size.y;

      const ctx = tile.getContext('2d');
      if (!ctx) return tile;

      const s = size.x;
      const west = tileXToLng(coords.x, coords.z);
      const east = tileXToLng(coords.x + 1, coords.z);
      const north = tileYToLat(coords.y, coords.z);
      const south = tileYToLat(coords.y + 1, coords.z);

      // Base urban land background
      ctx.fillStyle = '#EEF2F6';
      ctx.fillRect(0, 0, s, s);

      // Subtle urban block grid
      ctx.strokeStyle = '#E2E8F0';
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

      // Caspian Sea coastline
      ctx.fillStyle = '#BAE6FD';
      ctx.beginPath();
      CASPIAN_SEA_POLY.forEach(([lat, lng], idx) => {
        const [px, py] = projectToTilePx(lat, lng, west, east, north, south, s);
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.closePath();
      ctx.fill();

      // Road casing & inner road lines
      for (const road of BAKU_ROADS) {
        ctx.strokeStyle = '#CBD5E1';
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

        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = road.width;
        ctx.beginPath();
        road.pts.forEach(([lat, lng], idx) => {
          const [px, py] = projectToTilePx(lat, lng, west, east, north, south, s);
          if (idx === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.stroke();
      }

      // Landmarks (Metro & Districts)
      ctx.font = 'bold 10px sans-serif';
      for (const lm of BAKU_LANDMARKS) {
        const [px, py] = projectToTilePx(lm.lat, lm.lng, west, east, north, south, s);
        if (px < -40 || px > s + 40 || py < -20 || py > s + 20) continue;

        if (lm.kind === 'metro') {
          ctx.fillStyle = '#0D9488';
          ctx.beginPath();
          ctx.arc(px, py, 3.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = lm.kind === 'metro' ? '#0F766E' : '#475569';
        ctx.fillText(lm.name, px + 6, py + 3);
      }

      return tile;
    },
  });

  return new (BakuLayer as unknown as new (opts?: L.GridLayerOptions) => L.GridLayer)({
    zIndex: 1,
  });
}
