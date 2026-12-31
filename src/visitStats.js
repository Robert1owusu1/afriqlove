// Turns the daily counts into the bars of the chart. Three months are shown week by week, so bars stay readable.
const label = (day) => new Date(`${day}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });

export const toBars = (days) => {
  if (days.length <= 31) return days.map(({ day, visits }) => ({ name: label(day), visits }));
  return Array.from({ length: Math.ceil(days.length / 7) }, (_, index) => {
    const week = days.slice(index * 7, index * 7 + 7);
    return { name: `${label(week[0].day)} to ${label(week.at(-1).day)}`, short: label(week[0].day), visits: week.reduce((sum, day) => sum + day.visits, 0) };
  });
};

// The top of the chart: a round number at or above the highest bar, that halves to a whole number.
export const niceTop = (highest) => {
  const size = 10 ** Math.floor(Math.log10(Math.max(highest, 1)));
  return [2, 3, 4, 6, 8, 10].map((step) => Math.max(2, step * size)).find((top) => top >= highest && top % 2 === 0);
};
