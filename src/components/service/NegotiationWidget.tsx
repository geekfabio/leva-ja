import { useState } from "react";
import { Pressable, View } from "react-native";
import type { Negotiation, NegotiationSide } from "@/types/domain";
import { AppText } from "@/components/core/AppText";
import { Card } from "@/components/core/Card";
import { PrimaryButton, SecondaryButton } from "@/components/core/Buttons";
import { NEGOTIATION_JUMPS_KZ, NEGOTIATION_STEP_KZ, clampNegotiation, negotiationBounds, type NegotiationRange } from "@/features/service/negotiation";
import { formatKz } from "@/utils/format";
import { colors, radius } from "@/theme/colors";

const otherSide: Record<NegotiationSide, string> = { client: "prestador", provider: "cliente" };

/** Botão de passo com texto ("+500"): maior que um ícone e legível sem contexto. */
function StepButton({ label, disabled, onPress }: { label: string; disabled: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label.replace("−", "menos ").replace("+", "mais ")} Kz`}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      hitSlop={6}
      style={({ pressed }) => ({
        flex: 1,
        height: 46,
        borderRadius: radius.md,
        alignItems: "center",
        justifyContent: "center",
        borderWidth: 1.5,
        borderColor: disabled ? colors.border : colors.primary,
        backgroundColor: disabled ? colors.white : pressed ? colors.primarySoft : colors.white,
      })}
    >
      <AppText variant="body" weight="bold" color={disabled ? colors.subtle : colors.primary}>
        {label}
      </AppText>
    </Pressable>
  );
}

type StepperProps = {
  /** Valor do serviço proposto (sem a taxa). */
  amount: number;
  fee: number;
  /** Valor do serviço estimado pela app ao pedir (sem a taxa), de referência para a diferença. */
  estimate: number;
  range: NegotiationRange;
  disabled: boolean;
  onStep: (direction: "up" | "down", step: number) => void;
};

/** Valor no centro e saltos de ±50 e ±500 Kz por baixo; mostra a diferença face à estimativa. */
export function PriceStepper({ amount, fee, estimate, range, disabled, onStep }: StepperProps) {
  const total = amount + fee;
  const delta = amount - estimate;
  const deltaText = delta === 0 ? "Igual à estimativa" : `${formatKz(Math.abs(delta))} ${delta > 0 ? "acima" : "abaixo"} da estimativa`;
  const canStep = (direction: "up" | "down", step: number) => !disabled && (direction === "up" ? amount + step <= range.max : amount - step >= range.min);

  return (
    <View style={{ gap: 12 }}>
      <View style={{ alignItems: "center", gap: 2 }}>
        <AppText variant="h1" accessibilityLabel={`Valor proposto: ${formatKz(total)}`} accessibilityLiveRegion="polite" style={{ fontSize: 34, lineHeight: 40 }}>
          {formatKz(total)}
        </AppText>
        <AppText variant="caption" color={delta === 0 ? colors.muted : delta > 0 ? colors.primary : colors.warning}>
          {deltaText}
        </AppText>
      </View>
      <View style={{ flexDirection: "row", gap: 8 }}>
        {[...NEGOTIATION_JUMPS_KZ].reverse().map((step) => (
          <StepButton key={`down-${step}`} label={`−${step}`} disabled={!canStep("down", step)} onPress={() => onStep("down", step)} />
        ))}
        {NEGOTIATION_JUMPS_KZ.map((step) => (
          <StepButton key={`up-${step}`} label={`+${step}`} disabled={!canStep("up", step)} onPress={() => onStep("up", step)} />
        ))}
      </View>
    </View>
  );
}

type WidgetProps = {
  negotiation: Negotiation;
  /** De quem é este widget: o próprio cliente ou o próprio prestador. */
  side: NegotiationSide;
  platformFee: number;
  /** Valor do serviço estimado pela app ao pedir (sem a taxa). */
  estimate: number;
  pending?: boolean;
  onAdjust: (direction: "up" | "down", step: number) => void;
  onAccept: () => void;
  onDecline: () => void;
};

/** Etiqueta de estado: verde quando a resposta é do utilizador, cinzento quando está à espera da outra parte. */
function TurnPill({ myTurn, waitingFor }: { myTurn: boolean; waitingFor: string }) {
  return (
    <View
      accessibilityRole="text"
      style={{ alignSelf: "flex-start", flexDirection: "row", alignItems: "center", gap: 6, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 4, backgroundColor: myTurn ? colors.primarySoft : colors.background }}
    >
      <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: myTurn ? colors.primary : colors.subtle }} />
      <AppText variant="tiny" weight="bold" color={myTurn ? colors.deep : colors.muted}>
        {myTurn ? "A tua vez de responder" : `À espera do ${waitingFor}`}
      </AppText>
    </View>
  );
}

/**
 * Proposta de preço recebida: primeiro o valor e a diferença face à estimativa, depois as acções.
 * Quem tem a vez responde (aceitar, ajustar em ±50/±500 Kz ou recusar); quem não tem espera e pode retirar.
 */
export function NegotiationWidget({ negotiation, side, platformFee, estimate, pending, onAdjust, onAccept, onDecline }: WidgetProps) {
  const myTurn = negotiation.by !== side;
  const range = { min: negotiation.minAmount, max: negotiation.maxAmount };
  const total = negotiation.amount + platformFee;
  const estimateTotal = estimate + platformFee;
  const delta = negotiation.amount - estimate;
  // Para o cliente, subir o preço é um custo; para o prestador, é um ganho.
  const higherIsWorse = side === "client";
  const deltaTone = delta === 0 ? "neutral" : (delta > 0) === higherIsWorse ? "warn" : "good";
  const deltaColors = { neutral: { bg: colors.background, fg: colors.muted }, warn: { bg: colors.warningSoft, fg: colors.warning }, good: { bg: colors.primarySoft, fg: colors.deep } }[deltaTone];
  const deltaLabel = delta === 0 ? "Igual à estimativa" : `${formatKz(Math.abs(delta))} ${delta > 0 ? "acima" : "abaixo"} da estimativa`;

  return (
    <Card style={{ gap: 16 }} accessibilityLabel={`Proposta de ${formatKz(total)}, ${myTurn ? "a tua vez de responder" : `à espera do ${otherSide[side]}`}`}>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
        <TurnPill myTurn={myTurn} waitingFor={otherSide[side]} />
        <AppText variant="tiny" color={colors.muted}>
          Limite {formatKz(range.min + platformFee)} – {formatKz(range.max + platformFee)}
        </AppText>
      </View>

      <View style={{ gap: 6 }}>
        <AppText variant="caption" color={colors.muted}>
          Preço proposto
        </AppText>
        <AppText variant="h1" accessibilityLiveRegion="polite" style={{ fontSize: 40, lineHeight: 46 }}>
          {formatKz(total)}
        </AppText>
        <View style={{ flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
          <View style={{ borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 4, backgroundColor: deltaColors.bg }}>
            <AppText variant="tiny" weight="bold" color={deltaColors.fg}>
              {deltaLabel}
            </AppText>
          </View>
          <AppText variant="tiny" color={colors.muted}>
            Estimativa {formatKz(estimateTotal)} · inclui taxa de {formatKz(platformFee)}
          </AppText>
        </View>
      </View>

      <View style={{ height: 1, backgroundColor: colors.border }} />

      <View style={{ gap: 10 }}>
        <AppText variant="label" weight="bold">
          {myTurn ? "Ajustar o valor" : `Valor em negociação com o ${otherSide[side]}`}
        </AppText>
        <PriceStepper amount={negotiation.amount} fee={platformFee} estimate={estimate} range={range} disabled={!myTurn || !!pending} onStep={onAdjust} />
        {myTurn ? (
          <AppText variant="tiny" color={colors.muted}>
            Cada ajuste envia uma contraproposta ao {otherSide[side]}.
          </AppText>
        ) : null}
      </View>

      {myTurn ? (
        <View style={{ flexDirection: "row", gap: 10 }}>
          <SecondaryButton style={{ flex: 1 }} label="Recusar" onPress={onDecline} disabled={pending} />
          <PrimaryButton style={{ flex: 1.6 }} label={`Aceitar ${formatKz(total)}`} onPress={onAccept} disabled={pending} loading={pending} />
        </View>
      ) : (
        <SecondaryButton label="Retirar proposta" onPress={onDecline} disabled={pending} />
      )}
    </Card>
  );
}

type ComposerProps = {
  /** Valor do serviço estimado (sem a taxa): ponto de partida da proposta. */
  estimate: number;
  platformFee: number;
  pending?: boolean;
  onSend: (amount: number) => void;
};

/** Prestador a propor o seu preço antes de o enviar; o valor só segue para o cliente ao confirmar. */
export function NegotiationComposer({ estimate, platformFee, pending, onSend }: ComposerProps) {
  const range = negotiationBounds(estimate);
  const [amount, setAmount] = useState(() => clampNegotiation(estimate, range));
  const step = (direction: "up" | "down", jump: number) =>
    setAmount((current) => clampNegotiation(current + (direction === "up" ? jump : -jump), range));

  return (
    <View style={{ gap: 16 }}>
      <AppText variant="caption" color={colors.muted}>
        Escolhe o valor que queres propor. O cliente pode aceitar, recusar ou contrapropor.
      </AppText>
      <PriceStepper amount={amount} fee={platformFee} estimate={estimate} range={range} disabled={!!pending} onStep={step} />
      <PrimaryButton
        label={`Enviar proposta de ${formatKz(amount + platformFee)}`}
        onPress={() => onSend(amount)}
        disabled={pending}
        loading={pending}
      />
      <AppText variant="tiny" color={colors.muted} align="center">
        Passo mínimo de {NEGOTIATION_STEP_KZ} Kz · limites de ±15% do valor estimado.
      </AppText>
    </View>
  );
}
