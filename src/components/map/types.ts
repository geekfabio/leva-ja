import type { Coordinates } from "@/types/domain";

export type MapMarker = {
  id: string;
  coords: Coordinates;
  kind: "origin" | "destination" | "vehicle" | "user" | "request" | "stop";
  label?: string;
  /** Texto curto num balão (ex.: "2 km", "Chega em 8 min"). */
  bubble?: string;
  /** Aparência: reboque, carga, mudança, carro ou tuk-tuk (estes dois na viatura do prestador). */
  icon?: "tow" | "cargo" | "move" | "car" | "tuk_tuk";
  /** Rumo da viatura em graus (0 = norte). Sem valor, fica orientada a norte. */
  heading?: number;
};

export type MapZone = { id: string; coords: Coordinates; radiusKm: number; label: string; active: boolean };

export type MapPreviewProps = {
  height?: number | `${number}%`;
  markers?: MapMarker[];
  /** Desenha o trajecto entre estes dois pontos. */
  route?: { from: Coordinates; to: Coordinates };
  zones?: MapZone[];
  /** Pulsação de procura à volta do primeiro marcador de origem. */
  pulse?: boolean;
  /** Ponto azul da posição GPS nativa. O prestador desliga-o: a viatura é o seu marcador. */
  showUserLocation?: boolean;
  rounded?: number;
  /** Sem interacção (pré-visualizações em cartões). */
  static?: boolean;
  accessibilityLabel?: string;
  onZonePress?: (id: string) => void;
};
