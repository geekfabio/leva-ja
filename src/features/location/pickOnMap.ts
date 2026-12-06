import { create } from "zustand";
import type { Coordinates, Place } from "@/types/domain";

/**
 * Ponte entre o seletor de moradas (ou os campos do trajecto) e o ecrã "Escolher no mapa":
 * quem abre regista quem recebe o local escolhido, o rótulo do campo e a posição de partida.
 */
type PickOptions = { label?: string; initial?: Coordinates };
type PickState = {
  handler?: (place: Place) => void;
  label?: string;
  initial?: Coordinates;
  open: (handler: (place: Place) => void, options?: PickOptions) => void;
  clear: () => void;
};

export const usePickOnMap = create<PickState>((set) => ({
  handler: undefined,
  label: undefined,
  initial: undefined,
  open: (handler, options = {}) => set({ handler, label: options.label, initial: options.initial }),
  clear: () => set({ handler: undefined, label: undefined, initial: undefined }),
}));
