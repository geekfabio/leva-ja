import type { Coordinates, Provider, ProviderDocument, Review, ServiceKind, Transaction, Vehicle, Zone } from "@/types/domain";
import type { Unsubscribe } from "./types";

export type Coverage = { zones: string[]; services: ServiceKind[] };
/** Documento enviado pelo prestador. `fileUrl` vem de `POST /uploads` (caminho `/uploads/:id`). */
export type DocumentSubmission = { title: string; kind: ProviderDocument["icon"]; fileUrl?: string | null };
export type PayoutAccount = { bank: string; iban: string; holder: string };
/** `payout` só existe depois de o prestador indicar uma conta bancária. */
export type Wallet = { balance: number; transactions: Transaction[]; payout: PayoutAccount | null };
export type EarningsSummary = { today: number; todayCount: number; week: number; completed: number; chart: number[] };
/**
 * Contas do prestador com a plataforma, com as corridas pagas em numerário.
 * `balanceKz` = depósitos + créditos (bónus por corrida e descontos que a
 * plataforma assume) − o que o prestador deve. Negativo bloqueia novos pedidos.
 */
export type CashBalance = { owedKz: number; depositedKz: number; creditsKz: number; bonusKz: number; balanceKz: number; blocked: boolean };

export type ProviderState = {
  profile: Provider;
  online: boolean;
  coverage: Coverage;
  documents: ProviderDocument[];
  wallet: Wallet;
  declined: string[];
};

/** Área operacional do prestador: perfil, disponibilidade, cobertura, documentos e carteira. */
export interface ProviderRepository {
  getState(providerId: string): Promise<ProviderState>;
  setOnline(providerId: string, online: boolean): Promise<void>;
  updateVehicle(providerId: string, values: Partial<Vehicle>): Promise<Vehicle>;
  listZones(): Promise<Zone[]>;
  saveCoverage(providerId: string, coverage: Coverage): Promise<Coverage>;
  /**
   * Envia (ou actualiza) um documento. Sem `input` reenvia um documento já existente;
   * com `input` cria-o (ex.: documentos da candidatura, ainda sem registo no servidor).
   */
  submitDocument(providerId: string, documentId: string, input?: DocumentSubmission): Promise<ProviderDocument>;
  decline(providerId: string, requestId: string): Promise<void>;
  /** GPS real do prestador (o acompanhamento do cliente lê `request.provider.coords`). */
  updateLocation(providerId: string, coords: Coordinates): Promise<void>;
  withdraw(providerId: string, amount: number): Promise<Transaction>;
  earnings(providerId: string): Promise<EarningsSummary>;
  cashBalance(providerId: string): Promise<CashBalance>;
  reviews(providerId: string): Promise<Review[]>;
  /** Alterações de estado (validação de documentos, levantamentos concluídos, novos ganhos). */
  subscribe(providerId: string, listener: (state: ProviderState) => void): Unsubscribe;
}
