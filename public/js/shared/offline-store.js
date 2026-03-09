/**
 * IndexedDB-backed offline store for caching events and queuing pending actions.
 *
 * Stores:
 *   events     — cached parsed event objects (keyed by id)
 *   pendingOps — queued mutations to replay when back online
 */

const DB_NAME = "volunteerCalendar";
const DB_VERSION = 1;

function openDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains("events")) {
        db.createObjectStore("events", { keyPath: "id" });
      }
      if (!db.objectStoreNames.contains("pendingOps")) {
        db.createObjectStore("pendingOps", { autoIncrement: true });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

// ── Events cache ──

export async function getCachedEvents() {
  try {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction("events", "readonly");
      const req = tx.objectStore("events").getAll();
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

export async function setCachedEvents(events) {
  try {
    const db = await openDB();
    const tx = db.transaction("events", "readwrite");
    const store = tx.objectStore("events");
    store.clear();
    for (const event of events) {
      store.put(event);
    }
    return new Promise((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {}
}

export async function getCachedEvent(id) {
  try {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction("events", "readonly");
      const req = tx.objectStore("events").get(id);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

// ── Pending operations queue ──

/**
 * Queue a mutation to replay when online.
 * @param {object} op - { type: "create"|"edit"|"delete", podUrl, event?, eventId?, sharing?, webId }
 */
export async function enqueuePendingOp(op) {
  try {
    const db = await openDB();
    const tx = db.transaction("pendingOps", "readwrite");
    tx.objectStore("pendingOps").add({ ...op, queuedAt: Date.now() });
    return new Promise((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {}
}

export async function getPendingOps() {
  try {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction("pendingOps", "readonly");
      const req = tx.objectStore("pendingOps").getAll();
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

export async function clearPendingOps() {
  try {
    const db = await openDB();
    const tx = db.transaction("pendingOps", "readwrite");
    tx.objectStore("pendingOps").clear();
    return new Promise((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {}
}

/**
 * Replay all pending operations. Called when connectivity is restored.
 * @param {function} saveEventToPod - (podUrl, event, sharing) => Promise
 * @param {function} deleteEventFromPod - (podUrl, eventId) => Promise
 * @returns {Promise<{succeeded: number, failed: number}>}
 */
export async function replayPendingOps(saveEventToPod, deleteEventFromPod) {
  const ops = await getPendingOps();
  if (ops.length === 0) return { succeeded: 0, failed: 0 };

  let succeeded = 0;
  let failed = 0;

  for (const op of ops) {
    try {
      if (op.type === "create" || op.type === "edit") {
        await saveEventToPod(op.podUrl, op.event, op.sharing);
        succeeded++;
      } else if (op.type === "delete") {
        await deleteEventFromPod(op.podUrl, op.eventId);
        succeeded++;
      }
    } catch (err) {
      console.error("[offline] Failed to replay op:", op.type, err);
      failed++;
    }
  }

  if (failed === 0) {
    await clearPendingOps();
  }

  return { succeeded, failed };
}
