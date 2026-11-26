import { ComponentProps, ReactNode, useEffect, useMemo, useRef } from "react";
import MapView, { AnimatedRegion, Circle, Marker, Polyline, PROVIDER_DEFAULT } from "react-native-maps";
import { colors } from "@/theme/colors";
import { regionFor } from "@/utils/geo";
import { useAreas } from "@/services/queries";
import type { Coordinates } from "@/types/domain";
import { useRoadRoute } from "./useRoadRoute";
import { MarkerView } from "./MarkerView";
import type { MapPreviewProps } from "./types";

/** Viatura que desliza até à nova posição em vez de saltar no mapa. */
function GlidingMarker({ coords, children }: { coords: Coordinates; children: ReactNode }) {
  const region = useRef(new AnimatedRegion({ latitude: coords.latitude, longitude: coords.longitude, latitudeDelta: 0, longitudeDelta: 0 })).current;
  useEffect(() => {
    // `toValue` não é usado pelo AnimatedRegion: só existe para cumprir o tipo do Animated.timing.
    region.timing({ latitude: coords.latitude, longitude: coords.longitude, latitudeDelta: 0, longitudeDelta: 0, toValue: 0, duration: 950, useNativeDriver: false }).start();
  }, [coords.latitude, coords.longitude, region]);
  return (
    <Marker.Animated coordinate={region as unknown as ComponentProps<typeof Marker.Animated>["coordinate"]} anchor={{ x: 0.5, y: 0.5 }} tracksViewChanges={false}>
      {children}
    </Marker.Animated>
  );
}

/**
 * Mapa nativo (react-native-maps) com marcadores, zonas e trajecto real pelas
 * estradas (Routes API). Sem chave ou sem rota, mostra o segmento recto.
 */
export function NativeMap({ markers = [], route, zones = [], static: isStatic, onZonePress }: MapPreviewProps) {
  const { data: placeList = [] } = useAreas();
  const routePoints = useRoadRoute(route);
  const region = useMemo(() => {
    const pts = [...markers.map((m) => m.coords), ...routePoints, ...zones.map((z) => z.coords)];
    return regionFor(pts.length ? pts : placeList.map((p) => p.coords));
  }, [markers, routePoints, zones, placeList]);

  return (
    <MapView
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
      showsUserLocation={!isStatic}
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
          fillColor={zone.active ? "rgba(18,161,80,0.18)" : "rgba(91,107,99,0.08)"}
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
      {routePoints.length ? <Polyline coordinates={routePoints} strokeColor={colors.accent} strokeWidth={5} /> : null}
      {/* A posição do utilizador é o ponto GPS nativo (showsUserLocation), sem depender da API. */}
      {markers.filter((m) => m.kind !== "user").map((marker) =>
        marker.kind === "vehicle" ? (
          <GlidingMarker key={marker.id} coords={marker.coords}>
            <MarkerView marker={marker} />
          </GlidingMarker>
        ) : (
          <Marker
            key={marker.id}
            coordinate={marker.coords}
            anchor={marker.kind === "destination" ? { x: 0.5, y: 1 } : { x: 0.5, y: 0.5 }}
            tracksViewChanges={false}
          >
            <MarkerView marker={marker} />
          </Marker>
        ),
      )}
    </MapView>
  );
}
