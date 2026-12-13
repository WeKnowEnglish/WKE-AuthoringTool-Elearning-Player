import data from "@/content/digital-packs/clothes-for-the-weather-v1.json";
import { PublicCommunicationPack, communicationPackMetadata } from "@/components/digital-packs/CommunicationPackPages";
import { COMMUNICATION_PACKS } from "@/lib/digital-packs/communication-catalog";
import type { DigitalPack } from "@/lib/digital-packs/types";

const entry = COMMUNICATION_PACKS.clothes;
export const metadata = communicationPackMetadata(entry);
export default function PackPage() {
  return <PublicCommunicationPack entry={entry} pack={data as DigitalPack} />;
}
