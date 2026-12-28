import type { Coordinates } from "@/types/domain";

/**
 * Descodifica uma polilinha codificada (algoritmo do Google, precisão 1e-5),
 * como devolvida pela Routes API em `routes[].polyline.encodedPolyline`.
 */
export function decodePolyline(encoded: string, precision = 5): Coordinates[] {
  const factor = Math.pow(10, precision);
  const points: Coordinates[] = [];
  let index = 0;
  let lat = 0;
  let lng = 0;

  const readValue = () => {
    let result = 0;
    let shift = 0;
    let byte: number;
    do {
      byte = encoded.charCodeAt(index++) - 63;
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20);
    return result & 1 ? ~(result >> 1) : result >> 1;
  };

  while (index < encoded.length) {
    lat += readValue();
    lng += readValue();
    points.push({ latitude: lat / factor, longitude: lng / factor });
  }
  return points;
}
