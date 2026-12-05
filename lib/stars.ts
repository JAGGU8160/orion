/**
 * Bright stars for the live sky map: J2000 right ascension (hours), declination (degrees) and
 * visual magnitude, rounded to what a one-degree map needs. Positions are precessed to the date.
 */
import { AHMEDABAD, horizontal } from "./moon-gazing";

export interface Star {
  name: string;
  ra: number;
  dec: number;
  mag: number;
}

const S = (name: string, ra: number, dec: number, mag: number): Star => ({ name, ra, dec, mag });

export const STARS: Star[] = [
  S("Sirius", 6.752, -16.72, -1.46), S("Canopus", 6.399, -52.7, -0.74), S("Rigil Kentaurus", 14.66, -60.83, -0.27),
  S("Arcturus", 14.261, 19.18, -0.05), S("Vega", 18.616, 38.78, 0.03), S("Capella", 5.278, 46.0, 0.08),
  S("Rigel", 5.242, -8.2, 0.13), S("Procyon", 7.655, 5.22, 0.34), S("Betelgeuse", 5.919, 7.41, 0.42),
  S("Achernar", 1.629, -57.24, 0.46), S("Hadar", 14.064, -60.37, 0.61), S("Altair", 19.846, 8.87, 0.76),
  S("Acrux", 12.443, -63.1, 0.76), S("Aldebaran", 4.599, 16.51, 0.86), S("Antares", 16.49, -26.43, 0.96),
  S("Spica", 13.42, -11.16, 0.97), S("Pollux", 7.755, 28.03, 1.14), S("Fomalhaut", 22.961, -29.62, 1.16),
  S("Deneb", 20.69, 45.28, 1.25), S("Mimosa", 12.795, -59.69, 1.25), S("Regulus", 10.14, 11.97, 1.35),
  S("Adhara", 6.977, -28.97, 1.5), S("Castor", 7.577, 31.89, 1.58), S("Gacrux", 12.519, -57.11, 1.63),
  S("Shaula", 17.56, -37.1, 1.62), S("Bellatrix", 5.419, 6.35, 1.64), S("Elnath", 5.438, 28.61, 1.65),
  S("Alnilam", 5.604, -1.2, 1.69), S("Alnitak", 5.679, -1.94, 1.77), S("Mintaka", 5.533, -0.3, 2.23),
  S("Saiph", 5.796, -9.67, 2.06), S("Alioth", 12.9, 55.96, 1.77), S("Dubhe", 11.062, 61.75, 1.79),
  S("Merak", 11.031, 56.38, 2.37), S("Phecda", 11.897, 53.69, 2.44), S("Megrez", 12.257, 57.03, 3.31),
  S("Mizar", 13.399, 54.93, 2.27), S("Alkaid", 13.792, 49.31, 1.86), S("Polaris", 2.53, 89.26, 1.98),
  S("Schedar", 0.675, 56.54, 2.23), S("Caph", 0.153, 59.15, 2.27), S("Gamma Cas", 0.945, 60.72, 2.47),
  S("Ruchbah", 1.43, 60.24, 2.68), S("Segin", 1.907, 63.67, 3.37), S("Denebola", 11.818, 14.57, 2.14),
  S("Algieba", 10.333, 19.84, 2.08), S("Alhena", 6.629, 16.4, 1.93), S("Mirzam", 6.378, -17.96, 1.98),
  S("Wezen", 7.14, -26.39, 1.84), S("Alphard", 9.46, -8.66, 1.98), S("Hamal", 2.12, 23.46, 2.0),
  S("Alpheratz", 0.14, 29.09, 2.06), S("Mirfak", 3.405, 49.86, 1.79), S("Rasalhague", 17.582, 12.56, 2.07),
  S("Kochab", 14.845, 74.16, 2.08), S("Diphda", 0.727, -17.99, 2.02), S("Nunki", 18.921, -26.3, 2.02),
  S("Kaus Australis", 18.403, -34.38, 1.85), S("Sargas", 17.622, -43.0, 1.87), S("Dschubba", 16.005, -22.62, 2.32),
  S("Sadr", 20.371, 40.26, 2.2), S("Albireo", 19.512, 27.96, 3.08), S("Gienah", 20.77, 33.97, 2.46),
  S("Delta Cygni", 19.75, 45.13, 2.87), S("Alcyone", 3.791, 24.11, 2.87), S("Markab", 23.079, 15.21, 2.49),
  S("Scheat", 23.063, 28.08, 2.42), S("Algenib", 0.221, 15.18, 2.83), S("Alphecca", 15.578, 26.71, 2.23),
  S("Peacock", 20.427, -56.74, 1.94), S("Alnair", 22.137, -46.96, 1.74),
];

/** Constellation figures as chains of star names. */
export const FIGURES: { name: string; label: string; chains: string[][] }[] = [
  {
    name: "Orion", label: "Alnilam",
    chains: [
      ["Betelgeuse", "Bellatrix", "Mintaka", "Alnilam", "Alnitak", "Betelgeuse"],
      ["Alnitak", "Saiph", "Rigel", "Mintaka"],
    ],
  },
  { name: "Big Dipper", label: "Megrez", chains: [["Dubhe", "Merak", "Phecda", "Megrez", "Dubhe"], ["Megrez", "Alioth", "Mizar", "Alkaid"]] },
  { name: "Cassiopeia", label: "Gamma Cas", chains: [["Caph", "Schedar", "Gamma Cas", "Ruchbah", "Segin"]] },
  { name: "Cygnus", label: "Sadr", chains: [["Deneb", "Sadr", "Albireo"], ["Delta Cygni", "Sadr", "Gienah"]] },
  { name: "Pegasus", label: "Scheat", chains: [["Markab", "Scheat", "Alpheratz", "Algenib", "Markab"]] },
  { name: "Scorpius", label: "Antares", chains: [["Dschubba", "Antares", "Shaula"]] },
  { name: "Gemini", label: "Castor", chains: [["Castor", "Pollux"]] },
];

const rad = Math.PI / 180;

/** Altitude and azimuth of a star at time t (ms), with precession from J2000 applied. */
export function starHorizontal(star: Star, t: number, site = AHMEDABAD): { alt: number; az: number } {
  const JD = t / 86_400_000 + 2440587.5;
  const years = (JD - 2451545) / 365.25;
  const a = star.ra * 15 * rad, d = star.dec * rad;
  // Annual precession: 3.075s + 1.336s sin(ra) tan(dec) in RA, 20.04" cos(ra) in Dec
  const tan = Math.abs(star.dec) > 88 ? 0 : Math.tan(d); // the formula breaks down at the pole
  const ra = star.ra * 15 + ((3.075 + 1.336 * Math.sin(a) * tan) * 15 * years) / 3600;
  const dec = star.dec + (20.04 * Math.cos(a) * years) / 3600;
  return horizontal(ra, dec, JD, site);
}
