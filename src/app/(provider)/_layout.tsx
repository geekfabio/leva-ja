import { Redirect, Stack, usePathname } from "expo-router";
import { View } from "react-native";
import { LoadingState } from "@/components/core/States";
import { useApplicationStore } from "@/stores/useApplicationStore";
import { useProviderStore } from "@/stores/useProviderStore";
import { useSessionStore } from "@/stores/useSessionStore";
import { useLocationReporting } from "@/features/provider/useLocationReporting";
import { colors } from "@/theme/colors";
import { useScreenTransition, useStackOptions, webScreenLayout } from "@/components/core/ScreenTransitions";

const screenLayout = webScreenLayout((route) => (route.startsWith("partner/call") ? "fade" : "push"));

/** Área operacional do prestador. Com a conta por aprovar, só há a espera de aprovação (e terminar sessão). */
export default function ProviderLayout() {
  const options = useStackOptions("push");
  const fade = useScreenTransition("fade");
  const pathname = usePathname();
  const providerId = useSessionStore((s) => s.providerId);
  const ready = useProviderStore((s) => !!s.profile && s.providerId === providerId);
  const pending = useProviderStore((s) => s.profile?.accountStatus === "pending_approval");
  useLocationReporting();
  // Sem prestador na sessão (modo API sem login): pede autenticação.
  if (!providerId) return <Redirect href={"/login" as never} />;
  // Os ecrãs só aparecem depois de o ProviderRepository devolver o perfil.
  if (!ready)
    return (
      <View style={{ flex: 1, backgroundColor: colors.background, padding: 20, paddingTop: 80 }}>
        <LoadingState rows={4} label="A carregar a área do prestador" />
      </View>
    );
  if (pending) {
    // Logo após a candidatura, o passo de documentos é o único outro ecrã permitido.
    const documentsAllowed = pathname.endsWith("/onboarding") && useApplicationStore.getState().documentsStep;
    if (!pathname.endsWith("/pending") && !documentsAllowed) return <Redirect href={"/partner/pending" as never} />;
    return (
      <Stack screenOptions={{ headerShown: false, gestureEnabled: false }}>
        <Stack.Screen name="partner/pending" />
        <Stack.Screen name="partner/onboarding" />
      </Stack>
    );
  }
  return (
    <Stack screenOptions={options} screenLayout={screenLayout}>
      <Stack.Screen name="partner/(tabs)" />
      <Stack.Screen name="partner/call/[id]" options={{ ...fade, presentation: "fullScreenModal", gestureEnabled: false }} />
    </Stack>
  );
}
