import * as Location from "expo-location";
import type { Coordinates } from "@/types/domain";

/**
 * GPS do dispositivo. É separado dos repositórios: a posição vem do telemóvel,
 * a morada correspondente vem da API (`GET /locations/reverse`).
 */
export interface DeviceLocation {
  /** Já existe autorização? (não pergunta nada ao utilizador) */
  hasPermission(): Promise<boolean>;
  /** Pede autorização ao sistema; `true` se foi concedida. */
  requestPermission(): Promise<boolean>;
  /** Posição actual, ou `null` sem autorização, sem sinal ou após o tempo limite. */
  coords(): Promise<Coordinates | null>;
  /** Rua e bairro desta posição pelo geocodificador do telemóvel; `null` se não houver. */
  street(coords: Coordinates): Promise<string | null>;
  /**
   * Rumo do telemóvel em graus (0 = norte, sentido horário), com a bússola e o giroscópio
   * fundidos pelo sistema. Devolve a função que para a escuta; sem sensor, nunca chama `onHeading`.
   */
  watchHeading(onHeading: (degrees: number) => void): () => void;
}

const TIMEOUT_MS = 8000;

const withTimeout = <T>(promise: Promise<T>, ms: number) =>
  Promise.race([promise, new Promise<null>((resolve) => setTimeout(() => resolve(null), ms))]);

/** Implementação real sobre o expo-location (Android, iOS e web via navigator.geolocation). */
export class ExpoDeviceLocation implements DeviceLocation {
  async hasPermission() {
    try {
      return (await Location.getForegroundPermissionsAsync()).granted;
    } catch {
      return false;
    }
  }

  async requestPermission() {
    try {
      return (await Location.requestForegroundPermissionsAsync()).granted;
    } catch {
      return false;
    }
  }

  async coords() {
    try {
      if (!(await this.hasPermission())) return null;
      const position =
        (await withTimeout(Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }), TIMEOUT_MS)) ??
        (await Location.getLastKnownPositionAsync());
      return position ? { latitude: position.coords.latitude, longitude: position.coords.longitude } : null;
    } catch {
      return null;
    }
  }

  watchHeading(onHeading: (degrees: number) => void) {
    let subscription: Location.LocationSubscription | undefined;
    let stopped = false;
    Location.watchHeadingAsync((heading) => {
      // Rumo verdadeiro quando existe; a bússola magnética é o recurso.
      const degrees = heading.trueHeading >= 0 ? heading.trueHeading : heading.magHeading;
      if (degrees >= 0) onHeading(degrees);
    })
      .then((next) => {
        if (stopped) next.remove();
        else subscription = next;
      })
      .catch(() => undefined);
    return () => {
      stopped = true;
      subscription?.remove();
    };
  }

  async street(coords: Coordinates) {
    try {
      const [address] = await Location.reverseGeocodeAsync(coords);
      if (!address) return null;
      const parts = [address.street ?? address.name, address.district ?? address.subregion, address.city ?? address.region].filter(
        (part, index, all): part is string => !!part && all.indexOf(part) === index,
      );
      return parts.length ? parts.join(", ") : null;
    } catch {
      return null;
    }
  }
}
