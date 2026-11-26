/** A PAYE band: income up to `upto` (null = the top, open-ended band) taxed at `rate` percent. */
export interface PayeBand {
  upto: number | null;
  rate: number;
}

/** Rounds to 2 decimals, half away from zero, to match Postgres `round(numeric, 2)`. */
export function round2(value: number): number {
  return (Math.sign(value) * Math.round(Math.abs(value) * 100 + 1e-9)) / 100;
}

/**
 * Ports `hr_paye`: progressive tax over the bands. Each band taxes the slice of `taxable`
 * between the previous ceiling and this band's ceiling at its rate.
 */
export function paye(taxable: number, bands: PayeBand[]): number {
  let lower = 0;
  let tax = 0;
  for (const band of bands) {
    const upper = band.upto;
    if (taxable > lower) {
      const ceiling = upper ?? taxable;
      tax += (Math.min(taxable, ceiling) - lower) * (band.rate / 100);
    }
    if (upper === null || taxable <= upper) {
      break;
    }
    lower = upper;
  }
  return round2(tax);
}
