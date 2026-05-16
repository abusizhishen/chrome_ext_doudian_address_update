export function keepTwoIfNeeded(n, keep = 2) {
  const v = Math.round(n * 100) / 100
  return Number.isInteger(v) ? v : Number(v.toFixed(keep))
}
