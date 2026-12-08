export const DAMAGE_TYPES = [
  "Listrik/Elektronik",
  "AC/Pendingin",
  "Air/Sanitasi",
  "Furnitur",
  "Bangunan (atap, dinding, lantai)",
  "Jaringan/IT",
  "Lainnya",
] as const;

export type DamageType = (typeof DAMAGE_TYPES)[number];
export type Severity = "ringan" | "sedang" | "berat";
