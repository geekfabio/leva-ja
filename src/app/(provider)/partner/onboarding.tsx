import { useCallback, useEffect, useState } from "react";
import { View } from "react-native";
import { Camera, CheckCircle2, Clock, FileUp } from "lucide-react-native";
import { AppText, Card, PrimaryButton, ScreenContainer, SecondaryButton } from "@/components/kit";
import { ProviderHeader } from "@/components/partner/ProviderHeader";
import { isRepositoryError, repositories } from "@/data";
import type { DocumentSubmission } from "@/data/repositories/ProviderRepository";
import { enterApp } from "@/features/navigation";
import { useApplicationStore } from "@/stores/useApplicationStore";
import { useSessionStore } from "@/stores/useSessionStore";
import { toast } from "@/lib/toast";
import type { DocumentState, ProviderDocument } from "@/types/domain";
import { colors } from "@/theme/colors";

const REQUIRED: { kind: ProviderDocument["icon"]; title: string }[] = [
  { kind: "license", title: "Carta de condução" },
  { kind: "id", title: "Bilhete de identidade" },
  { kind: "vehicle", title: "Livrete da viatura" },
  { kind: "insurance", title: "Seguro da viatura" },
];

const stateLabel: Record<DocumentState, string> = {
  verified: "Verificado",
  pending: "Em análise",
  expired: "Expirado",
  needs_update: "Por actualizar",
};

/** Documentos e fotos da viatura depois da candidatura. A conta fica por aprovar até um administrador validar. */
export default function OnboardingScreen() {
  const providerId = useSessionStore((s) => s.providerId);
  const [documents, setDocuments] = useState<ProviderDocument[]>([]);
  const [busy, setBusy] = useState<string | null>(null);

  const reload = useCallback(async () => {
    if (!providerId) return;
    try {
      setDocuments((await repositories().providers.getState(providerId)).documents);
    } catch (error) {
      toast.error(isRepositoryError(error) ? error.message : "Não foi possível carregar os documentos.");
    }
  }, [providerId]);

  useEffect(() => {
    reload();
  }, [reload]);

  if (!providerId) return null;

  const upload = async (key: string, context: "document" | "vehicle", submission: (fileUrl: string) => { id: string } & DocumentSubmission) => {
    setBusy(key);
    try {
      const photo = await repositories().media.capture(context, 0);
      if (!photo) return;
      const { id, ...input } = submission(photo.asset);
      await repositories().providers.submitDocument(providerId, id, input);
      toast.success({ title: "Enviado", message: "Fica em análise por um administrador." });
      await reload();
    } catch (error) {
      toast.error(isRepositoryError(error) ? error.message : "Não foi possível enviar o ficheiro.");
    } finally {
      setBusy(null);
    }
  };

  const requiredDocs = REQUIRED.map((item) => ({ ...item, doc: documents.find((d) => d.id === `${providerId}-${item.kind}`) }));
  const extraPhotos = documents.filter((d) => d.icon === "vehicle" && d.id !== `${providerId}-vehicle`).length;

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ProviderHeader title="Documentos" back={false} />
      <ScreenContainer
        edges={[]}
        gap={12}
        contentStyle={{ paddingTop: 16 }}
        footer={
          <PrimaryButton
            label="Concluir"
            onPress={() => {
              // Termina o passo de candidatura: apaga o rascunho (inclui a palavra-passe) e segue para a espera de aprovação.
              useApplicationStore.getState().reset();
              enterApp("provider");
            }}
          />
        }
      >
        <AppText variant="h1" accessibilityRole="header">
          Falta pouco
        </AppText>
        <AppText variant="body" color={colors.muted}>
          Envia os documentos e as fotos da viatura. A tua conta fica por aprovar até um administrador validar tudo; só depois recebes pedidos.
        </AppText>

        {requiredDocs.map(({ kind, title, doc }) => {
          const sent = !!doc;
          return (
            <Card key={kind} style={{ gap: 10 }}>
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
                <AppText variant="body" weight="semibold">
                  {title}
                </AppText>
                {doc?.state === "verified" ? (
                  <CheckCircle2 size={20} color={colors.primary} />
                ) : sent ? (
                  <Clock size={20} color={colors.muted} />
                ) : null}
              </View>
              <AppText variant="caption" color={colors.muted}>
                {doc ? stateLabel[doc.state] : "Por enviar"}
              </AppText>
              <SecondaryButton
                label={sent ? "Substituir ficheiro" : "Enviar ficheiro"}
                icon={<FileUp size={20} color={colors.primary} />}
                loading={busy === kind}
                disabled={busy !== null && busy !== kind}
                onPress={() => upload(kind, "document", (fileUrl) => ({ id: `${providerId}-${kind}`, title, kind, fileUrl }))}
              />
            </Card>
          );
        })}

        <Card style={{ gap: 10 }}>
          <AppText variant="body" weight="semibold">
            Fotos da viatura
          </AppText>
          <AppText variant="caption" color={colors.muted}>
            {extraPhotos ? `${extraPhotos} ${extraPhotos === 1 ? "fotografia enviada" : "fotografias enviadas"}` : "Ainda não enviaste fotografias."}
          </AppText>
          <SecondaryButton
            label="Adicionar fotografia"
            icon={<Camera size={20} color={colors.primary} />}
            loading={busy === "photo"}
            disabled={busy !== null && busy !== "photo"}
            onPress={() =>
              upload("photo", "vehicle", (fileUrl) => ({
                id: `${providerId}-photo-${Date.now()}`,
                title: `Foto da viatura ${extraPhotos + 1}`,
                kind: "vehicle",
                fileUrl,
              }))
            }
          />
        </Card>
      </ScreenContainer>
    </View>
  );
}
