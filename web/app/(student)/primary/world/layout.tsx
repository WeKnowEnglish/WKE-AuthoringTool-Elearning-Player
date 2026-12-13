import { redirect } from "next/navigation";
import {
  isStudentWorldEnabled,
  STUDENT_WORLD_HOME_PATH,
} from "@/lib/world/student-world-access";

/** Hides the unfinished 3D world from student accounts when the flag is off. */
export default function PrimaryWorldLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  if (!isStudentWorldEnabled()) {
    redirect(STUDENT_WORLD_HOME_PATH);
  }
  return children;
}
