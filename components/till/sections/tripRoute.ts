// The Asia trip, Oct to Nov 2026, in the order it was travelled. Cities only: nothing here is more
// precise than a city centre. Day trips and one-night stops (Singapore, Furong, Hakone, Mt Fuji, Osaka)
// are folded into the nearest stop so the labels stay readable.
export type Stop = {
  name: string;
  lon: number;
  lat: number;
  label: [dx: number, dy: number, anchor: 'start' | 'middle' | 'end'];
  minor?: boolean; // label hidden on small screens
};

export const STOPS: Stop[] = [
  { name: 'Johor Bahru', lon: 103.74, lat: 1.49, label: [9, 4, 'start'] },
  { name: 'Beijing', lon: 116.4, lat: 39.9, label: [9, 4, 'start'] },
  { name: 'Xi’an', lon: 108.94, lat: 34.34, label: [-9, 4, 'end'], minor: true },
  { name: 'Chongqing', lon: 106.55, lat: 29.56, label: [-4, 16, 'end'], minor: true },
  { name: 'Zhangjiajie', lon: 110.48, lat: 29.12, label: [2, 16, 'start'], minor: true },
  { name: 'Shanghai', lon: 121.47, lat: 31.23, label: [-8, -7, 'end'] },
  { name: 'Taipei', lon: 121.56, lat: 25.03, label: [9, 4, 'start'] },
  { name: 'Seoul', lon: 126.98, lat: 37.57, label: [0, -9, 'middle'] },
  { name: 'Busan', lon: 129.08, lat: 35.18, label: [8, -3, 'start'], minor: true },
  { name: 'Jeju', lon: 126.53, lat: 33.5, label: [-8, 5, 'end'], minor: true },
  { name: 'Tokyo', lon: 139.69, lat: 35.69, label: [9, 13, 'start'] },
  { name: 'Kyoto', lon: 135.77, lat: 35.01, label: [0, -10, 'middle'], minor: true },
  { name: 'Hiroshima', lon: 132.46, lat: 34.39, label: [0, 18, 'middle'], minor: true },
];

// Read aloud in place of the drawing, so this one names the folded-in stops too.
export const ROUTE_LABEL = 'Route of the trip: Johor Bahru and Singapore, Beijing, Xi’an, Chongqing, Zhangjiajie, Shanghai, Taipei, Seoul, Busan, Jeju, Tokyo, Mount Fuji, Kyoto, Osaka, Hiroshima, then back to Tokyo.';

const WEST = 100, NORTH = 41, X_SCALE = 11.5, Y_SCALE = 14; // degrees to drawing units
const FOLD_LAT = 22, FOLD_GAP = 40;
export const VIEW_BOX = '-4 -6 508 330';

// Not to scale south of Taiwan: Johor Bahru sits just below the map, so the long first leg
// does not squash everything else into the top of the card.
export function toXY({ lon, lat }: Pick<Stop, 'lon' | 'lat'>): [number, number] {
  const y = lat < FOLD_LAT ? (NORTH - FOLD_LAT) * Y_SCALE + FOLD_GAP : (NORTH - lat) * Y_SCALE;
  return [Math.round((lon - WEST) * X_SCALE), Math.round(y)];
}

const tokyo = toXY(STOPS.find((stop) => stop.name === 'Tokyo')!);
const hiroshima = toXY(STOPS.at(-1)!);
// The last leg bows north, so the ride back to Tokyo does not retrace the ride out.
const back = `Q${Math.round((tokyo[0] + hiroshima[0]) / 2)} ${hiroshima[1] - 64} ${tokyo.join(' ')}`;

export const ROUTE_PATH = `M${STOPS.map((stop) => toXY(stop).join(' ')).join(' L')} ${back}`;
