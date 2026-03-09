/**
 * Pure date calculation utilities for calendar rendering.
 * No browser dependencies - testable in Deno.
 */

/**
 * Get the days in a month grid (includes overflow from prev/next months)
 * @param {number} year
 * @param {number} month - 0-indexed (0=Jan, 11=Dec)
 * @returns {Date[]} Array of 42 dates (6 weeks x 7 days)
 */
export function getMonthGrid(year, month) {
  const firstDay = new Date(year, month, 1);
  const startDow = firstDay.getDay(); // 0=Sunday
  const gridStart = new Date(year, month, 1 - startDow);

  const days = [];
  for (let i = 0; i < 42; i++) {
    days.push(new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + i));
  }
  return days;
}

/**
 * Get the days of a week containing the given date
 * @param {Date} date
 * @returns {Date[]} Array of 7 dates (Sun-Sat)
 */
export function getWeekDays(date) {
  const dow = date.getDay();
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate() - dow);
  const days = [];
  for (let i = 0; i < 7; i++) {
    days.push(new Date(start.getFullYear(), start.getMonth(), start.getDate() + i));
  }
  return days;
}

/**
 * Get hours array for day/week views (0-23)
 * @returns {number[]}
 */
export function getHoursOfDay() {
  return Array.from({ length: 24 }, (_, i) => i);
}

/**
 * Check if two dates are the same calendar day
 * @param {Date} a
 * @param {Date} b
 * @returns {boolean}
 */
export function isSameDay(a, b) {
  return a.getFullYear() === b.getFullYear() &&
         a.getMonth() === b.getMonth() &&
         a.getDate() === b.getDate();
}

/**
 * Check if a date falls within a range
 * @param {Date} date
 * @param {Date|string} start
 * @param {Date|string} end
 * @returns {boolean}
 */
export function isDateInRange(date, start, end) {
  const d = date.getTime();
  const s = new Date(start).getTime();
  const e = new Date(end).getTime();
  return d >= s && d <= e;
}

/**
 * Format a date for display
 * @param {number} year
 * @param {number} month - 0-indexed
 * @returns {string}
 */
export function formatMonthYear(year, month) {
  const months = ["January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"];
  return `${months[month]} ${year}`;
}

/**
 * Format time from hour number
 * @param {number} hour - 0-23
 * @returns {string}
 */
export function formatHour(hour) {
  if (hour === 0) return "12 AM";
  if (hour < 12) return `${hour} AM`;
  if (hour === 12) return "12 PM";
  return `${hour - 12} PM`;
}

/**
 * Get events that fall on a specific date
 * @param {object[]} events - Array of event objects with startDate/endDate
 * @param {Date} date
 * @returns {object[]}
 */
export function getEventsForDate(events, date) {
  return events.filter(event => {
    const start = new Date(event.startDate);
    const end = new Date(event.endDate);
    // Event spans this date if start <= end-of-day AND end >= start-of-day
    const dayStart = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    const dayEnd = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 23, 59, 59);
    return start <= dayEnd && end >= dayStart;
  });
}

/**
 * Navigate month: -1 for previous, +1 for next
 * @param {number} year
 * @param {number} month
 * @param {number} direction
 * @returns {{year: number, month: number}}
 */
export function navigateMonth(year, month, direction) {
  const d = new Date(year, month + direction, 1);
  return { year: d.getFullYear(), month: d.getMonth() };
}

/**
 * Navigate week: -1 for previous, +1 for next
 * @param {Date} date
 * @param {number} direction
 * @returns {Date}
 */
export function navigateWeek(date, direction) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + (7 * direction));
}

/**
 * Navigate day: -1 for previous, +1 for next
 * @param {Date} date
 * @param {number} direction
 * @returns {Date}
 */
export function navigateDay(date, direction) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + direction);
}

/**
 * Determine event display type based on slot types
 * @param {object} event - Event with slots array
 * @returns {string} "shift", "donation", "rsvp", or "mixed"
 */
export function getEventDisplayType(event) {
  if (!event.slots || event.slots.length === 0) return "rsvp";
  const VC = "https://vocab.example.org/volunteer-calendar#";
  const types = new Set(event.slots.map(s => s.type));
  if (types.size > 1) return "mixed";
  const t = [...types][0];
  if (t === VC + "TimeSlot") return "shift";
  if (t === VC + "ItemRequest") return "donation";
  return "rsvp";
}
