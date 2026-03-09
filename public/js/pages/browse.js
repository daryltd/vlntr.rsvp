// Browse/Open Event page entry point

import { initPage, showError } from "../shared/page-shell.js";
import { decodeEventUrl, encodeEventUrl } from "../utils/event-url.js";

initPage({
  currentPage: "browse",
  onReady: async () => {
    const openBtn = document.getElementById("open-event-btn");
    const input = document.getElementById("event-url-input");
    if (!openBtn || !input) return;

    openBtn.addEventListener("click", () => {
      const value = input.value.trim();
      if (!value) { showError("Please enter an event URL."); return; }

      let eventUrl = value;
      try {
        const parsed = new URL(value);
        const eParam = parsed.searchParams.get("e");
        if (eParam) eventUrl = decodeEventUrl(eParam);
        const eventParam = parsed.searchParams.get("event");
        if (!eParam && eventParam) eventUrl = eventParam;
      } catch {}

      window.location.href = `signup.html?e=${encodeEventUrl(eventUrl)}`;
    });
  }
});
