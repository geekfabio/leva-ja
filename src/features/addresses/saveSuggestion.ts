import type { Place, SavedAddress, ServiceRequest } from "@/types/domain";

/** Atalhos para guardar uma morada (ordem de apresentação). */
export const SAVE_PRESETS: { label: string; icon: SavedAddress["icon"] }[] = [
  { label: "Casa", icon: "home" },
  { label: "Trabalho", icon: "work" },
  { label: "Escritório", icon: "work" },
];

/** Pedidos já concluídos: a corrida chegou ao fim (entregue, paga ou avaliada). */
const COMPLETED = new Set<ServiceRequest["status"]>(["delivered", "paid", "rated"]);

/** Quantas corridas concluídas com o mesmo local até sugerir guardá-lo (inclui a actual). */
export const SAVE_SUGGESTION_THRESHOLD = 3;

/**
 * Local da corrida que vale a pena sugerir guardar: aparece em pelo menos
 * `SAVE_SUGGESTION_THRESHOLD` corridas concluídas e ainda não está guardado.
 * Só sugere no fim de uma corrida concluída; nunca durante o pedido.
 */
export function suggestSavePlace(request: ServiceRequest | undefined, history: ServiceRequest[], saved: SavedAddress[]): Place | undefined {
  if (!request || !COMPLETED.has(request.status)) return undefined;
  const isSaved = (place: Place) => saved.some((a) => a.place.id === place.id);
  const candidates = [request.destination, request.origin].filter((p): p is Place => !!p);
  for (const place of candidates) {
    if (isSaved(place)) continue;
    const visits = history.filter((r) => COMPLETED.has(r.status) && (r.origin?.id === place.id || r.destination?.id === place.id)).length;
    if (visits >= SAVE_SUGGESTION_THRESHOLD) return place;
  }
  return undefined;
}
