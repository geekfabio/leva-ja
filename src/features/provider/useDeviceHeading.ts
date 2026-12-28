import { useEffect, useRef, useState } from "react";
import { deviceLocation } from "@/data";
import { angleDelta, smoothHeading } from "@/utils/heading";

/** Só re-renderiza quando o rumo muda pelo menos isto (graus): o sensor dispara muito mais vezes. */
const MIN_CHANGE_DEG = 2;

/**
 * Rumo do telemóvel (a viatura do prestador) em graus, suavizado. `undefined` enquanto
 * não há leitura: sem sensor ou sem autorização, o marcador fica orientado a norte.
 */
export function useDeviceHeading(enabled = true) {
  const [heading, setHeading] = useState<number | undefined>(undefined);
  const last = useRef<number | undefined>(undefined);

  useEffect(() => {
    if (!enabled) return;
    return deviceLocation().watchHeading((raw) => {
      const current = last.current;
      const next = current === undefined ? raw : smoothHeading(current, raw);
      if (current !== undefined && Math.abs(angleDelta(current, next)) < MIN_CHANGE_DEG) return;
      last.current = next;
      setHeading(next);
    });
  }, [enabled]);

  return heading;
}
