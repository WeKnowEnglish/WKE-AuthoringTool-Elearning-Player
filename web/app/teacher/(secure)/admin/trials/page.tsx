import { notFound } from "next/navigation";
import { requireTrialHost } from "@/lib/trial-classroom/server";
import { TrialAdmin } from "@/components/trial-classroom/TrialAdmin";
export const dynamic="force-dynamic";
export const metadata={title:"Private family trials",robots:{index:false,follow:false}};
export default async function TrialAdminPage(){
  try{await requireTrialHost();}catch{notFound();}
  return <TrialAdmin/>;
}
