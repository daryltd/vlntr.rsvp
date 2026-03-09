import { getHoursOfDay, getEventsForDate, getEventDisplayType, formatHour, navigateDay } from "./date-utils.js";

export function renderDayView(container, currentDate, events, callbacks) {
  while (container.firstChild) container.removeChild(container.firstChild);
  const hours = getHoursOfDay();

  // Controls
  const controlsTpl = document.getElementById("tpl-calendar-controls");
  const controlsClone = controlsTpl.content.cloneNode(true);
  const prevBtn = controlsClone.querySelector(".calendar__prev");
  prevBtn.addEventListener("click", () => callbacks.onNavigate(navigateDay(currentDate, -1)));
  const nextBtn = controlsClone.querySelector(".calendar__next");
  nextBtn.addEventListener("click", () => callbacks.onNavigate(navigateDay(currentDate, 1)));
  const title = controlsClone.querySelector(".calendar__title");
  title.textContent = currentDate.toLocaleDateString(undefined, { weekday: "long", year: "numeric", month: "long", day: "numeric" });
  container.appendChild(controlsClone);

  const dayEvents = getEventsForDate(events, currentDate);

  // All-day events (no specific time)
  const allDayEvents = dayEvents.filter(e => {
    const s = new Date(e.startDate);
    return s.getHours() === 0 && s.getMinutes() === 0;
  });
  const timedEvents = dayEvents.filter(e => {
    const s = new Date(e.startDate);
    return s.getHours() !== 0 || s.getMinutes() !== 0;
  });

  const eventCardTpl = document.getElementById("tpl-week-event-card");

  if (allDayEvents.length > 0) {
    const allDaySection = document.createElement("div");
    allDaySection.style.cssText = "padding:0.5rem;border-bottom:2px solid var(--border,#dee2e6);margin-bottom:0.25rem;";
    for (const event of allDayEvents) {
      const cardClone = eventCardTpl.content.cloneNode(true);
      const card = cardClone.querySelector(".event-card");
      card.classList.add(`event-card--${getEventDisplayType(event)}`);
      card.querySelector(".event-card__title").textContent = event.name;
      const timeEl = card.querySelector(".event-card__time");
      timeEl.remove();
      const metaEl = card.querySelector(".event-card__meta");
      if (event.location) {
        metaEl.textContent = event.location;
      } else {
        metaEl.remove();
      }
      card.style.marginBottom = "0.25rem";
      card.addEventListener("click", () => callbacks.onEventClick(event));
      allDaySection.appendChild(cardClone);
    }
    container.appendChild(allDaySection);
  }

  // Day grid
  const grid = document.createElement("div");
  grid.className = "calendar-day";

  for (const hour of hours) {
    const timeCell = document.createElement("div");
    timeCell.className = "calendar-day__time";
    timeCell.textContent = formatHour(hour);
    grid.appendChild(timeCell);

    const slotCell = document.createElement("div");
    slotCell.className = "calendar-day__slot";

    for (const event of timedEvents) {
      const start = new Date(event.startDate);
      const startHour = start.getHours();
      if (startHour === hour) {
        const end = new Date(event.endDate);
        const durationHours = Math.max(1, (end - start) / 3600000);
        const heightPx = Math.round(durationHours * 48);
        const cardClone = eventCardTpl.content.cloneNode(true);
        const card = cardClone.querySelector(".event-card");
        card.classList.add(`event-card--${getEventDisplayType(event)}`);
        card.style.cssText = `height:${heightPx}px;position:relative;z-index:1;overflow:hidden;`;
        card.querySelector(".event-card__title").textContent = event.name;
        card.querySelector(".event-card__time").textContent = `${start.toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"})} \u2014 ${end.toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"})}`;
        const metaEl = card.querySelector(".event-card__meta");
        if (event.location) {
          metaEl.textContent = event.location;
        } else {
          metaEl.remove();
        }
        card.addEventListener("click", () => callbacks.onEventClick(event));
        slotCell.appendChild(cardClone);
      }
    }
    grid.appendChild(slotCell);
  }

  container.appendChild(grid);
}
