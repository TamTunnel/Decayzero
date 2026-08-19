// Tombstoned Feature: Beta WebRTC Streamer
// DECAYZERO_TOMBSTONE: Phase 1 Active - HTTP 410 Gone with Alerting
export function initiateP2pSession(peerId: string) {
  // DecayZero Tombstone Shim
  console.warn(
    `[DECAYZERO_410_ALERT] Deprecated endpoint called: initiateP2pSession for ${peerId}`,
  );
  const err = new Error(
    "410 Gone: This endpoint was tombstoned by DecayZero on 2026-07-20.",
  );
  (err as any).statusCode = 410;
  throw err;
}
