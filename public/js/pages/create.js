// Create event page entry point

import { initPage, showError } from "../shared/page-shell.js";
import { enqueuePendingOp, setCachedEvents, getCachedEvents } from "../shared/offline-store.js";
import { fetchVolunteerProfile, updateWebIdProfile } from "../shared/event-parser.js";

initPage({
  currentPage: "create",
  onReady: async ({ webId, podUrl }) => {
    const content = document.getElementById("page-content");
    if (!content) return;

    const profile = webId ? await fetchVolunteerProfile(webId) : {};
    setupOrganizerPanel(profile);

    const { renderEventCreateForm } = await import("../ui/views/event-create.js");
    const { saveEventToPod } = await import("../events/event-crud.js");

    renderEventCreateForm(content, {
      onSave: async (event, sharing) => {
        const orgInfo = getOrganizerInfo(profile);
        event.organizerName = orgInfo.displayName;
        event.organizerEmail = orgInfo.displayEmail;

        if (webId && (orgInfo.saveName || orgInfo.saveEmail)) {
          const newProfile = {};
          if (orgInfo.saveName) newProfile.name = orgInfo.enteredName;
          if (orgInfo.saveEmail) newProfile.email = orgInfo.enteredEmail;
          await updateWebIdProfile(webId, newProfile, profile);
        }

        try {
          await saveEventToPod(podUrl, event, sharing);
          window.location.href = "dashboard.html";
        } catch (err) {
          if (!navigator.onLine) {
            await enqueuePendingOp({ type: "create", podUrl, event, sharing });
            event._isOwner = true;
            event._pending = true;
            const cached = await getCachedEvents();
            cached.push(event);
            await setCachedEvents(cached);
            window.location.href = "dashboard.html";
          } else {
            showError(`Failed to save event: ${err.message}`);
          }
        }
      },
      onCancel: () => { window.location.href = "dashboard.html"; }
    }, webId);
  }
});

function setupOrganizerPanel(profile) {
  // Name row
  const nameDisplay = document.getElementById("org-name-display");
  const nameShowLabel = document.getElementById("org-name-show");
  const nameAddBtn = document.getElementById("org-name-add-btn");
  const nameInputRow = document.getElementById("org-name-input-row");

  if (profile.name) {
    nameDisplay.textContent = profile.name;
  } else {
    nameDisplay.textContent = "";
    nameShowLabel.classList.add("hidden");
    nameAddBtn.classList.remove("hidden");
    nameAddBtn.addEventListener("click", () => {
      nameAddBtn.classList.add("hidden");
      nameInputRow.classList.remove("hidden");
      nameShowLabel.classList.remove("hidden");
      document.getElementById("show-org-name").checked = true;
    });
  }

  // Email row
  const emailDisplay = document.getElementById("org-email-display");
  const emailShowLabel = document.getElementById("org-email-show");
  const emailAddBtn = document.getElementById("org-email-add-btn");
  const emailInputRow = document.getElementById("org-email-input-row");

  if (profile.email) {
    emailDisplay.textContent = profile.email;
  } else {
    emailDisplay.textContent = "";
    emailShowLabel.classList.add("hidden");
    emailAddBtn.classList.remove("hidden");
    emailAddBtn.addEventListener("click", () => {
      emailAddBtn.classList.add("hidden");
      emailInputRow.classList.remove("hidden");
      emailShowLabel.classList.remove("hidden");
      document.getElementById("show-org-email").checked = true;
    });
  }
}

function getOrganizerInfo(profile) {
  const showName = document.getElementById("show-org-name")?.checked;
  const showEmail = document.getElementById("show-org-email")?.checked;
  const enteredName = document.getElementById("org-name-input")?.value?.trim() || "";
  const enteredEmail = document.getElementById("org-email-input")?.value?.trim() || "";
  const saveName = document.getElementById("save-org-name")?.checked && enteredName;
  const saveEmail = document.getElementById("save-org-email")?.checked && enteredEmail;

  const name = profile.name || enteredName;
  const email = profile.email || enteredEmail;

  return {
    displayName: showName ? name : "",
    displayEmail: showEmail ? email : "",
    enteredName,
    enteredEmail,
    saveName,
    saveEmail
  };
}
