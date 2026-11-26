import Constants from "expo-constants";
import type { Coordinates } from "@/types/domain";
import { decodePolyline } from "@/utils/polyline";

const ENDPOINT = "https://routes.googleapis.com/directions/v2:computeRoutes";

/** Chave Google Maps configurada em app.json (android.config.googleMaps.apiKey). */
export function googleMapsApiKey(): string | undefined {
  const key = Constants.expoConfig?.android?.config?.googleMaps?.apiKey;
  return key && !key.startsWith("SUBSTITUIR") ? key : undefined;
}

/**
 * Trajecto de condução real entre dois pontos (Routes API), seguindo as estradas.
 * Falha se não houver chave, se a API recusar o pedido ou se não houver rota.
 */
export async function fetchRoadRoute(from: Coordinates, to: Coordinates, signal?: AbortSignal): Promise<Coordinates[]> {
  const key = googleMapsApiKey();
  if (!key) throw new Error("Chave Google Maps em falta");
  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": key,
      "X-Goog-FieldMask": "routes.polyline.encodedPolyline",
    },
    body: JSON.stringify({
      origin: { location: { latLng: { latitude: from.latitude, longitude: from.longitude } } },
      destination: { location: { latLng: { latitude: to.latitude, longitude: to.longitude } } },
      travelMode: "DRIVE",
      routingPreference: "TRAFFIC_UNAWARE",
      polylineQuality: "OVERVIEW",
      languageCode: "pt-PT",
    }),
    signal,
  });
  if (!res.ok) throw new Error(`Rotas: HTTP ${res.status}`);
  const json = (await res.json()) as { routes?: { polyline?: { encodedPolyline?: string } }[] };
  const encoded = json.routes?.[0]?.polyline?.encodedPolyline;
  if (!encoded) throw new Error("Sem rota entre os dois pontos");
  return decodePolyline(encoded);
}
