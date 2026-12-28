import type { ServiceKind, VehicleClass } from "@/types/domain";

export type ApplicationVehicleInput = {
  brand: string;
  model: string;
  plate: string;
  color: string;
  class: VehicleClass;
  categoryLabel: string;
  capacityKg?: number | null;
  year?: number;
};

export type ApplicationInput = {
  name: string;
  email: string;
  phone: string;
  /** Palavra-passe da conta de prestador, criada já com a candidatura. */
  password: string;
  serviceTypes: ServiceKind[];
  zoneIds: string[];
  vehicle?: ApplicationVehicleInput | null;
};

/** Candidatura a prestador, antes de haver conta (POST /applications, público). */
export interface ApplicationsRepository {
  /** Cria a candidatura e a conta de prestador (fica por aprovar). Um administrador revê-a no painel. */
  submit(input: ApplicationInput): Promise<{ status: string }>;
}
