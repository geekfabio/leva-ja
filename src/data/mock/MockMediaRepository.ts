import type { Photo } from "@/types/domain";
import { cargoPhotos, deliveryPhotos } from "@/mocks/photos";
import type { CaptureContext, MediaRepository, PickedPhoto } from "../repositories/MediaRepository";
import { simulate } from "./runtime";

const vehiclePhotos: Photo[] = [{ id: "tow-1", asset: "hilux-street", caption: "Viatura parada na estrada" }];

/** Câmara simulada: devolve, por ordem, fotos de exemplo empacotadas na app. */
export class MockMediaRepository implements MediaRepository {
  private sample(context: CaptureContext, index: number): Photo {
    const pool = context === "delivery" ? deliveryPhotos : context === "vehicle" ? [...vehiclePhotos, ...cargoPhotos] : cargoPhotos;
    const source = pool[index % pool.length]!;
    return { ...source, id: `${source.id}-${Date.now()}-${index}` };
  }

  pick(context: CaptureContext, index: number) {
    return simulate<PickedPhoto | null>(() => ({ photo: this.sample(context, index) }), 0);
  }

  send(picked: PickedPhoto) {
    return simulate(() => picked.photo, 300);
  }

  capture(context: CaptureContext, index: number) {
    return simulate(() => this.sample(context, index), 0);
  }

  pickupSet() {
    return simulate(() => cargoPhotos.map((p) => ({ ...p })));
  }
}
