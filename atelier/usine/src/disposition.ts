// Où va quoi selon le format. Le « canevas » des blocs fait toujours 900×820 et
// est mis à l'échelle dans la zone visuelle.
export const CANEVAS = { w: 900, h: 820 };

export type Zone = { x: number; y: number; w: number; h: number };
export type PlacePerso = { x: number; pied: number; h: number };
export type Disposition = {
  format: "9x16" | "1x1" | "16x9";
  zone: Zone;
  gauche: PlacePerso;
  droite: PlacePerso;
  solo: PlacePerso; // personnage seul (pas d'invité)
  pastille: { x: number; y: number; taille: number };
  mrz: { y: number; taille: number } | null;
  guilloche: { x: number; y: number; r: number };
};

export const disposition = (W: number, H: number): Disposition => {
  if (H / W > 1.3)
    return {
      format: "9x16",
      zone: { x: 50, y: 110, w: 980, h: 900 },
      gauche: { x: 250, pied: 1430, h: 430 },
      droite: { x: 830, pied: 1430, h: 430 },
      solo: { x: 540, pied: 1430, h: 450 },
      pastille: { x: 540, y: 1530, taille: 62 },
      mrz: { y: 1770, taille: 34 },
      guilloche: { x: 540, y: 1120, r: 330 },
    };
  if (W / H > 1.3)
    return {
      format: "16x9",
      zone: { x: 50, y: 40, w: 1180, h: 960 },
      gauche: { x: 1400, pied: 880, h: 500 },
      droite: { x: 1720, pied: 880, h: 500 },
      solo: { x: 1560, pied: 880, h: 520 },
      pastille: { x: 1560, y: 975, taille: 50 },
      mrz: null,
      guilloche: { x: 1560, y: 560, r: 330 },
    };
  return {
    format: "1x1",
    zone: { x: 40, y: 24, w: 1000, h: 700 },
    gauche: { x: 150, pied: 1010, h: 290 },
    droite: { x: 930, pied: 1010, h: 290 },
    solo: { x: 930, pied: 1010, h: 290 },
    pastille: { x: 540, y: 935, taille: 46 },
    mrz: null,
    guilloche: { x: 540, y: 860, r: 230 },
  };
};
