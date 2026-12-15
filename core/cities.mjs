// Approximate province centres (degrees), in licence plate order. No device location.
const centres = [
  ["Adana", 37, 35.32],
  ["Adıyaman", 37.76, 38.28],
  ["Afyonkarahisar", 38.76, 30.54],
  ["Ağrı", 39.72, 43.05],
  ["Amasya", 40.65, 35.83],
  ["Ankara", 39.93, 32.86],
  ["Antalya", 36.89, 30.7],
  ["Artvin", 41.18, 41.82],
  ["Aydın", 37.85, 27.84],
  ["Balıkesir", 39.65, 27.89],
  ["Bilecik", 40.14, 29.98],
  ["Bingöl", 38.89, 40.5],
  ["Bitlis", 38.4, 42.11],
  ["Bolu", 40.73, 31.61],
  ["Burdur", 37.72, 30.29],
  ["Bursa", 40.19, 29.06],
  ["Çanakkale", 40.15, 26.41],
  ["Çankırı", 40.6, 33.62],
  ["Çorum", 40.55, 34.96],
  ["Denizli", 37.78, 29.09],
  ["Diyarbakır", 37.91, 40.23],
  ["Edirne", 41.68, 26.56],
  ["Elazığ", 38.68, 39.22],
  ["Erzincan", 39.75, 39.49],
  ["Erzurum", 39.9, 41.27],
  ["Eskişehir", 39.77, 30.52],
  ["Gaziantep", 37.07, 37.38],
  ["Giresun", 40.92, 38.39],
  ["Gümüşhane", 40.46, 39.48],
  ["Hakkâri", 37.57, 43.74],
  ["Hatay", 36.2, 36.16],
  ["Isparta", 37.76, 30.55],
  ["Mersin", 36.8, 34.63],
  ["İstanbul", 41.01, 28.98],
  ["İzmir", 38.42, 27.14],
  ["Kars", 40.6, 43.1],
  ["Kastamonu", 41.38, 33.78],
  ["Kayseri", 38.72, 35.49],
  ["Kırklareli", 41.74, 27.22],
  ["Kırşehir", 39.15, 34.16],
  ["Kocaeli", 40.77, 29.92],
  ["Konya", 37.87, 32.49],
  ["Kütahya", 39.42, 29.98],
  ["Malatya", 38.35, 38.31],
  ["Manisa", 38.62, 27.43],
  ["Kahramanmaraş", 37.58, 36.93],
  ["Mardin", 37.31, 40.74],
  ["Muğla", 37.22, 28.36],
  ["Muş", 38.74, 41.49],
  ["Nevşehir", 38.62, 34.72],
  ["Niğde", 37.97, 34.68],
  ["Ordu", 40.98, 37.88],
  ["Rize", 41.02, 40.52],
  ["Sakarya", 40.78, 30.4],
  ["Samsun", 41.29, 36.33],
  ["Siirt", 37.93, 41.94],
  ["Sinop", 42.03, 35.15],
  ["Sivas", 39.75, 37.02],
  ["Tekirdağ", 40.98, 27.51],
  ["Tokat", 40.32, 36.55],
  ["Trabzon", 41, 39.72],
  ["Tunceli", 39.11, 39.55],
  ["Şanlıurfa", 37.16, 38.79],
  ["Uşak", 38.68, 29.41],
  ["Van", 38.49, 43.38],
  ["Yozgat", 39.82, 34.81],
  ["Zonguldak", 41.46, 31.79],
  ["Aksaray", 38.37, 34.03],
  ["Bayburt", 40.26, 40.23],
  ["Karaman", 37.18, 33.22],
  ["Kırıkkale", 39.85, 33.51],
  ["Batman", 37.88, 41.13],
  ["Şırnak", 37.52, 42.46],
  ["Bartın", 41.63, 32.34],
  ["Ardahan", 41.11, 42.7],
  ["Iğdır", 39.92, 44.04],
  ["Yalova", 40.65, 29.28],
  ["Karabük", 41.2, 32.62],
  ["Kilis", 36.72, 37.12],
  ["Osmaniye", 37.07, 36.25],
  ["Düzce", 40.84, 31.16],
];
export const cities = centres.map(([name]) => name);
const aliases = {
  İzmit: "Kocaeli",
  Adapazarı: "Sakarya",
  Antakya: "Hatay",
  Urfa: "Şanlıurfa",
  Antep: "Gaziantep",
  Maraş: "Kahramanmaraş",
  Afyon: "Afyonkarahisar",
  İçel: "Mersin",
};
// SQLite lower() handles ASCII only. Fold Turkish letters identically on both sides.
const letters = "ÇçĞğİıÖöŞşÜüÂâ";
const ascii = "ccggiioossuuaa";
const key = (s) =>
  s
    .trim()
    .replace(/[ÇçĞğİıÖöŞşÜüÂâ]/g, (c) => ascii[letters.indexOf(c)])
    .toLowerCase();
const byName = new Map(centres.map((c) => [key(c[0]), c]));
for (const [alt, name] of Object.entries(aliases))
  byName.set(key(alt), byName.get(key(name)));
const rad = Math.PI / 180;
function km([, x, y], [, a, b]) {
  const h =
    Math.sin(((x - a) * rad) / 2) ** 2 +
    Math.cos(x * rad) * Math.cos(a * rad) * Math.sin(((y - b) * rad) / 2) ** 2;
  return Math.round(12742 * Math.asin(Math.sqrt(h)));
}
const cityKey = [...letters].reduce(
  (expr, c, i) => `replace(${expr},'${c}','${ascii[i]}')`,
  "trim(json_extract(p.data,'$.city'))",
);
// Hex keys keep free text out of JSON path syntax. Distances are a single bound parameter.
export const distanceSQL = `coalesce(json_extract(?, '$.' || hex(lower(${cityKey}))), 9999)`;
const hex = (s) =>
  Array.from(new TextEncoder().encode(s), (b) =>
    b.toString(16).padStart(2, "0"),
  )
    .join("")
    .toUpperCase();
export function distances(city) {
  const name = key(city),
    origin = byName.get(name);
  const ranks = { [hex(name)]: 0 };
  if (origin) for (const [k, to] of byName) ranks[hex(k)] = km(origin, to);
  return JSON.stringify(ranks);
}
