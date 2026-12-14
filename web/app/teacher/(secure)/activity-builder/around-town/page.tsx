import data from "@/content/digital-packs/around-town-v1.json";
import { TeacherCommunicationPack } from "@/components/digital-packs/CommunicationPackPages";
import { COMMUNICATION_PACKS } from "@/lib/digital-packs/communication-catalog";
import type { DigitalPack } from "@/lib/digital-packs/types";

const entry = COMMUNICATION_PACKS.town;

export default function PackPage() {
  return <TeacherCommunicationPack entry={entry} pack={data as DigitalPack} />;
}
