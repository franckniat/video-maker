// Noms français des pays (vers les noms anglais de world-atlas) et villes courantes.
// Ajouter une ville : "nom en minuscules": [longitude, latitude].
export const PAYS: Record<string, string> = {
  cameroun: "Cameroon", rwanda: "Rwanda", senegal: "Senegal", "côte d'ivoire": "Côte d'Ivoire", "cote d'ivoire": "Côte d'Ivoire",
  gabon: "Gabon", congo: "Congo", "rd congo": "Dem. Rep. Congo", rdc: "Dem. Rep. Congo", tchad: "Chad", nigeria: "Nigeria",
  ghana: "Ghana", benin: "Benin", bénin: "Benin", togo: "Togo", mali: "Mali", niger: "Niger", "burkina faso": "Burkina Faso",
  guinee: "Guinea", guinée: "Guinea", "guinée équatoriale": "Eq. Guinea", "guinee equatoriale": "Eq. Guinea", centrafrique: "Central African Rep.",
  kenya: "Kenya", tanzanie: "Tanzania", ouganda: "Uganda", ethiopie: "Ethiopia", éthiopie: "Ethiopia", "afrique du sud": "South Africa",
  maroc: "Morocco", algerie: "Algeria", algérie: "Algeria", tunisie: "Tunisia", egypte: "Egypt", égypte: "Egypt", libye: "Libya",
  soudan: "Sudan", angola: "Angola", zambie: "Zambia", zimbabwe: "Zimbabwe", mozambique: "Mozambique", madagascar: "Madagascar",
  gambie: "Gambia", mauritanie: "Mauritania", namibie: "Namibia", botswana: "Botswana", burundi: "Burundi", somalie: "Somalia",
  france: "France", belgique: "Belgium", suisse: "Switzerland", canada: "Canada", "etats-unis": "United States of America",
  "états-unis": "United States of America", usa: "United States of America", allemagne: "Germany", espagne: "Spain", italie: "Italy",
  "royaume-uni": "United Kingdom", portugal: "Portugal", chine: "China", inde: "India", turquie: "Turkey", dubai: "United Arab Emirates",
  "emirats arabes unis": "United Arab Emirates", israel: "Israel", israël: "Israel", jordanie: "Jordan", liban: "Lebanon", syrie: "Syria",
  irak: "Iraq", iran: "Iran", grece: "Greece", grèce: "Greece", bresil: "Brazil", brésil: "Brazil", mexique: "Mexico", japon: "Japan",
};

export const VILLES: Record<string, [number, number]> = {
  douala: [9.7, 4.05], yaounde: [11.52, 3.85], yaoundé: [11.52, 3.85], bafoussam: [10.42, 5.48], garoua: [13.4, 9.3], kribi: [9.91, 2.94],
  kigali: [30.06, -1.95], dakar: [-17.45, 14.69], abidjan: [-4.03, 5.36], libreville: [9.45, 0.39], brazzaville: [15.27, -4.27],
  kinshasa: [15.31, -4.32], lagos: [3.38, 6.52], abuja: [7.49, 9.06], accra: [-0.19, 5.6], lome: [1.22, 6.13], lomé: [1.22, 6.13],
  cotonou: [2.42, 6.37], bamako: [-8, 12.65], ouagadougou: [-1.52, 12.37], niamey: [2.11, 13.51], ndjamena: [15.04, 12.11],
  "n'djamena": [15.04, 12.11], bangui: [18.56, 4.36], malabo: [8.78, 3.75], nairobi: [36.82, -1.29], "addis-abeba": [38.75, 9.03],
  johannesburg: [28.05, -26.2], "le cap": [18.42, -33.92], casablanca: [-7.59, 33.57], tunis: [10.18, 36.8], "le caire": [31.24, 30.04],
  paris: [2.35, 48.86], bruxelles: [4.35, 50.85], londres: [-0.13, 51.51], montreal: [-73.57, 45.5], montréal: [-73.57, 45.5],
  dubai: [55.27, 25.2], istanbul: [28.98, 41.01], jerusalem: [35.21, 31.77], jérusalem: [35.21, 31.77], nazareth: [35.3, 32.7],
  bethleem: [35.2, 31.7], bethléem: [35.2, 31.7], rome: [12.5, 41.9], athenes: [23.73, 37.98], athènes: [23.73, 37.98], damas: [36.29, 33.51],
  babylone: [44.42, 32.54], antioche: [36.16, 36.2], corinthe: [22.93, 37.94], ephese: [27.34, 37.94], éphèse: [27.34, 37.94],
};

export const norm = (s: string) => s.trim().toLowerCase();
