"use client";

// Retire the shared, device-wide credential store without reading its contents.
export function purgeLegacyCalendarConnections(storage) {
  try { (storage ?? globalThis.localStorage)?.removeItem("lectio-calendar-connections-v1"); } catch {}
}
