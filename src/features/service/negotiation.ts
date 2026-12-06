/**
 * Regras de negociação de preço. Espelham a API (`requests.ts`): passo de 50 Kz e
 * limites de ±15% do valor do serviço estimado (sem a taxa da plataforma). A API
 * tem sempre a última palavra; estas regras só mantêm a UI dentro dos mesmos limites.
 */
export const NEGOTIATION_STEP_KZ = 50;
export const NEGOTIATION_RANGE = 0.15;
/** Saltos disponíveis no ecrã: ajuste fino (50 Kz) e salto grande (500 Kz). */
export const NEGOTIATION_JUMPS_KZ = [50, 500] as const;

const roundToStep = (value: number) => Math.round(value / NEGOTIATION_STEP_KZ) * NEGOTIATION_STEP_KZ;

export type NegotiationRange = { min: number; max: number };

/** Limites do valor do serviço, em Kz sem a taxa. */
export function negotiationBounds(serviceKz: number): NegotiationRange {
  const span = roundToStep(serviceKz * NEGOTIATION_RANGE);
  return { min: Math.max(NEGOTIATION_STEP_KZ, serviceKz - span), max: serviceKz + span };
}

export function clampNegotiation(amountKz: number, { min, max }: NegotiationRange) {
  return Math.min(max, Math.max(min, amountKz));
}
