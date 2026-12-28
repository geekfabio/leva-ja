import { clampNegotiation, negotiationBounds, NEGOTIATION_STEP_KZ } from "@/features/service/negotiation";

describe("regras de negociação de preço (espelham a API)", () => {
  it("limites de ±15% do serviço, arredondados ao passo de 50 Kz", () => {
    expect(negotiationBounds(6500)).toEqual({ min: 5500, max: 7500 });
    expect(negotiationBounds(27000)).toEqual({ min: 22950, max: 31050 });
  });

  it("o mínimo nunca desce abaixo de um passo", () => {
    expect(negotiationBounds(40).min).toBe(NEGOTIATION_STEP_KZ);
  });

  it("encaixa o valor nos limites", () => {
    const bounds = negotiationBounds(6500);
    expect(clampNegotiation(9000, bounds)).toBe(7500);
    expect(clampNegotiation(1000, bounds)).toBe(5500);
    expect(clampNegotiation(6050, bounds)).toBe(6050);
  });
});
