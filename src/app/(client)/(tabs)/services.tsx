import { View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { AppText, BrandLogo, ScreenContainer, ServiceCatalogCard, Appear } from "@/components/kit";
import { serviceCatalog } from "@/features/booking/catalog";
import { startBooking } from "@/features/booking/useBookingFlow";
import { colors } from "@/theme/colors";

/** 12 · Categoria de serviço: o formulário seguinte depende da escolha. */
export default function ServicesScreen() {
  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <SafeAreaView edges={["top"]} style={{ backgroundColor: colors.primary }}>
        <View style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: 20, paddingVertical: 12 }}>
          <View style={{ flex: 1 }}>
            <BrandLogo inverse size="sm" tagline="Transporta o que precisas" />
          </View>
        </View>
      </SafeAreaView>
      <ScreenContainer edges={[]} gap={14} contentStyle={{ paddingTop: 24 }}>
        <AppText variant="display" accessibilityRole="header" style={{ marginBottom: 10 }}>
          O que precisas{"\n"}transportar?
        </AppText>
        {serviceCatalog.map((service, i) => (
          <Appear key={service.title} index={i}>
            <ServiceCatalogCard service={service} onPress={() => startBooking(service.kind, service.variant)} />
          </Appear>
        ))}
      </ScreenContainer>
    </View>
  );
}
