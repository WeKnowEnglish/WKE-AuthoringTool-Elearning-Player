import data from "@/content/digital-packs/where-does-my-stuff-come-from-v1.json";
import { PublicCommunicationPack, communicationPackMetadata } from "@/components/digital-packs/CommunicationPackPages";
import { COMMUNICATION_PACKS } from "@/lib/digital-packs/communication-catalog";
import type { DigitalPack } from "@/lib/digital-packs/types";

const entry = COMMUNICATION_PACKS.materials;
export const metadata = communicationPackMetadata(entry);

export default function PackPage() {
  return <PublicCommunicationPack entry={entry} pack={data as DigitalPack} />;
}
