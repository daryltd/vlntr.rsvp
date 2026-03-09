import { getMonthGrid, isSameDay, getEventsForDate, getEventDisplayType, formatMonthYear, navigateMonth } from "./date-utils.js";

export function renderMonthView(container, year, month, events, callbacks) {
  while (container.firstChild) container.removeChild(container.firstChild);
  const today = new Date();
  const days = getMonthGrid(year, month);
  const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  // Controls
  const controlsTpl = document.getElementById("tpl-calendar-controls");
  const controlsClone = controlsTpl.content.cloneNode(true);
  const prevBtn = controlsClone.querySelector(".calendar__prev");
  prevBtn.addEventListener("click", () => {
    const { year: y, month: m } = navigateMonth(year, month, -1);
    callbacks.onNavigate(y, m);
  });
  const nextBtn = controlsClone.querySelector(".calendar__next");
  nextBtn.addEventListener("click", () => {
    const { year: y, month: m } = navigateMonth(year, month, 1);
    callbacks.onNavigate(y, m);
  });
  const title = controlsClone.querySelector(".calendar__title");
  title.textContent = formatMonthYear(year, month);
  container.appendChild(controlsClone);

  // Grid
  const grid = document.createElement("div");
  grid.className = "calendar-month";

  for (const name of dayNames) {
    const header = document.createElement("div");
    header.className = "calendar-month__day-name";
    header.textContent = name;
    grid.appendChild(header);
  }

  const cellTpl = document.getElementById("tpl-month-cell");
  const indicatorTpl = document.getElementById("tpl-event-indicator");

  for (const day of days) {
    const cellClone = cellTpl.content.cloneNode(true);
    const cell = cellClone.querySelector(".calendar-cell");
    if (day.getMonth() !== month) cell.classList.add("calendar-cell--other-month");
    if (isSameDay(day, today)) cell.classList.add("calendar-cell--today");

    const dateNum = cell.querySelector(".calendar-cell__date");
    dateNum.textContent = day.getDate();

    const dayEvents = getEventsForDate(events, day);
    if (dayEvents.length > 0) {
      cell.classList.add("calendar-cell--has-events");
      const eventsDiv = cell.querySelector(".calendar-cell__events");

      for (const event of dayEvents.slice(0, 3)) {
        const indClone = indicatorTpl.content.cloneNode(true);
        const indicator = indClone.querySelector(".event-indicator");
        indicator.classList.add(`event--${getEventDisplayType(event)}`);
        // Show time if available
        const start = new Date(event.startDate);
        const hasTime = start.getHours() !== 0 || start.getMinutes() !== 0;
        const timeStr = hasTime ? start.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) + " " : "";
        indicator.textContent = timeStr + event.name;
        indicator.title = `${event.name}${event.location ? " \u2014 " + event.location : ""}`;
        indicator.addEventListener("click", (e) => {
          e.stopPropagation();
          callbacks.onEventClick(event);
        });
        eventsDiv.appendChild(indClone);
      }
      if (dayEvents.length > 3) {
        const more = document.createElement("span");
        more.className = "event-indicator";
        more.style.backgroundColor = "var(--text-light)";
        more.textContent = `+${dayEvents.length - 3} more`;
        eventsDiv.appendChild(more);
      }
    }

    cell.addEventListener("click", () => callbacks.onDayClick(day));
    grid.appendChild(cellClone);
  }

  container.appendChild(grid);
}
