import { create } from "zustand";
import { isRepositoryError, repositories } from "@/data";
import type { ApplicationVehicleInput } from "@/data/repositories/ApplicationsRepository";
import type { ServiceKind } from "@/types/domain";
import { useSessionStore } from "@/stores/useSessionStore";

type Applicant = { name: string; email: string; phone: string; password: string };

type ApplicationState = {
  applicant: Applicant | null;
  serviceTypes: ServiceKind[];
  zoneIds: string[];
  vehicle: ApplicationVehicleInput | null;
  /** A conta de prestador já foi criada (candidatura registada). Evita duplicar numa nova tentativa. */
  created: boolean;
  /** Passo de documentos logo após a candidatura: só nesta sessão a app deixa ver o ecrã de envio. */
  documentsStep: boolean;
  submitting: boolean;
  lastError: string | null;
  setApplicant: (applicant: Applicant) => void;
  setCoverage: (serviceTypes: ServiceKind[], zoneIds: string[]) => void;
  setVehicle: (vehicle: ApplicationVehicleInput | null) => void;
  /** Cria a conta e a candidatura (uma vez) e entra como prestador. Fica por aprovar. */
  submit: () => Promise<boolean>;
  reset: () => void;
};

const initial = { applicant: null, serviceTypes: [], zoneIds: [], vehicle: null, created: false, documentsStep: false, submitting: false, lastError: null };

/** Rascunho da candidatura a prestador, entre os passos do formulário. */
export const useApplicationStore = create<ApplicationState>((set, get) => ({
  ...initial,
  setApplicant: (applicant) => set({ applicant }),
  setCoverage: (serviceTypes, zoneIds) => set({ serviceTypes, zoneIds }),
  setVehicle: (vehicle) => set({ vehicle }),
  submit: async () => {
    const { applicant, serviceTypes, zoneIds, vehicle, created } = get();
    if (!applicant) {
      set({ lastError: "Candidatura sem dados pessoais. Preenche o formulário novamente." });
      return false;
    }
    set({ submitting: true, lastError: null });
    try {
      if (!created) {
        await repositories().applications.submit({ ...applicant, serviceTypes, zoneIds, vehicle });
        set({ created: true });
      }
      const session = useSessionStore.getState();
      session.setRole("provider");
      await session.login(applicant.email, applicant.password);
      set({ submitting: false, documentsStep: true });
      return true;
    } catch (error) {
      set({ submitting: false, lastError: isRepositoryError(error) ? error.message : "Não foi possível enviar a candidatura." });
      return false;
    }
  },
  reset: () => set(initial),
}));
