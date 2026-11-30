function kolkataParts(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const get = (type) => parts.find((part) => part.type === type).value;
  return {
    year: Number(get('year')),
    month: Number(get('month')),
    day: Number(get('day')),
    iso: `${get('year')}-${get('month')}-${get('day')}`,
  };
}

function todayISO() {
  return kolkataParts().iso;
}

function isISODate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || '')) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function monthBounds(year, month) {
  const start = new Date(Date.UTC(year, month - 1, 1));
  const end = new Date(Date.UTC(year, month, 0));
  const iso = (date) => date.toISOString().slice(0, 10);
  return { start: iso(start), end: iso(end) };
}

function compareYearMonth(yearA, monthA, yearB, monthB) {
  return yearA * 12 + monthA - (yearB * 12 + monthB);
}

function parseMonthQuery(query) {
  const now = kolkataParts();
  const year = Number(query.year) || now.year;
  const month = Number(query.month) || now.month;
  if (!Number.isInteger(year) || year < 2000 || year > 2100) {
    const error = new Error('Year is invalid');
    error.statusCode = 400;
    throw error;
  }
  if (!Number.isInteger(month) || month < 1 || month > 12) {
    const error = new Error('Month is invalid');
    error.statusCode = 400;
    throw error;
  }
  return { year, month };
}

module.exports = {
  kolkataParts,
  todayISO,
  isISODate,
  monthBounds,
  compareYearMonth,
  parseMonthQuery,
};
