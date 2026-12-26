export const whole = (n: number) => Math.round(n).toLocaleString("en-US");

/** A percentage with three digits that mean something: 42.3%, 4.75%, 0.000154%. */
export function percent(p: number) {
  if (p <= 0) return "0%";
  if (p >= 0.0995) return `${(p * 100).toFixed(1)}%`;
  return `${(p * 100).toFixed(Math.max(2, 2 - Math.floor(Math.log10(p * 100))))}%`;
}

/** "1 in 21", or "1 in 2.4" when rounding would mislead. */
export function oneIn(p: number) {
  const n = 1 / p;
  return `1 in ${n < 10 ? n.toFixed(1).replace(".0", "") : whole(n)}`;
}

export function download(name: string, rows: (string | number)[][]) {
  const text = rows.map(r => r.map(v => (/[",\n]/.test(String(v)) ? `"${String(v).replaceAll('"', '""')}"` : v)).join(",")).join("\n");
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([text], { type: "text/csv" }));
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
