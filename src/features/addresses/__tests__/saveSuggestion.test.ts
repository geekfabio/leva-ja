import { suggestSavePlace, SAVE_SUGGESTION_THRESHOLD } from "../saveSuggestion";
import type { Place, SavedAddress, ServiceRequest } from "@/types/domain";

const place = (id: string): Place => ({ id, label: id, area: id, city: "Luanda", coords: { latitude: -8.8, longitude: 13.2 } }) as unknown as Place;
const trip = (id: string, origin: Place, destination: Place, status: ServiceRequest["status"] = "paid"): ServiceRequest =>
  ({ id, origin, destination, status }) as unknown as ServiceRequest;

const home = place("talatona");
const work = place("maianga");

describe("suggestSavePlace", () => {
  it("não sugere durante um pedido em curso", () => {
    const current = trip("c", home, work, "en_route");
    const history = [trip("1", home, work), trip("2", home, work), current];
    expect(suggestSavePlace(current, history, [])).toBeUndefined();
  });

  it("não sugere antes do limite de repetições", () => {
    const current = trip("c", home, work);
    const history = [trip("1", home, work), current];
    expect(SAVE_SUGGESTION_THRESHOLD).toBe(3);
    expect(suggestSavePlace(current, history, [])).toBeUndefined();
  });

  it("sugere o destino repetido no fim da corrida", () => {
    const current = trip("c", home, work);
    const history = [trip("1", home, work), trip("2", home, work), current];
    expect(suggestSavePlace(current, history, [])?.id).toBe("maianga");
  });

  it("não sugere um local que já está guardado", () => {
    const current = trip("c", home, work);
    const history = [trip("1", home, work), trip("2", home, work), current];
    const saved = [{ id: "a", label: "Trabalho", icon: "work", place: work }] as unknown as SavedAddress[];
    expect(suggestSavePlace(current, history, saved)?.id).toBe("talatona");
  });

  it("ignora corridas que não chegaram ao fim", () => {
    const current = trip("c", home, work);
    const history = [trip("1", home, work, "cancelled"), trip("2", home, work, "cancelled"), current];
    expect(suggestSavePlace(current, history, [])).toBeUndefined();
  });
});
