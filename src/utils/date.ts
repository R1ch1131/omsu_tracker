const MONTHS_SHORT = [
  'янв', 'фев', 'мар', 'апр', 'май', 'июн',
  'июл', 'авг', 'сен', 'окт', 'ноя', 'дек',
];

const WEEKDAYS_SHORT = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];
const WEEKDAYS_FULL = [
  'Воскресенье', 'Понедельник', 'Вторник', 'Среда',
  'Четверг', 'Пятница', 'Суббота',
];

export function parseRuDate(dayStr: string): Date {
  const [dd, mm, yyyy] = dayStr.split('.').map(Number);
  return new Date(yyyy, mm - 1, dd);
}

export function formatRuDate(date: Date): string {
  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const yyyy = date.getFullYear();
  return `${dd}.${mm}.${yyyy}`;
}

export function addDays(date: Date, delta: number): Date {
  const copy = new Date(date);
  copy.setDate(copy.getDate() + delta);
  return copy;
}

export function getMondayOfWeek(date: Date): Date {
  const copy = new Date(date);
  const day = copy.getDay(); // 0 = Sun, 1 = Mon ...
  const diff = day === 0 ? -6 : 1 - day;
  copy.setDate(copy.getDate() + diff);
  copy.setHours(0, 0, 0, 0);
  return copy;
}

export function getWeekDays(monday: Date): Array<{
  date: Date;
  dayStr: string;
  weekdayShort: string;
  weekdayFull: string;
  dayNum: number;
  monthShort: string;
}> {
  return Array.from({ length: 7 }, (_, i) => {
    const d = addDays(monday, i);
    return {
      date: d,
      dayStr: formatRuDate(d),
      weekdayShort: WEEKDAYS_SHORT[d.getDay()],
      weekdayFull: WEEKDAYS_FULL[d.getDay()],
      dayNum: d.getDate(),
      monthShort: MONTHS_SHORT[d.getMonth()],
    };
  });
}

export function formatWeekRange(monday: Date): string {
  const sunday = addDays(monday, 6);
  const m1 = MONTHS_SHORT[monday.getMonth()];
  const m2 = MONTHS_SHORT[sunday.getMonth()];
  if (m1 === m2) {
    return `${monday.getDate()}–${sunday.getDate()} ${m1}`;
  }
  return `${monday.getDate()} ${m1} – ${sunday.getDate()} ${m2}`;
}

export function formatDayHeading(dayStr: string): string {
  const d = parseRuDate(dayStr);
  return `${WEEKDAYS_FULL[d.getDay()]}, ${d.getDate()} ${MONTHS_SHORT[d.getMonth()]}`;
}

export function getTodayRuStr(): string {
  return formatRuDate(new Date());
}
