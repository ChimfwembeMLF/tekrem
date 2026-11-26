/** Ports `hr_workdays`: count weekdays (Mon–Fri) from `start` to `end` inclusive. */
export function workdays(start: string, end: string): number {
  const from = new Date(`${start}T00:00:00Z`);
  const to = new Date(`${end}T00:00:00Z`);
  if (to < from) {
    return 0;
  }
  let count = 0;
  for (let d = new Date(from); d <= to; d.setUTCDate(d.getUTCDate() + 1)) {
    const day = d.getUTCDay(); // 0 Sun … 6 Sat
    if (day >= 1 && day <= 5) {
      count += 1;
    }
  }
  return count;
}
