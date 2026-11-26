import type { Coordinates, Place } from "@/types/domain";

/**
 * Trajecto simulado entre dois pontos: curva suave determinística com alguns
 * desvios, para parecer uma estrada no mapa mock. Substituir pela polilinha da
 * API de rotas na fase de backend.
 */
export function mockRoute(from: Coordinates, to: Coordinates, segments = 24): Coordinates[] {
  const dLat = to.latitude - from.latitude;
  const dLon = to.longitude - from.longitude;
  const seed = Math.abs(Math.sin(from.latitude * 91.7 + to.longitude * 13.3));
  const bend = 0.18 + seed * 0.12;
  return Array.from({ length: segments + 1 }, (_, i) => {
    const t = i / segments;
    const wave = Math.sin(t * Math.PI) * bend + Math.sin(t * Math.PI * 3) * 0.04;
    return {
      latitude: from.latitude + dLat * t - dLon * wave * 0.5,
      longitude: from.longitude + dLon * t + dLat * wave * 0.5,
    };
  });
}

/** Ponto ao longo do trajecto (0–1) para posicionar a viatura simulada. */
export function pointAlong(route: Coordinates[], progress: number): Coordinates {
  const clamped = Math.min(1, Math.max(0, progress));
  const index = Math.min(route.length - 1, Math.round(clamped * (route.length - 1)));
  return route[index]!;
}

/** Centro de Luanda: usado quando não há pontos válidos (evita limites NaN no mapa). */
const LUANDA_CENTER: Coordinates = { latitude: -8.81, longitude: 13.23 };

export function boundsOf(points: Coordinates[], paddingRatio = 0.25) {
  const valid = points.filter((p) => Number.isFinite(p.latitude) && Number.isFinite(p.longitude));
  const safe = valid.length ? valid : [LUANDA_CENTER];
  const lats = safe.map((p) => p.latitude);
  const lons = safe.map((p) => p.longitude);
  let minLat = Math.min(...lats);
  let maxLat = Math.max(...lats);
  let minLon = Math.min(...lons);
  let maxLon = Math.max(...lons);
  // Área mínima de ~7 km para o mapa nunca parecer vazio.
  const latSpan = Math.max(maxLat - minLat, 0.06);
  const lonSpan = Math.max(maxLon - minLon, 0.06);
  if (maxLat - minLat < latSpan) {
    const c = (maxLat + minLat) / 2;
    minLat = c - latSpan / 2;
    maxLat = c + latSpan / 2;
  }
  if (maxLon - minLon < lonSpan) {
    const c = (maxLon + minLon) / 2;
    minLon = c - lonSpan / 2;
    maxLon = c + lonSpan / 2;
  }
  minLat -= latSpan * paddingRatio;
  maxLat += latSpan * paddingRatio;
  minLon -= lonSpan * paddingRatio;
  maxLon += lonSpan * paddingRatio;
  return { minLat, maxLat, minLon, maxLon };
}

export function regionFor(points: Coordinates[]) {
  const b = boundsOf(points, 0.35);
  return {
    latitude: (b.minLat + b.maxLat) / 2,
    longitude: (b.minLon + b.maxLon) / 2,
    latitudeDelta: b.maxLat - b.minLat,
    longitudeDelta: b.maxLon - b.minLon,
  };
}

/** Ponto de partida simulado do prestador (~4 km da recolha) para a aproximação no mapa. */
export const approachStart = (origin: Coordinates): Coordinates => ({
  latitude: origin.latitude - 0.028,
  longitude: origin.longitude + 0.026,
});

/** Distância por estrada estimada (km): linha recta × factor urbano, mínimo 2 km. */
export function roadDistanceKm(a: Place, b: Place) {
  const toRad = (v: number) => (v * Math.PI) / 180;
  const dLat = toRad(b.coords.latitude - a.coords.latitude);
  const dLon = toRad(b.coords.longitude - a.coords.longitude);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.coords.latitude)) * Math.cos(toRad(b.coords.latitude)) * Math.sin(dLon / 2) ** 2;
  const straight = 2 * 6371 * Math.asin(Math.sqrt(h));
  return Math.max(2, Math.round(straight * 1.35));
}

/** Duração estimada em minutos para trânsito urbano de Luanda (~22 km/h). */
export const estimateMinutes = (km: number) => Math.max(8, Math.round((km / 22) * 60));
