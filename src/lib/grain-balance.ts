// Mass balance of dry matter, excluding cleaning and handling losses.
export function grainAtMoisture(wetTonnes: number, incomingPercent: number, targetPercent: number): number {
  if (![wetTonnes, incomingPercent, targetPercent].every(Number.isFinite) ||
      wetTonnes < 0 || incomingPercent < 0 || incomingPercent >= 100 ||
      targetPercent < 0 || targetPercent >= 100 || incomingPercent < targetPercent) {
    throw new RangeError("Invalid drying parameters");
  }
  return wetTonnes * ((100 - incomingPercent) / (100 - targetPercent));
}

export function weightedMoisture(rows: readonly { harvest: number; moisture: number }[]): number | null {
  let mass = 0, water = 0;
  for (const row of rows) {
    if (!Number.isFinite(row.harvest) || row.harvest < 0 || !Number.isFinite(row.moisture) ||
        row.moisture < 0 || row.moisture >= 100) throw new RangeError("Invalid harvest row");
    mass += row.harvest;
    water += row.harvest * row.moisture;
    if (!Number.isFinite(mass) || !Number.isFinite(water)) throw new RangeError("Harvest totals out of range");
  }
  return mass === 0 ? null : water / mass;
}
