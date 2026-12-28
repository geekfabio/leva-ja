import { useCallback, useEffect, useState } from "react";
import { View } from "react-native";
import { Image } from "expo-image";
import { AppHeader, AppText, ErrorState, PrimaryButton, ScreenContainer } from "@/components/kit";
import { illustrations } from "@/theme/images";
import { useApplicationStore } from "@/stores/useApplicationStore";
import { swap } from "@/features/navigation";
import { colors } from "@/theme/colors";

type Phase = "sending" | "sent" | "error";

/** Candidatura a prestador: cria a conta e entra. Segue-se o envio dos documentos e das fotos da viatura. */
export default function ApplySentScreen() {
  const [phase, setPhase] = useState<Phase>("sending");

  const send = useCallback(async () => {
    setPhase("sending");
    const ok = await useApplicationStore.getState().submit();
    setPhase(ok ? "sent" : "error");
  }, []);

  useEffect(() => {
    send();
  }, [send]);

  if (phase === "error") {
    return (
      <ScreenContainer header={<AppHeader title="Candidatura" back={false} />} gap={20}>
        <ErrorState title="Não foi possível criar a conta" description={useApplicationStore.getState().lastError ?? "Verifica a ligação e tenta novamente."} onRetry={send} />
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer header={<AppHeader title="Candidatura" back={false} />} gap={20}>
      <Image source={illustrations.emailEnvelope} style={{ width: "100%", height: 220 }} contentFit="contain" accessibilityLabel="" />
      <View style={{ alignItems: "center", gap: 8 }}>
        <AppText variant="h1" align="center" accessibilityRole="header">
          {phase === "sending" ? "A criar a tua conta…" : "Conta criada"}
        </AppText>
        <AppText variant="body" align="center" color={colors.muted}>
          {phase === "sending"
            ? "Aguarda um momento."
            : "A candidatura está por aprovar. Envia agora os documentos e as fotos da viatura; um administrador revê-os e aprova a conta."}
        </AppText>
      </View>
      <PrimaryButton
        label="Enviar documentos"
        loading={phase === "sending"}
        disabled={phase === "sending"}
        onPress={() => swap("/partner/onboarding")}
      />
    </ScreenContainer>
  );
}
