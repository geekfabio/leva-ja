import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import { View } from "react-native";
import { BottomSheetTextInput, type BottomSheetModal } from "@gorhom/bottom-sheet";
import { BriefcaseBusiness, House, LocateFixed, MapPin, MapPinned, Search, X } from "lucide-react-native";
import { go } from "@/features/navigation";
import { usePickOnMap } from "@/features/location/pickOnMap";
import { Pressable } from "react-native";
import type { Place } from "@/types/domain";
import { useCurrentLocation, usePlaceSearch } from "@/services/queries";
import { colors } from "@/theme/colors";
import { AppText } from "@/components/core/AppText";
import { ListRow } from "@/components/core/ListRow";
import { SheetModal } from "@/components/core/SheetModal";
import { TextField } from "@/components/core/TextField";
import { EmptyState, ErrorState, LoadingState } from "@/components/core/States";

const savedIcon = { home: House, work: BriefcaseBusiness, pin: MapPin };

/** Pesquisa de moradas numa folha inferior: posição actual, endereços guardados e resultados mock. */
export const AddressPicker = forwardRef<BottomSheetModal, { title: string; onPick: (place: Place) => void; showCurrent?: boolean }>(function AddressPicker(
  { title, onPick, showCurrent = true },
  ref,
) {
  const [query, setQuery] = useState("");
  // Referência interna da folha: permite fechá-la antes de abrir o ecrã do mapa.
  const sheet = useRef<BottomSheetModal>(null);
  useImperativeHandle(ref, () => sheet.current as BottomSheetModal);
  // Só pesquisa quando o utilizador para de escrever: cada pesquisa na API é um pedido pago à Google.
  const [settled, setSettled] = useState(query);
  useEffect(() => {
    const t = setTimeout(() => setSettled(query), 350);
    return () => clearTimeout(t);
  }, [query]);
  const { data, isLoading, isError, refetch } = usePlaceSearch(settled);
  const { data: current } = useCurrentLocation();
  const pick = (place: Place) => {
    onPick(place);
    setQuery("");
  };
  return (
    <SheetModal ref={sheet} title={title} snapPoints={["85%"]}>
      <TextField
        inputComponent={BottomSheetTextInput}
        placeholder="Pesquisar bairro ou rua"
        accessibilityLabel="Pesquisar morada"
        icon={<Search size={20} color={colors.muted} />}
        suffix={
          <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
            {query ? (
              <Pressable accessibilityRole="button" accessibilityLabel="Limpar pesquisa" hitSlop={10} onPress={() => setQuery("")}>
                <X size={20} color={colors.muted} />
              </Pressable>
            ) : null}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Escolher no mapa"
              hitSlop={10}
              onPress={() => {
                usePickOnMap.getState().open(pick);
                sheet.current?.dismiss();
                go("/pick-location");
              }}
            >
              <MapPinned size={20} color={colors.primary} />
            </Pressable>
          </View>
        }
        value={query}
        onChangeText={setQuery}
        autoCorrect={false}
        autoCapitalize="words"
        returnKeyType="search"
        clearButtonMode="never"
      />
      {showCurrent && !query && current ? (
        <ListRow variant="plain" icon={<LocateFixed size={22} color={colors.primary} />} title="Usar a minha localização" subtitle={current.label} onPress={() => pick(current)} chevron={false} />
      ) : null}
      {isLoading ? <LoadingState rows={3} label="A procurar moradas" /> : null}
      {isError ? <ErrorState onRetry={refetch} /> : null}
      {data?.saved.length ? (
        <View>
          <AppText variant="label" color={colors.muted} style={{ marginBottom: 4 }}>
            Endereços guardados
          </AppText>
          {data.saved.map((a) => {
            const Icon = savedIcon[a.icon];
            return <ListRow key={a.id} variant="plain" icon={<Icon size={22} color={colors.ink} />} title={a.label} subtitle={a.place.label} onPress={() => pick(a.place)} chevron={false} />;
          })}
        </View>
      ) : null}
      {data ? (
        <View>
          <AppText variant="label" color={colors.muted} style={{ marginBottom: 4 }}>
            {query ? "Resultados" : "Sugestões em Luanda"}
          </AppText>
          {data.results.length ? (
            data.results.map((p) => <ListRow key={p.id} variant="plain" icon={<MapPin size={22} color={colors.ink} />} title={p.label} subtitle={p.area === p.label.split(",")[0] ? p.city : `${p.area}, ${p.city}`} onPress={() => pick(p)} chevron={false} />)
          ) : (
            <EmptyState title="Sem resultados" description="Experimenta outro bairro, por exemplo Talatona ou Maianga." />
          )}
        </View>
      ) : null}
    </SheetModal>
  );
});
