import { useState } from "react";
import { View } from "react-native";
import MapView from "react-native-maps";
import { router } from "expo-router";
import { ArrowLeft, MapPin } from "lucide-react-native";
import { AppText, IconButton, PrimaryButton } from "@/components/kit";
import { repositories } from "@/data";
import { usePickOnMap } from "@/features/location/pickOnMap";
import { useCurrentLocation } from "@/services/queries";
import { toast } from "@/lib/toast";
import { colors } from "@/theme/colors";
import type { Coordinates } from "@/types/domain";

/** Luanda, centro da cidade, quando ainda não há GPS. */
const FALLBACK: Coordinates = { latitude: -8.81, longitude: 13.23 };

/** Escolher o local arrastando o mapa: o pin fica fixo no centro e a morada é a do centro. */
export default function PickLocationScreen() {
  const { data: current } = useCurrentLocation();
  // Começa no valor que o campo já tem (se houver), senão na posição actual.
  const label = usePickOnMap((s) => s.label);
  const requested = usePickOnMap((s) => s.initial);
  const initial = requested ?? current?.coords ?? FALLBACK;
  const [center, setCenter] = useState<Coordinates>(initial);
  const [busy, setBusy] = useState(false);

  const close = () => {
    usePickOnMap.getState().clear();
    router.back();
  };

  const confirm = async () => {
    const handler = usePickOnMap.getState().handler;
    setBusy(true);
    try {
      const place = await repositories().locations.reverseGeocode(center);
      handler?.(place);
      close();
    } catch {
      toast.error({ title: "Não foi possível obter a morada", message: "Arrasta o mapa para outro ponto e tenta de novo." });
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <MapView
        style={{ flex: 1 }}
        initialRegion={{ ...initial, latitudeDelta: 0.02, longitudeDelta: 0.02 }}
        onRegionChangeComplete={(r) => setCenter({ latitude: r.latitude, longitude: r.longitude })}
        rotateEnabled={false}
        pitchEnabled={false}
        toolbarEnabled={false}
      />
      <View pointerEvents="none" style={{ position: "absolute", top: "50%", left: "50%", marginLeft: -20, marginTop: -44 }}>
        <MapPin size={40} color={colors.primary} fill={colors.card} />
      </View>
      <View style={{ position: "absolute", top: 56, left: 16 }}>
        <IconButton label="Voltar" icon={<ArrowLeft size={22} color={colors.ink} />} onPress={close} />
      </View>
      <View style={{ position: "absolute", left: 16, right: 16, bottom: 24, backgroundColor: colors.card, borderRadius: 20, padding: 16, gap: 12 }}>
        <AppText variant="caption" color={colors.muted}>
          {label ? `${label}: arrasta o mapa até o pin` : "Arrasta o mapa até o pin"}
        </AppText>
        <PrimaryButton label="Confirmar este local" loading={busy} onPress={confirm} />
      </View>
    </View>
  );
}
