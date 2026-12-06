import type { Coordinates } from "@/types/domain";
import { repositories } from "@/data";

/**
 * Trajecto de condução real entre dois pontos. Passa pela API, que tem a chave da Google no servidor
 * (em vez de a chave ficar e ser usada no telemóvel).
 * Falha se a API não tiver rota ou não responder.
 */
export function fetchRoadRoute(from: Coordinates, to: Coordinates): Promise<Coordinates[]> {
  return repositories().locations.route(from, to);
}
