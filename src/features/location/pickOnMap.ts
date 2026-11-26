import { create } from "zustand";
import type { Place } from "@/types/domain";

/**
 * Ponte entre o seletor de moradas e o ecrã "Escolher no mapa": o seletor
 * regista quem recebe o local escolhido e o ecrã devolve-o ao fechar.
 */
type PickState = {
  handler?: (place: Place) => void;
  open: (handler: (place: Place) => void) => void;
  clear: () => void;
};

export const usePickOnMap = create<PickState>((set) => ({
  handler: undefined,
  open: (handler) => set({ handler }),
  clear: () => set({ handler: undefined }),
}));
