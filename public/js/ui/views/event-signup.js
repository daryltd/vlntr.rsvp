import { TYPES } from "../../rdf/namespaces.js";

/**
 * Render event sign-up view with cart-based selection.
 *
 * Cart items have:
 *   slotId, slotType, slotName, quantity (items only), details,
 *   additionalPeople: [{name, email}] (shifts/RSVP)
 *
 * @param {HTMLElement} container
 * @param {object} event
 * @param {string|null} volunteerWebId
 * @param {object} callbacks - {onSubmitCart, onBack, onLogin}
 * @param {object} [volunteerProfile] - {name, email} from WebID profile (may be incomplete)
 */
export function renderEventSignup(container, event, volunteerWebId, callbacks, volunteerProfile, existingSignups) {
  while (container.firstChild) container.removeChild(container.firstChild);
  const cart = [];

  // Pre-populate cart from existing sign-ups (including guests)
  if (existingSignups && existingSignups.length > 0) {
    for (const existing of existingSignups) {
      cart.push({
        slotId: existing.slotId,
        slotType: existing.slotType,
        slotName: existing.slotName,
        quantity: existing.quantity || 1,
        maxQty: existing.maxQty || 99,
        details: existing.details || "",
        additionalPeople: (existing.additionalPeople || []).map(g => ({
          name: g.name || "",
          email: g.email || ""
        })),
        _existing: true
      });
    }
  }

  // Back button
  const backBtn = document.createElement("button");
  backBtn.className = "btn btn--outline mb-2";
  backBtn.textContent = "\u2190 Back";
  backBtn.addEventListener("click", () => callbacks.onBack());
  container.appendChild(backBtn);

  // Event header
  const headerTpl = document.getElementById("tpl-signup-header");
  const headerClone = headerTpl.content.cloneNode(true);
  const headerPanel = headerClone.querySelector(".panel");
  headerPanel.querySelector(".signup-header__name").textContent = event.name;
  const descEl = headerPanel.querySelector(".signup-header__desc");
  if (event.description) {
    descEl.textContent = event.description;
  } else {
    descEl.remove();
  }
  const dateEl = headerPanel.querySelector(".signup-header__date");
  dateEl.textContent = formatDate(event.startDate, event.endDate);
  const locEl = headerPanel.querySelector(".signup-header__location");
  if (event.location) {
    locEl.textContent = "Location: " + event.location;
  } else {
    locEl.remove();
  }
  const orgEl = headerPanel.querySelector(".signup-header__organizer");
  const orgParts = [event.organizerName, event.organizerEmail].filter(Boolean);
  if (orgParts.length > 0) {
    orgEl.textContent = "Organized by " + orgParts.join(" \u2014 ");
  } else {
    orgEl.remove();
  }
  container.appendChild(headerClone);

  // Derive the best-known name/email from existing signups or profile
  const signupName = existingSignups?.[0]?.volName || "";
  const signupEmail = existingSignups?.[0]?.volEmail || "";
  const effectiveName = volunteerProfile?.name || signupName;
  const effectiveEmail = volunteerProfile?.email || signupEmail;

  // Identity section — shown above the slots
  if (volunteerWebId) {
    const authTpl = document.getElementById("tpl-signup-auth-identity");
    const authClone = authTpl.content.cloneNode(true);
    const identityEl = authClone.querySelector("#top-identity");

    // Name row
    const nameDisplay = identityEl.querySelector("[data-ref='name-display']");
    const nameAddBtn = identityEl.querySelector("[data-ref='name-add-btn']");
    const nameInputRow = identityEl.querySelector("[data-ref='name-input-row']");
    const nameInput = identityEl.querySelector("[data-ref='name-input']");

    if (effectiveName) {
      nameDisplay.textContent = effectiveName;
    } else {
      nameAddBtn.classList.remove("hidden");
    }

    // Email row
    const emailDisplay = identityEl.querySelector("[data-ref='email-display']");
    const emailAddBtn = identityEl.querySelector("[data-ref='email-add-btn']");
    const emailInputRow = identityEl.querySelector("[data-ref='email-input-row']");
    const emailInput = identityEl.querySelector("[data-ref='email-input']");
    const emailDiff = identityEl.querySelector("[data-ref='email-diff']");

    if (effectiveEmail) {
      emailDisplay.textContent = effectiveEmail;
      // Show diff notice if profile email differs from signup email
      if (signupEmail && volunteerProfile?.email && signupEmail !== volunteerProfile.email) {
        emailDiff.classList.remove("hidden");
      }
    } else {
      emailAddBtn.classList.remove("hidden");
    }

    container.appendChild(authClone);

    // Wire up add buttons (must be done after appending to DOM)
    const insertedIdentity = container.querySelector("#top-identity");
    insertedIdentity.querySelector("[data-ref='name-add-btn']")?.addEventListener("click", () => {
      const btn = insertedIdentity.querySelector("[data-ref='name-add-btn']");
      btn.classList.add("hidden");
      insertedIdentity.querySelector("[data-ref='name-input-row']").classList.remove("hidden");
      if (signupName) insertedIdentity.querySelector("[data-ref='name-input']").value = signupName;
    });
    insertedIdentity.querySelector("[data-ref='email-add-btn']")?.addEventListener("click", () => {
      const btn = insertedIdentity.querySelector("[data-ref='email-add-btn']");
      btn.classList.add("hidden");
      insertedIdentity.querySelector("[data-ref='email-input-row']").classList.remove("hidden");
      if (signupEmail) insertedIdentity.querySelector("[data-ref='email-input']").value = signupEmail;
    });
  } else {
    const guestTpl = document.getElementById("tpl-signup-guest");
    const guestClone = guestTpl.content.cloneNode(true);
    const guestPanel = guestClone.querySelector(".panel");
    container.appendChild(guestClone);
    // Need to query from container since guestClone is a fragment now inserted
    const insertedPanel = container.querySelector("#top-identity");
    insertedPanel.querySelector("#top-login-btn")?.addEventListener("click", () => {
      const idpUrl = insertedPanel.querySelector("#top-guest-idp")?.value?.trim();
      if (idpUrl && callbacks.onLogin) callbacks.onLogin(idpUrl);
    });
  }

  if (!event.slots || event.slots.length === 0) {
    const noSlots = document.createElement("p");
    noSlots.className = "text-muted panel";
    noSlots.textContent = "No volunteer slots defined.";
    container.appendChild(noSlots);
    return;
  }

  const slotsHeading = document.createElement("h3");
  slotsHeading.textContent = "Available Opportunities";
  slotsHeading.style.margin = "1rem 0 0.5rem";
  container.appendChild(slotsHeading);

  // Track add buttons so they reset when items are removed from cart
  const addButtons = {};

  const slotTpl = document.getElementById("tpl-signup-slot");

  // Render each slot with an Add button
  for (const slot of event.slots) {
    const slotClone = slotTpl.content.cloneNode(true);
    const card = slotClone.querySelector(".panel");
    const info = card.querySelector(".signup-slot__info");
    const nameEl = info.querySelector(".signup-slot__name");
    const statusEl = info.querySelector(".signup-slot__status");
    const timeEl = info.querySelector(".signup-slot__time");

    let available = 0;
    if (slot.type === TYPES.vcTimeSlot) {
      card.style.borderLeft = "4px solid var(--shift-color)";
      available = slot.capacity - (slot.volunteers?.length || 0);
      nameEl.textContent = slot.name;
      if (timeEl) {
        const timeStr = timeRange(slot.startTime, slot.endTime);
        if (timeStr) {
          timeEl.textContent = timeStr;
        } else {
          timeEl.remove();
        }
      }
      statusEl.textContent = available > 0 ? `${available} of ${slot.capacity} spot(s)` : "";
      if (available <= 0) {
        const em = document.createElement("em");
        em.textContent = "Full";
        statusEl.textContent = "";
        statusEl.appendChild(em);
      }
    } else if (slot.type === TYPES.vcItemRequest) {
      card.style.borderLeft = "4px solid var(--donation-color)";
      available = slot.quantityNeeded - slot.quantityFulfilled;
      nameEl.textContent = slot.name;
      if (timeEl) timeEl.remove();
      statusEl.textContent = available > 0 ? `${available} of ${slot.quantityNeeded} needed` : "";
      if (available <= 0) {
        const em = document.createElement("em");
        em.textContent = "Fulfilled";
        statusEl.textContent = "";
        statusEl.appendChild(em);
      }
    } else if (slot.type === TYPES.vcAttendanceSlot) {
      card.style.borderLeft = "4px solid var(--rsvp-color)";
      available = slot.capacity - (slot.attendeeCount || 0);
      nameEl.textContent = slot.name;
      if (timeEl) timeEl.remove();
      statusEl.textContent = available > 0 ? `${available} of ${slot.capacity} spot(s)` : "";
      if (available <= 0) {
        const em = document.createElement("em");
        em.textContent = "Full";
        statusEl.textContent = "";
        statusEl.appendChild(em);
      }
    }

    if (available > 0) {
      const slotType = slot.type === TYPES.vcTimeSlot ? "shift" : slot.type === TYPES.vcItemRequest ? "item" : "rsvp";
      const addBtn = makeAddBtn(slot, slotType, available, cart, () => renderCart());
      addButtons[slot.id] = addBtn;
      card.appendChild(addBtn);
    } else {
      // Remove the placeholder add button area
      const btnPlaceholder = card.querySelector(".signup-slot__add-btn");
      if (btnPlaceholder) btnPlaceholder.remove();
    }
    container.appendChild(slotClone);
  }

  // Cart area
  const cartSection = document.createElement("div");
  cartSection.id = "signup-cart";
  container.appendChild(cartSection);

  // Auto-render cart if pre-populated from existing sign-ups
  if (cart.length > 0) {
    // Use setTimeout to ensure DOM is ready
    setTimeout(() => renderCart(), 0);
  }

  function renderCart() {
    while (cartSection.firstChild) cartSection.removeChild(cartSection.firstChild);
    if (cart.length === 0) return;

    const cartHeading = document.createElement("h3");
    cartHeading.style.cssText = "margin:1.5rem 0 0.5rem;";
    cartHeading.textContent = "Your Sign-Up";
    cartSection.appendChild(cartHeading);

    const panel = document.createElement("div");
    panel.className = "panel";

    const cartItemTpl = document.getElementById("tpl-cart-item");
    const cartFieldsTpl = document.getElementById("tpl-cart-item-fields");
    const cartNoteTpl = document.getElementById("tpl-cart-note");

    for (let i = 0; i < cart.length; i++) {
      const item = cart[i];
      const itemClone = cartItemTpl.content.cloneNode(true);
      const row = itemClone.querySelector(".cart-item-row");

      // Header row: badge + name + remove
      const badge = row.querySelector(".cart-item__badge");
      const colors = { shift: "var(--shift-color)", item: "var(--donation-color)", rsvp: "var(--rsvp-color)" };
      const labels = { shift: "Shift", item: "Item", rsvp: "RSVP" };
      badge.style.background = colors[item.slotType];
      badge.textContent = labels[item.slotType];

      const nameEl = row.querySelector(".cart-item__name");
      nameEl.textContent = item.slotName;

      const removeBtn = row.querySelector(".cart-item__remove");
      removeBtn.addEventListener("click", () => {
        const removed = cart.splice(i, 1)[0];
        // Reset the slot's Add button
        const btn = addButtons[removed.slotId];
        if (btn) { btn.textContent = "+ Add"; btn.disabled = false; }
        renderCart();
      });

      // Fields depend on type
      const fieldsContainer = row.querySelector(".cart-item__fields");
      if (item.slotType === "item") {
        // Quantity + detail
        const fieldsClone = cartFieldsTpl.content.cloneNode(true);
        const qtyInput = fieldsClone.querySelector(".cart-qty");
        qtyInput.setAttribute("max", item.maxQty);
        qtyInput.value = item.quantity;
        qtyInput.addEventListener("change", e => {
          item.quantity = Math.min(Math.max(parseInt(e.target.value, 10) || 1, 1), item.maxQty);
          e.target.value = item.quantity;
          renderCart();
        });
        const noteInput = fieldsClone.querySelector(".cart-note");
        noteInput.value = item.details;
        noteInput.addEventListener("input", e => { item.details = e.target.value; });
        fieldsContainer.appendChild(fieldsClone);
      } else {
        // Shift or RSVP: note + additional people
        const noteClone = cartNoteTpl.content.cloneNode(true);
        const noteInput = noteClone.querySelector(".cart-note");
        noteInput.value = item.details;
        noteInput.addEventListener("input", e => { item.details = e.target.value; });
        fieldsContainer.appendChild(noteClone);

        // Additional people
        const peopleSection = document.createElement("div");
        peopleSection.style.marginTop = "0.5rem";
        renderAdditionalPeople(peopleSection, item);
        fieldsContainer.appendChild(peopleSection);
      }

      panel.appendChild(itemClone);
    }
    cartSection.appendChild(panel);

    // Submit button — identity is read from the top-level panel
    const totalAdditional = cart.reduce((sum, c) => sum + (c.additionalPeople?.length || 0), 0);
    const totalItemQty = cart.filter(c => c.slotType === "item").reduce((sum, c) => sum + (c.quantity || 1), 0);
    const submitBtn = document.createElement("button");
    submitBtn.className = "btn";
    submitBtn.style.cssText = "margin-top:1rem;font-size:1rem;";
    let btnLabel = `Submit Sign-Up (${cart.length} slot${cart.length !== 1 ? "s" : ""})`;
    const extras = [];
    if (totalAdditional > 0) extras.push(`+${totalAdditional} additional`);
    if (totalItemQty > cart.filter(c => c.slotType === "item").length) extras.push(`${totalItemQty} items`);
    if (extras.length) btnLabel = `Submit Sign-Up (${cart.length} slot${cart.length !== 1 ? "s" : ""}, ${extras.join(", ")})`;
    submitBtn.textContent = btnLabel;
    submitBtn.addEventListener("click", async () => {
      // Collect/validate identity
      let guestInfo = null;
      let profile = volunteerProfile ? { ...volunteerProfile } : null;
      let saveToProfile = false;

      if (volunteerWebId) {
        const identity = document.querySelector("#top-identity");
        const enteredName = identity?.querySelector("[data-ref='name-input']")?.value?.trim() || "";
        const enteredEmail = identity?.querySelector("[data-ref='email-input']")?.value?.trim() || "";
        const useProfileEmail = identity?.querySelector("[data-ref='use-profile-email']")?.checked;
        const saveName = identity?.querySelector("[data-ref='save-name']")?.checked && enteredName;
        const saveEmail = identity?.querySelector("[data-ref='save-email']")?.checked && enteredEmail;

        const name = effectiveName || enteredName;
        let email = effectiveEmail || enteredEmail;
        if (useProfileEmail && volunteerProfile?.email) email = volunteerProfile.email;

        if (!name) { const { showAlert } = await import("../components/dialog.js"); await showAlert("Please add your name above."); return; }
        profile = { name, email };
        saveToProfile = saveName || saveEmail;
        if (saveToProfile) {
          profile._saveName = saveName;
          profile._saveEmail = saveEmail;
        }
      } else {
        const name = document.getElementById("top-guest-name")?.value?.trim();
        const email = document.getElementById("top-guest-email")?.value?.trim();
        if (!name || !email) { const { showAlert } = await import("../components/dialog.js"); await showAlert("Please enter your name and email above."); return; }
        guestInfo = { name, email };
      }

      submitBtn.disabled = true;
      submitBtn.textContent = "Submitting...";
      try {
        await callbacks.onSubmitCart(cart.map(c => ({ ...c, additionalPeople: [...(c.additionalPeople || [])] })), guestInfo, profile, saveToProfile);
      } catch (err) {
        submitBtn.disabled = false;
        submitBtn.textContent = `Submit Sign-Up (${cart.length} slot${cart.length !== 1 ? "s" : ""})`;
      }
    });
    cartSection.appendChild(submitBtn);
  }
}

function renderAdditionalPeople(container, item) {
  if (!item.additionalPeople) item.additionalPeople = [];

  while (container.firstChild) container.removeChild(container.firstChild);
  // maxQty is the total available spots; primary person takes 1
  const maxAdditional = Math.max(0, (item.maxQty || 1) - 1);
  const currentCount = item.additionalPeople.length;

  const label = document.createElement("p");
  label.style.cssText = "font-size:0.8rem;color:var(--text-light,#666);margin:0 0 0.25rem;";
  if (currentCount > 0) {
    label.textContent = `Additional people (${currentCount}${maxAdditional > 0 ? ` of ${maxAdditional} max` : ""}):`;
  } else if (maxAdditional > 0) {
    label.textContent = `Bringing others? (up to ${maxAdditional} more)`;
  }
  if (maxAdditional > 0 || currentCount > 0) container.appendChild(label);

  const personTpl = document.getElementById("tpl-additional-person");

  for (let j = 0; j < item.additionalPeople.length; j++) {
    const person = item.additionalPeople[j];
    const personClone = personTpl.content.cloneNode(true);
    const pRow = personClone.querySelector(".additional-person-row");

    const nameInput = pRow.querySelector(".ap-name");
    nameInput.value = person.name;
    nameInput.addEventListener("input", e => { person.name = e.target.value; });

    const emailInput = pRow.querySelector(".ap-email");
    emailInput.value = person.email;
    emailInput.addEventListener("input", e => { person.email = e.target.value; });

    const rmBtn = pRow.querySelector(".ap-remove");
    rmBtn.addEventListener("click", () => { item.additionalPeople.splice(j, 1); renderAdditionalPeople(container, item); });

    container.appendChild(personClone);
  }

  if (currentCount < maxAdditional) {
    const addBtn = document.createElement("button");
    addBtn.className = "btn btn--outline";
    addBtn.textContent = `+ Add another person (${maxAdditional - currentCount} remaining)`;
    addBtn.style.cssText = "font-size:0.75rem;padding:0.2rem 0.5rem;";
    addBtn.addEventListener("click", () => {
      item.additionalPeople.push({ name: "", email: "" });
      renderAdditionalPeople(container, item);
    });
    container.appendChild(addBtn);
  }
}

function makeAddBtn(slot, slotType, available, cart, onUpdate) {
  const btn = document.createElement("button");
  const colors = { shift: "var(--shift-color)", item: "var(--donation-color)", rsvp: "var(--rsvp-color)" };
  btn.className = "btn";
  btn.style.cssText = `background-color:${colors[slotType]};white-space:nowrap;`;
  btn.textContent = "+ Add";
  if (cart.find(c => c.slotId === slot.id)) { btn.textContent = "\u2713 Added"; btn.disabled = true; }
  btn.addEventListener("click", () => {
    if (cart.find(c => c.slotId === slot.id)) return;
    cart.push({ slotId: slot.id, slotType, slotName: slot.name, quantity: 1, maxQty: available, details: "", additionalPeople: [] });
    btn.textContent = "\u2713 Added"; btn.disabled = true;
    onUpdate();
  });
  return btn;
}

function formatDate(s, e) {
  const d = s ? new Date(s) : null;
  if (!d || isNaN(d.getTime())) return "";
  const o = { year: "numeric", month: "long", day: "numeric" };
  let r = d.toLocaleDateString(undefined, o);
  if (d.getHours() || d.getMinutes()) r += ` at ${d.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })}`;
  const ed = e ? new Date(e) : null;
  if (ed && !isNaN(ed.getTime()) && ed.toDateString() !== d.toDateString()) r += ` \u2014 ${ed.toLocaleDateString(undefined, o)}`;
  return r;
}

function timeRange(s, e) {
  const st = s ? new Date(s) : null;
  if (!st || isNaN(st.getTime())) return "";
  let r = st.toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"});
  const et = e ? new Date(e) : null;
  if (et && !isNaN(et.getTime())) r += ` \u2014 ${et.toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"})}`;
  return r;
}
