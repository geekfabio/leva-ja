import type {
  CategoryOption,
  DeliveryProofData,
  Negotiation,
  Photo,
  Role,
  ServiceRequest,
  ServiceStatus,
} from "@/types/domain";
import type { RequestInput } from "@/features/booking/factory";
import type { Unsubscribe } from "./types";

export type CategoryOptionsInput = Pick<RequestInput, "kind" | "origin" | "destination" | "stops" | "cargo" | "moving" | "tow">;

export type RequestActor = Role | "system";

export type RequestQuery = {
  clientId?: string;
  providerId?: string;
  status?: ServiceStatus[];
};

export type NearbyRequest = { request: ServiceRequest; distanceKm: number };

/**
 * Pedidos de serviço e as suas transições. A implementação valida a máquina de
 * estados (no backend, o servidor é a autoridade) e devolve sempre o pedido
 * actualizado, com cliente e prestador incluídos.
 */
export interface RequestRepository {
  list(query?: RequestQuery): Promise<ServiceRequest[]>;
  get(id: string): Promise<ServiceRequest>;
  /** Pedidos à procura de prestador, perto do prestador indicado. */
  nearby(providerId: string): Promise<NearbyRequest[]>;
  create(input: Omit<RequestInput, "status" | "id">): Promise<ServiceRequest>;
  /** Preço de cada categoria (viatura) para o mesmo trajecto, antes de o cliente pedir. Carga e mudança de casa. */
  categoryOptions(input: CategoryOptionsInput): Promise<CategoryOption[]>;
  transition(id: string, to: ServiceStatus, actor: RequestActor): Promise<ServiceRequest>;
  accept(id: string, providerId: string): Promise<ServiceRequest>;
  cancel(id: string, reason: string): Promise<ServiceRequest>;
  submitProposal(id: string, providerId: string, amount: number, reason: string): Promise<ServiceRequest>;
  answerProposal(id: string, accepted: boolean): Promise<ServiceRequest>;
  /** Negociações abertas de um pedido: todas para o cliente, só a própria para um prestador. */
  negotiations(requestId: string): Promise<Negotiation[]>;
  /** Só um prestador pode abrir, com o pedido "searching" e o próprio prestador online. `amount` é o valor proposto (sem a taxa); o servidor encaixa-o em min/max e no passo de 50 Kz. */
  openNegotiation(requestId: string, amount: number): Promise<Negotiation>;
  /** Move o valor em `step` Kz (múltiplo de 50), dentro de min/max. Só o lado que não fez a última proposta pode chamar. */
  adjustNegotiation(requestId: string, negotiationId: string, direction: "up" | "down", step?: number): Promise<Negotiation>;
  /** Só quem não fez a última proposta pode aceitar; cancela as outras negociações pendentes do pedido. */
  acceptNegotiation(requestId: string, negotiationId: string): Promise<ServiceRequest>;
  declineNegotiation(requestId: string, negotiationId: string): Promise<Negotiation>;
  addPickupPhotos(id: string, photos: Photo[]): Promise<ServiceRequest>;
  submitProof(id: string, proof: Omit<DeliveryProofData, "at">): Promise<ServiceRequest>;
  rate(id: string, rating: number, review?: string): Promise<ServiceRequest>;
  /** Alterações em tempo real (no backend: WebSocket ou push). */
  subscribe(listener: (request: ServiceRequest) => void): Unsubscribe;
}
