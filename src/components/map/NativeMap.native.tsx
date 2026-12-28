import {
  ComponentProps,
  ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { View } from "react-native";
import MapView, {
  AnimatedRegion,
  Circle,
  Marker,
  Polyline,
  PROVIDER_DEFAULT,
} from "react-native-maps";
import { colors } from "@/theme/colors";
import { regionFor } from "@/utils/geo";
import { PulseRings } from "./PulseRings";
import { useAreas } from "@/services/queries";
import type { Coordinates } from "@/types/domain";
import { useRoadRoute } from "./useRoadRoute";
import { MarkerView } from "./MarkerView";
import type { MapMarker, MapPreviewProps } from "./types";

/**
 * O Android só desenha a vista de um marcador personalizado se o mapa a estiver a seguir.
 * Seguimos a vista durante um instante após cada mudança de aparência e depois desligamos,
 * para não redesenhar o mapa continuamente.
 */
function useTracksUntilSettled(signature: string) {
  const [tracking, setTracking] = useState(true);
  useEffect(() => {
    setTracking(true);
    const timer = setTimeout(() => setTracking(false), 1000);
    return () => clearTimeout(timer);
  }, [signature]);
  return tracking;
}

const markerSignature = (m: MapMarker) =>
  `${m.kind}|${m.icon ?? ""}|${m.label ?? ""}|${m.bubble ?? ""}`;

/** Viatura que desliza até à nova posição em vez de saltar no mapa. */
function GlidingMarker({ marker }: { marker: MapMarker }) {
  const { coords } = marker;
  const tracking = useTracksUntilSettled(markerSignature(marker));
  const region = useRef(
    new AnimatedRegion({
      latitude: coords.latitude,
      longitude: coords.longitude,
      latitudeDelta: 0,
      longitudeDelta: 0,
    }),
  ).current;
  useEffect(() => {
    // `toValue` não é usado pelo AnimatedRegion: só existe para cumprir o tipo do Animated.timing.
    region
      .timing({
        latitude: coords.latitude,
        longitude: coords.longitude,
        latitudeDelta: 0,
        longitudeDelta: 0,
        toValue: 0,
        duration: 950,
        useNativeDriver: false,
      })
      .start();
  }, [coords.latitude, coords.longitude, region]);
  return (
    <Marker.Animated
      coordinate={
        region as unknown as ComponentProps<
          typeof Marker.Animated
        >["coordinate"]
      }
      anchor={{ x: 0.5, y: 0.5 }}
      // O rumo gira o marcador no mapa; não entra na assinatura, para não redesenhar a vista a cada grau.
      rotation={marker.heading ?? 0}
      tracksViewChanges={tracking}
    >
      <MarkerView marker={marker} />
    </Marker.Animated>
  );
}

/** Marcador de origem, destino ou paragem; a vista segue o mapa até assentar. */
function StaticMarker({ marker }: { marker: MapMarker }) {
  const tracking = useTracksUntilSettled(markerSignature(marker));
  return (
    <Marker
      coordinate={marker.coords}
      anchor={marker.kind === "destination" ? { x: 0.5, y: 1 } : { x: 0.5, y: 0.5 }}
      tracksViewChanges={tracking}
    >
      <MarkerView marker={marker} />
    </Marker>
  );
}

/**
 * Mapa nativo (react-native-maps) com marcadores, zonas e trajecto real pelas
 * estradas (Routes API). Sem chave ou sem rota, mostra o segmento recto.
 */
export function NativeMap({
  markers = [],
  route,
  zones = [],
  pulse,
  static: isStatic,
  showUserLocation = true,
  onZonePress,
}: MapPreviewProps) {
  const { data: placeList = [] } = useAreas();
  const routePoints = useRoadRoute(route);
  const mapRef = useRef<MapView>(null);
  const region = useMemo(() => {
    const pts = [
      ...markers.map((m) => m.coords),
      ...routePoints,
      ...zones.map((z) => z.coords),
    ];
    return regionFor(pts.length ? pts : placeList.map((p) => p.coords));
  }, [markers, routePoints, zones, placeList]);

  // Os anéis de procura ficam presos à origem no ecrã: recalculam-se quando o mapa muda de vista.
  const pulseOrigin = pulse
    ? markers.find((m) => m.kind === "origin" || m.kind === "user")
    : undefined;
  const pulseLat = pulseOrigin?.coords.latitude;
  const pulseLng = pulseOrigin?.coords.longitude;
  const [pulsePoint, setPulsePoint] = useState<{ x: number; y: number } | null>(
    null,
  );
  const measurePulse = useCallback(async () => {
    if (pulseLat === undefined || pulseLng === undefined) return;
    try {
      const point = await mapRef.current?.pointForCoordinate({
        latitude: pulseLat,
        longitude: pulseLng,
      });
      if (point) setPulsePoint({ x: point.x, y: point.y });
    } catch {
      // Sem medição nesta altura (mapa ainda a montar): os anéis aparecem na próxima mudança de vista.
    }
  }, [pulseLat, pulseLng]);
  useEffect(() => {
    measurePulse();
  }, [measurePulse, region]);

  return (
    <View style={{ flex: 1 }}>
      <MapView
        ref={mapRef}
        onLayout={measurePulse}
        onRegionChangeComplete={measurePulse}
        style={{ flex: 1 }}
        provider={PROVIDER_DEFAULT}
        initialRegion={region}
        region={isStatic ? region : undefined}
        scrollEnabled={!isStatic}
        zoomEnabled={!isStatic}
        rotateEnabled={false}
        pitchEnabled={false}
        toolbarEnabled={false}
        showsPointsOfInterest={false}
        showsUserLocation={!isStatic && showUserLocation}
        userLocationAnnotationTitle="A tua localização"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        {zones.map((zone) => (
          <Circle
            key={zone.id}
            center={zone.coords}
            radius={zone.radiusKm * 1000}
            strokeColor={zone.active ? colors.accent : colors.subtle}
            fillColor={
              zone.active ? "rgba(18,161,80,0.18)" : "rgba(91,107,99,0.08)"
            }
            strokeWidth={2}
          />
        ))}
        {zones.map((zone) => (
          <Marker
            key={`z-${zone.id}`}
            coordinate={zone.coords}
            onPress={() => onZonePress?.(zone.id)}
            title={zone.label}
            pinColor={zone.active ? colors.accent : colors.subtle}
          />
        ))}
        {routePoints.length ? (
          <Polyline
            coordinates={routePoints}
            strokeColor={colors.accent}
            strokeWidth={5}
          />
        ) : null}
        {/* A posição do utilizador é o ponto GPS nativo (showsUserLocation), sem depender da API. */}
        {markers
          .filter((m) => m.kind !== "user")
          .map((marker) =>
            marker.kind === "vehicle" ? (
              <GlidingMarker key={marker.id} marker={marker} />
            ) : (
              <StaticMarker key={marker.id} marker={marker} />
            ),
          )}
      </MapView>
      {pulse && pulsePoint ? (
        <PulseRings x={pulsePoint.x} y={pulsePoint.y} />
      ) : null}
    </View>
  );
}
