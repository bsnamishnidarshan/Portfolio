export type CityKey = "bengaluru" | "chennai" | "mumbai";

export type ZoneTier =
  | "CBD / Tech Corridor"
  | "Dense Residential"
  | "Outer Arterial";

export interface ZoneBlueprint {
  index: number;
  zoneId: string;
  name: string;
  tier: ZoneTier;
  lat: number;
  lon: number;
  xKm: number;
  yKm: number;
  baseDemandPerHr: number;
  baseRiders: number;
  basePickers: number;
  maxRiders: number;
  radiusKm: number;
  baseSpeedKmh: number;
  congestionFactor: number;
}

export interface TopologyEdge {
  sourceIdx: number;
  targetIdx: number;
  sourceId: string;
  targetId: string;
  travelTimeMin: number;
}

export interface CityTopology {
  cityKey: CityKey;
  label: string;
  name: string;
  centerLat: number;
  centerLon: number;
  zones: ZoneBlueprint[];
  travelTimeMin: number[][];
  edges: TopologyEdge[];
}

type RawZoneTuple = [
  zoneId: string,
  name: string,
  tier: ZoneTier,
  lat: number,
  lon: number,
  baseDemandPerHr: number,
  baseRiders: number,
  basePickers: number,
  maxRiders: number,
  radiusKm: number,
  baseSpeedKmh: number,
  congestionFactor: number,
];

const RAW_CITY_DEFINITIONS: Record<
  CityKey,
  {
    label: string;
    name: string;
    centerLat: number;
    centerLon: number;
    zones: RawZoneTuple[];
  }
> = {
  bengaluru: {
    label: "Bengaluru",
    name: "Bengaluru (High-Traffic Quick-Commerce)",
    centerLat: 12.955,
    centerLon: 77.625,
    zones: [
      ["BLR00", "MG Road / CBD", "CBD / Tech Corridor", 12.9756, 77.6066, 54.0, 19, 8, 36, 1.5, 19.0, 1.38],
      ["BLR01", "Indiranagar 100ft Rd", "CBD / Tech Corridor", 12.9784, 77.6408, 60.0, 20, 8, 38, 1.5, 20.0, 1.32],
      ["BLR02", "Koramangala 4th Block", "CBD / Tech Corridor", 12.9352, 77.6245, 64.0, 21, 9, 40, 1.4, 18.5, 1.40],
      ["BLR03", "HSR Layout Sector 2", "Dense Residential", 12.9121, 77.6446, 50.0, 18, 7, 34, 1.7, 21.5, 1.24],
      ["BLR04", "Bellandur ORR", "CBD / Tech Corridor", 12.9260, 77.6762, 58.0, 19, 8, 38, 1.6, 17.5, 1.48],
      ["BLR05", "Marathahalli Bridge", "CBD / Tech Corridor", 12.9592, 77.6974, 52.0, 18, 7, 34, 1.7, 18.0, 1.44],
      ["BLR06", "Whitefield ITPL", "CBD / Tech Corridor", 12.9850, 77.7366, 48.0, 18, 7, 34, 2.0, 20.5, 1.30],
      ["BLR07", "BTM / Silk Board", "Dense Residential", 12.9166, 77.6101, 56.0, 19, 8, 36, 1.5, 16.8, 1.52],
      ["BLR08", "Jayanagar 4th Block", "Dense Residential", 12.9250, 77.5938, 40.0, 17, 6, 30, 1.7, 22.5, 1.18],
      ["BLR09", "JP Nagar 7th Phase", "Dense Residential", 12.8918, 77.5858, 36.0, 16, 6, 28, 1.9, 23.0, 1.16],
      ["BLR10", "Electronic City Ph1", "Outer Arterial", 12.8452, 77.6602, 34.0, 16, 6, 28, 2.2, 25.0, 1.12],
      ["BLR11", "Sarjapur Road", "Outer Arterial", 12.9010, 77.7050, 38.0, 16, 6, 30, 2.1, 21.0, 1.26],
      ["BLR12", "Malleshwaram", "Dense Residential", 13.0031, 77.5643, 35.0, 16, 6, 28, 1.7, 23.0, 1.15],
      ["BLR13", "Rajajinagar", "Dense Residential", 12.9982, 77.5530, 32.0, 15, 5, 26, 1.8, 23.5, 1.14],
      ["BLR14", "Hebbal Flyover", "Outer Arterial", 13.0358, 77.5970, 30.0, 15, 5, 26, 2.1, 22.0, 1.28],
      ["BLR15", "Yelahanka New Town", "Outer Arterial", 13.1007, 77.5963, 24.0, 14, 5, 24, 2.3, 26.5, 1.05],
    ],
  },
  chennai: {
    label: "Chennai",
    name: "Chennai (OMR & Core Arterial Grid)",
    centerLat: 13.020,
    centerLon: 80.220,
    zones: [
      ["CHN00", "T. Nagar Pondy Bazaar", "CBD / Tech Corridor", 13.0418, 80.2341, 62.0, 20, 8, 38, 1.4, 18.0, 1.44],
      ["CHN01", "Nungambakkam", "CBD / Tech Corridor", 13.0569, 80.2425, 52.0, 18, 8, 34, 1.5, 19.5, 1.34],
      ["CHN02", "Egmore / Central", "CBD / Tech Corridor", 13.0732, 80.2609, 46.0, 17, 7, 32, 1.6, 19.0, 1.36],
      ["CHN03", "Guindy Industrial", "CBD / Tech Corridor", 13.0067, 80.2206, 54.0, 19, 8, 36, 1.6, 18.5, 1.40],
      ["CHN04", "Adyar", "Dense Residential", 13.0012, 80.2565, 44.0, 17, 7, 32, 1.7, 22.0, 1.18],
      ["CHN05", "Mylapore", "Dense Residential", 13.0368, 80.2676, 38.0, 16, 6, 30, 1.6, 21.5, 1.22],
      ["CHN06", "Anna Nagar", "Dense Residential", 13.0850, 80.2101, 48.0, 18, 7, 34, 1.8, 23.0, 1.16],
      ["CHN07", "Vadapalani", "Dense Residential", 13.0500, 80.2121, 45.0, 17, 6, 30, 1.6, 19.8, 1.30],
      ["CHN08", "Velachery", "Dense Residential", 12.9815, 80.2180, 52.0, 18, 7, 34, 1.8, 19.2, 1.35],
      ["CHN09", "Thiruvanmiyur", "Dense Residential", 12.9830, 80.2594, 34.0, 15, 6, 28, 1.9, 23.5, 1.12],
      ["CHN10", "OMR Thoraipakkam", "CBD / Tech Corridor", 12.9380, 80.2377, 56.0, 19, 8, 36, 1.8, 21.0, 1.28],
      ["CHN11", "OMR Sholinganallur", "CBD / Tech Corridor", 12.9010, 80.2279, 50.0, 18, 7, 34, 2.0, 22.0, 1.25],
      ["CHN12", "Porur Junction", "Outer Arterial", 13.0382, 80.1565, 36.0, 16, 6, 28, 2.0, 20.5, 1.28],
      ["CHN13", "Tambaram", "Outer Arterial", 12.9249, 80.1000, 28.0, 15, 5, 26, 2.2, 25.0, 1.10],
      ["CHN14", "Ambattur IT Park", "Outer Arterial", 13.1143, 80.1548, 30.0, 15, 5, 26, 2.1, 24.5, 1.12],
      ["CHN15", "Perambur", "Outer Arterial", 13.1187, 80.2332, 26.0, 14, 5, 24, 2.0, 23.5, 1.15],
    ],
  },
  mumbai: {
    label: "Mumbai",
    name: "Mumbai (Island City & Western Suburbs)",
    centerLat: 19.076,
    centerLon: 72.877,
    zones: [
      ["BOM00", "Lower Parel / Worli", "CBD / Tech Corridor", 18.9977, 72.8267, 64.0, 21, 9, 40, 1.3, 17.5, 1.46],
      ["BOM01", "BKC Bandra Kurla", "CBD / Tech Corridor", 19.0653, 72.8680, 60.0, 20, 8, 38, 1.4, 18.5, 1.40],
      ["BOM02", "Bandra West", "Dense Residential", 19.0596, 72.8295, 50.0, 18, 7, 34, 1.5, 20.0, 1.28],
      ["BOM03", "Dadar TT", "Dense Residential", 19.0178, 72.8478, 48.0, 18, 7, 32, 1.4, 18.5, 1.36],
      ["BOM04", "Andheri West", "Dense Residential", 19.1363, 72.8277, 54.0, 19, 8, 36, 1.6, 19.0, 1.34],
      ["BOM05", "Andheri East MIDC", "CBD / Tech Corridor", 19.1136, 72.8697, 56.0, 19, 8, 36, 1.5, 18.0, 1.42],
      ["BOM06", "Powai Hiranandani", "CBD / Tech Corridor", 19.1176, 72.9060, 46.0, 17, 7, 32, 1.7, 21.0, 1.24],
      ["BOM07", "Goregaon Hub", "Dense Residential", 19.1663, 72.8526, 40.0, 17, 6, 30, 1.7, 21.5, 1.22],
      ["BOM08", "Malad Mindspace", "CBD / Tech Corridor", 19.1874, 72.8484, 44.0, 17, 7, 30, 1.7, 20.5, 1.26],
      ["BOM09", "Borivali West", "Outer Arterial", 19.2307, 72.8567, 32.0, 15, 5, 26, 2.0, 24.0, 1.12],
      ["BOM10", "Kurla West", "Dense Residential", 19.0726, 72.8845, 38.0, 16, 6, 28, 1.6, 18.8, 1.35],
      ["BOM11", "Ghatkopar", "Dense Residential", 19.0860, 72.9082, 36.0, 16, 6, 28, 1.7, 21.0, 1.22],
      ["BOM12", "Chembur", "Dense Residential", 19.0522, 72.9005, 34.0, 16, 6, 28, 1.8, 22.5, 1.16],
      ["BOM13", "Colaba / Fort", "CBD / Tech Corridor", 18.9281, 72.8321, 42.0, 17, 6, 30, 1.5, 20.0, 1.28],
      ["BOM14", "Thane West", "Outer Arterial", 19.2183, 72.9781, 30.0, 15, 5, 26, 2.2, 24.5, 1.12],
      ["BOM15", "Vashi Navi Mumbai", "Outer Arterial", 19.0771, 72.9986, 28.0, 15, 5, 26, 2.2, 26.0, 1.06],
    ],
  },
};

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const rEarth = 6371.0;
  const toRad = Math.PI / 180.0;
  const p1 = lat1 * toRad;
  const p2 = lat2 * toRad;
  const dp = (lat2 - lat1) * toRad;
  const dl = (lon2 - lon1) * toRad;
  const a =
    Math.sin(dp / 2.0) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2.0) ** 2;
  return 2.0 * rEarth * Math.asin(Math.sqrt(Math.min(1.0, a)));
}

function buildCityTopology(cityKey: CityKey): CityTopology {
  const cfg = RAW_CITY_DEFINITIONS[cityKey];
  const cosLat = Math.cos((cfg.centerLat * Math.PI) / 180.0);

  const zones: ZoneBlueprint[] = cfg.zones.map((row, idx) => {
    const [
      zoneId,
      name,
      tier,
      lat,
      lon,
      baseDemandPerHr,
      baseRiders,
      basePickers,
      maxRiders,
      radiusKm,
      baseSpeedKmh,
      congestionFactor,
    ] = row;
    const xKm = Number(((lon - cfg.centerLon) * 111.32 * cosLat).toFixed(3));
    const yKm = Number(((lat - cfg.centerLat) * 110.57).toFixed(3));
    return {
      index: idx,
      zoneId,
      name,
      tier,
      lat,
      lon,
      xKm,
      yKm,
      baseDemandPerHr,
      baseRiders,
      basePickers,
      maxRiders,
      radiusKm,
      baseSpeedKmh,
      congestionFactor,
    };
  });

  const n = zones.length;
  const travelTimeMin: number[][] = Array.from({ length: n }, () =>
    Array.from({ length: n }, () => 0)
  );
  const adjSet = new Set<string>();
  const edges: TopologyEdge[] = [];

  for (let i = 0; i < n; i++) {
    const zi = zones[i];
    const dists: Array<{ dist: number; j: number }> = [];
    for (let j = 0; j < n; j++) {
      if (i === j) continue;
      const zj = zones[j];
      const roadKm = haversineKm(zi.lat, zi.lon, zj.lat, zj.lon) * 1.28;
      const avgSpeed =
        0.5 *
        (zi.baseSpeedKmh / zi.congestionFactor + zj.baseSpeedKmh / zj.congestionFactor);
      travelTimeMin[i][j] = Number(((roadKm / Math.max(5.0, avgSpeed)) * 60.0).toFixed(2));
      dists.push({ dist: roadKm, j });
    }
    dists.sort((a, b) => a.dist - b.dist);
    for (const item of dists.slice(0, 3)) {
      const a = Math.min(i, item.j);
      const b = Math.max(i, item.j);
      const key = `${a}-${b}`;
      if (!adjSet.has(key)) {
        adjSet.add(key);
        edges.push({
          sourceIdx: a,
          targetIdx: b,
          sourceId: zones[a].zoneId,
          targetId: zones[b].zoneId,
          travelTimeMin: travelTimeMin[a][b],
        });
      }
    }
  }

  return {
    cityKey,
    label: cfg.label,
    name: cfg.name,
    centerLat: cfg.centerLat,
    centerLon: cfg.centerLon,
    zones,
    travelTimeMin,
    edges,
  };
}

export const CITY_TOPOLOGIES: Record<CityKey, CityTopology> = {
  bengaluru: buildCityTopology("bengaluru"),
  chennai: buildCityTopology("chennai"),
  mumbai: buildCityTopology("mumbai"),
};

export function diurnalDemandMultiplier(hourOfDay: number): number {
  const h = ((hourOfDay % 24) + 24) % 24;
  const morningBump = 0.35 * Math.exp(-0.5 * ((h - 9.5) / 2.0) ** 2);
  const lunchPeak = 0.65 * Math.exp(-0.5 * ((h - 13.0) / 1.8) ** 2);
  const dinnerPeak = 0.95 * Math.exp(-0.5 * ((h - 20.0) / 2.1) ** 2);
  const baseline = 0.42;
  return Number((baseline + morningBump + lunchPeak + dinnerPeak).toFixed(4));
}
