export const day = 86400000;
export const priceWindow = 30 * day;
export const shopZone = 'Europe/Sofia';
const date = new Intl.DateTimeFormat('sv-SE', { timeZone: shopZone, year: 'numeric', month: '2-digit', day: '2-digit' });
export const shopDate = time => date.format(time);

// Each point is [UTC milliseconds, actual sale price in euro cents].
// Repeated checks at the same price must not erase a change earlier today.
export function priceTrend(history, price, now = Date.now()) {
  const points = history?.filter(([time]) => time > now - priceWindow && time <= now);
  if (!points?.length || points.at(-1)[1] !== Math.round(price * 100)) return;
  const current = points.at(-1)[1];
  let changed = points.length - 1;
  let min = current;
  let max = current;
  for (const [, amount] of points) {
    min = Math.min(min, amount);
    max = Math.max(max, amount);
  }
  while (changed && points[changed - 1][1] === current) changed--;
  const dropped = changed > 0 && current < points[changed - 1][1] && now - points[changed][0] < day;
  let today = false;
  if (dropped && shopDate(points[changed][0]) === shopDate(now)) {
    const start = points.findLast(([time]) => shopDate(time) !== shopDate(now)) || points[0];
    today = current < start[1];
  }
  return { points, min: min / 100, best: current === min && max > min, dropped, today };
}
