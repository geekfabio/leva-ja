import { useState } from "react";
import { View } from "react-native";
import { Clock, LogOut, RefreshCw } from "lucide-react-native";
import { AppText, PrimaryButton, ScreenContainer, SecondaryButton } from "@/components/kit";
import { isRepositoryError } from "@/data";
import { swap } from "@/features/navigation";
import { useProviderStore } from "@/stores/useProviderStore";
import { useSessionStore } from "@/stores/useSessionStore";
import { toast } from "@/lib/toast";
import { colors } from "@/theme/colors";

/** Conta de prestador por aprovar: o único ecrã disponível, com a opção de terminar sessão. */
export default function PendingApprovalScreen() {
  const providerId = useSessionStore((s) => s.providerId);
  const [checking, setChecking] = useState(false);
  const [leaving, setLeaving] = useState(false);

  const check = async () => {
    if (!providerId) return;
    setChecking(true);
    try {
      await useProviderStore.getState().hydrate(providerId);
      if (useProviderStore.getState().profile?.accountStatus === "pending_approval") {
        toast.info({ title: "Ainda por aprovar", message: "Um administrador ainda não aprovou a tua conta." });
      }
    } catch (error) {
      toast.error(isRepositoryError(error) ? error.message : "Não foi possível verificar agora.");
    } finally {
      setChecking(false);
    }
  };

  const logout = async () => {
    setLeaving(true);
    await useSessionStore.getState().logout();
    swap("/login");
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScreenContainer edges={[]} gap={20} contentStyle={{ paddingTop: 48, flexGrow: 1 }}>
        <View style={{ alignItems: "center", gap: 14 }}>
          <Clock size={56} color={colors.primary} />
          <AppText variant="h1" align="center" accessibilityRole="header">
            Conta por aprovar
          </AppText>
          <AppText variant="body" align="center" color={colors.muted}>
            Recebemos a tua candidatura e os teus documentos. Um administrador está a validá-los. Quando a conta for aprovada, poderás começar a receber pedidos.
          </AppText>
        </View>
        <View style={{ flex: 1 }} />
        <PrimaryButton label="Verificar aprovação" icon={<RefreshCw size={20} color={colors.white} />} loading={checking} disabled={checking || leaving} onPress={check} />
        <SecondaryButton label="Terminar sessão" icon={<LogOut size={20} color={colors.primary} />} loading={leaving} disabled={leaving || checking} onPress={logout} />
      </ScreenContainer>
    </View>
  );
}
