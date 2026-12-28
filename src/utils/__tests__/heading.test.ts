import { angleDelta, smoothHeading } from "../heading";

describe("rumo da viatura", () => {
  test("a diferença escolhe o caminho mais curto pelo norte", () => {
    expect(angleDelta(350, 10)).toBe(20);
    expect(angleDelta(10, 350)).toBe(-20);
    expect(angleDelta(0, 180)).toBe(-180);
  });

  test("a suavização aproxima-se do alvo sem passar pela volta inteira", () => {
    expect(smoothHeading(350, 10, 1)).toBe(10);
    expect(smoothHeading(350, 10, 0.5)).toBe(0);
    expect(smoothHeading(90, 90, 0.25)).toBe(90);
  });

  test("o resultado fica sempre entre 0 e 360", () => {
    for (const [current, target] of [[0, 359], [359, 0], [180, 540], [-10, 10]] as const) {
      const value = smoothHeading(current, target);
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(360);
    }
  });
});
