import type { Photo } from "@/types/domain";
import type { PickedImage } from "../device/DeviceCamera";

export type CaptureContext = "cargo" | "vehicle" | "delivery" | "document";

/** Fotografia escolhida mas ainda não enviada. `image` existe com a câmara/galeria reais. */
export type PickedPhoto = { photo: Photo; image?: PickedImage };

/** Fotografias (câmara, escolha e envio). Na fase mock devolve fotos de exemplo. */
export interface MediaRepository {
  /** Abre a câmara ou a galeria e devolve a foto escolhida, sem a enviar; `null` se cancelar. */
  pick(context: CaptureContext, index: number): Promise<PickedPhoto | null>;
  /** Envia a foto escolhida (só depois de o utilizador confirmar) e devolve a foto enviada. */
  send(picked: PickedPhoto, context: CaptureContext): Promise<Photo>;
  /** Escolhe e envia de seguida (uso interno, sem confirmação). */
  capture(context: CaptureContext, index: number): Promise<Photo | null>;
  /** Sequência de fotos de recolha que o prestador "regista". */
  pickupSet(): Promise<Photo[]>;
}
