import { fireEvent, render, screen } from "@testing-library/react-native";
import { NegotiationComposer, NegotiationWidget } from "@/components/kit";
import type { Negotiation } from "@/types/domain";

const base: Negotiation = {
  id: "neg_1",
  requestId: "req_1",
  providerId: "prv_1",
  amount: 6550,
  minAmount: 5500,
  maxAmount: 7500,
  by: "provider",
  status: "pending",
  createdAt: "2026-01-01T10:00:00.000Z",
  updatedAt: "2026-01-01T10:00:00.000Z",
};
const noop = () => {};

describe("NegotiationWidget", () => {
  it("cliente vê que é a sua vez e pode ajustar em 50 e 500 Kz", () => {
    const onAdjust = jest.fn();
    render(<NegotiationWidget negotiation={base} side="client" platformFee={500} estimate={6500} onAdjust={onAdjust} onAccept={noop} onDecline={noop} />);
    expect(screen.getByText("A tua vez de responder")).toBeTruthy();
    fireEvent.press(screen.getByLabelText("mais 500 Kz"));
    expect(onAdjust).toHaveBeenCalledWith("up", 500);
    fireEvent.press(screen.getByLabelText("menos 50 Kz"));
    expect(onAdjust).toHaveBeenLastCalledWith("down", 50);
    expect(screen.getByText(/^Aceitar/)).toBeTruthy();
  });

  it("prestador espera e os passos ficam desligados", () => {
    const onAdjust = jest.fn();
    render(<NegotiationWidget negotiation={{ ...base, by: "provider" }} side="provider" platformFee={500} estimate={6500} onAdjust={onAdjust} onAccept={noop} onDecline={noop} />);
    expect(screen.getByText("À espera do cliente")).toBeTruthy();
    expect(screen.queryByText("Aceitar")).toBeNull();
    expect(screen.getByText("Retirar proposta")).toBeTruthy();
    fireEvent.press(screen.getByLabelText("mais 50 Kz"));
    expect(onAdjust).not.toHaveBeenCalled();
  });

  it("no limite máximo o passo de subida fica desligado", () => {
    const onAdjust = jest.fn();
    render(<NegotiationWidget negotiation={{ ...base, amount: 7500, by: "provider" }} side="client" platformFee={500} estimate={6500} onAdjust={onAdjust} onAccept={noop} onDecline={noop} />);
    fireEvent.press(screen.getByLabelText("mais 50 Kz"));
    expect(onAdjust).not.toHaveBeenCalled();
  });
});

describe("NegotiationComposer", () => {
  it("começa na estimativa, ajusta e envia o valor escolhido (sem a taxa)", () => {
    const onSend = jest.fn();
    render(<NegotiationComposer estimate={6500} platformFee={500} onSend={onSend} />);
    expect(screen.getByText("Enviar proposta de 7 000 Kz")).toBeTruthy();
    fireEvent.press(screen.getByLabelText("mais 500 Kz"));
    fireEvent.press(screen.getByLabelText("mais 50 Kz"));
    fireEvent.press(screen.getByText("Enviar proposta de 7 550 Kz"));
    expect(onSend).toHaveBeenCalledWith(7050);
  });
});
