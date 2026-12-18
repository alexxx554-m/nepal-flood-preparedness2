// The local Node server fetches and validates the official DHM station feeds.
window.SAJAG_CONFIG = {
  riverApiUrl: "/api/river-stations",
  rainfallApiUrl: "/api/rainfall-stations",
  pollIntervalMs: 120000,
  staleAfterMs: 30 * 60 * 1000
};
