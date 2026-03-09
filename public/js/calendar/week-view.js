import { getWeekDays, getHoursOfDay, getEventsForDate, getEventDisplayType, formatHour, navigateWeek, isSameDay } from "./date-utils.js";

export function renderWeekView(container, currentDate, events, callbacks) {
  while (container.firstChild) container.removeChild(container.firstChild);
  const today = new Date();
  const weekDays = getWeekDays(currentDate);
  const hours = getHoursOfDay();

  // Controls
  const controlsTpl = document.getElementById("tpl-calendar-controls");
  const controlsClone = controlsTpl.content.cloneNode(true);
  const prevBtn = controlsClone.querySelector(".calendar__prev");
  prevBtn.addEventListener("click", () => callbacks.onNavigate(navigateWeek(currentDate, -1)));
  const nextBtn = controlsClone.querySelector(".calendar__next");
  nextBtn.addEventListener("click", () => callbacks.onNavigate(navigateWeek(currentDate, 1)));
  const title = controlsClone.querySelector(".calendar__title");
  title.textContent = `${weekDays[0].toLocaleDateString()} \u2014 ${weekDays[6].toLocaleDateString()}`;
  container.appendChild(controlsClone);

  // Grid
  const grid = document.createElement("div");
  grid.className = "calendar-week";
  grid.style.position = "relative";

  // Corner + day headers
  const corner = document.createElement("div");
  corner.className = "calendar-week__corner";
  grid.appendChild(corner);

  const dayHeaderTpl = document.getElementById("tpl-day-header");
  for (const day of weekDays) {
    const headerClone = dayHeaderTpl.content.cloneNode(true);
    const header = headerClone.querySelector(".calendar-week__day-header");
    if (isSameDay(day, today)) header.style.fontWeight = "800";
    header.textContent = `${["Sun","Mon","Tue","Wed","Thu","Fri","Sat"][day.getDay()]} ${day.getDate()}`;
    grid.appendChild(headerClone);
  }

  // Hour rows
  const eventCardTpl = document.getElementById("tpl-week-event-card");
  for (const hour of hours) {
    const timeCell = document.createElement("div");
    timeCell.className = "calendar-week__time";
    timeCell.textContent = formatHour(hour);
    grid.appendChild(timeCell);

    for (const day of weekDays) {
      const slot = document.createElement("div");
      slot.className = "calendar-week__slot";

      const dayEvents = getEventsForDate(events, day);
      for (const event of dayEvents) {
        const start = new Date(event.startDate);
        const startHour = start.getHours();
        if (startHour === hour) {
          const end = new Date(event.endDate);
          const durationHours = Math.max(1, (end - start) / 3600000);
          const cardClone = eventCardTpl.content.cloneNode(true);
          const card = cardClone.querySelector(".event-card");
          card.classList.add(`event-card--${getEventDisplayType(event)}`);
          // Span multiple rows visually
          const heightPx = Math.round(durationHours * 48); // 48px per hour slot
          card.style.cssText = `height:${heightPx}px;position:relative;z-index:1;overflow:hidden;`;
          card.querySelector(".event-card__title").textContent = event.name;
          card.querySelector(".event-card__time").textContent = `${formatHour(startHour)} \u2014 ${formatHour(end.getHours())}`;
          const metaEl = card.querySelector(".event-card__meta");
          if (event.location) {
            metaEl.textContent = event.location;
          } else {
            metaEl.remove();
          }
          card.addEventListener("click", () => callbacks.onEventClick(event));
          slot.appendChild(cardClone);
        }
      }
      grid.appendChild(slot);
    }
  }

  container.appendChild(grid);
}
