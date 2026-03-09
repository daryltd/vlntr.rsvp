// Calendar page entry point

import { initPage } from "../shared/page-shell.js";
import { loadAllEvents } from "../shared/event-loader.js";

// Persist calendar state in sessionStorage
function getCalendarState() {
  try {
    const stored = sessionStorage.getItem("calendarState");
    if (stored) return JSON.parse(stored);
  } catch {}
  return { view: "month", year: new Date().getFullYear(), month: new Date().getMonth(), date: new Date().toISOString() };
}

function saveCalendarState(state) {
  sessionStorage.setItem("calendarState", JSON.stringify(state));
}

initPage({
  currentPage: "calendar",
  onReady: async ({ webId, podUrl }) => {
    const content = document.getElementById("page-content");
    if (!content) return;

    const allEvents = await loadAllEvents(podUrl);
    await renderCalendar(content, allEvents, podUrl);
  }
});

async function renderCalendar(container, allEvents, podUrl) {
  const calendarState = getCalendarState();
  container.innerHTML = "";

  // View toggle buttons
  const toggleDiv = document.createElement("div");
  toggleDiv.className = "calendar__view-toggle";
  toggleDiv.style.marginBottom = "1rem";

  for (const view of ["month", "week", "day"]) {
    const btn = document.createElement("button");
    btn.textContent = view.charAt(0).toUpperCase() + view.slice(1);
    if (calendarState.view === view) btn.classList.add("active");
    btn.addEventListener("click", () => {
      calendarState.view = view;
      saveCalendarState(calendarState);
      renderCalendar(container, allEvents, podUrl);
    });
    toggleDiv.appendChild(btn);
  }

  // Refresh button
  const refreshBtn = document.createElement("button");
  refreshBtn.textContent = "\u21bb";
  refreshBtn.title = "Refresh";
  refreshBtn.style.marginLeft = "auto";
  refreshBtn.addEventListener("click", async () => {
    refreshBtn.disabled = true;
    const freshEvents = await loadAllEvents(podUrl);
    await renderCalendar(container, freshEvents, podUrl);
  });
  toggleDiv.appendChild(refreshBtn);

  // Export button
  const { createExportButton } = await import("../ui/components/export-button.js");
  const exportCalBtn = createExportButton("Export", allEvents, "volunteer-calendar.ics");
  toggleDiv.appendChild(exportCalBtn);

  container.appendChild(toggleDiv);

  const calContainer = document.createElement("div");
  calContainer.className = "calendar";
  container.appendChild(calContainer);

  const callbacks = {
    onEventClick: (event) => { window.location.href = `event.html?id=${event.id}`; },
    onDayClick: (date) => {
      calendarState.view = "day";
      calendarState.date = date.toISOString();
      saveCalendarState(calendarState);
      renderCalendar(container, allEvents, podUrl);
    }
  };

  const dateObj = new Date(calendarState.date);

  if (calendarState.view === "month") {
    const { renderMonthView } = await import("../calendar/month-view.js");
    renderMonthView(calContainer, calendarState.year, calendarState.month, allEvents, {
      ...callbacks,
      onNavigate: (y, m) => {
        calendarState.year = y;
        calendarState.month = m;
        saveCalendarState(calendarState);
        renderCalendar(container, allEvents, podUrl);
      }
    });
  } else if (calendarState.view === "week") {
    const { renderWeekView } = await import("../calendar/week-view.js");
    renderWeekView(calContainer, dateObj, allEvents, {
      ...callbacks,
      onNavigate: (d) => {
        calendarState.date = d.toISOString();
        saveCalendarState(calendarState);
        renderCalendar(container, allEvents, podUrl);
      }
    });
  } else {
    const { renderDayView } = await import("../calendar/day-view.js");
    renderDayView(calContainer, dateObj, allEvents, {
      ...callbacks,
      onNavigate: (d) => {
        calendarState.date = d.toISOString();
        saveCalendarState(calendarState);
        renderCalendar(container, allEvents, podUrl);
      }
    });
  }
}
