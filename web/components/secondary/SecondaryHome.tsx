"use client";

import { useEffect, useState } from "react";
import { BookOpen, LibraryBig } from "lucide-react";
import type { StudentClassMembership } from "@/lib/data/student-classes";
import type { StudentHomeworkCard } from "@/lib/class-homework/types";
import { useStudentLiveSessions } from "@/lib/student-live/use-student-live-sessions";
import type { StudentClassLiveSession } from "@/lib/student-live/types";
import { StudentHome } from "@/components/student-hub/StudentHome";
import { StudentClassSelectorOverlay } from "@/components/student-hub/StudentClassSelectorOverlay";
import { useStudentDisplayName } from "@/lib/auth/use-student-display-name";
import { recordAppDiagnostic } from "@/lib/app-diagnostics/client";

type Props = {
  classMemberships?: StudentClassMembership[];
  liveSessions?: StudentClassLiveSession[];
  assignedHomework?: StudentHomeworkCard[];
};

/** Secondary home offers actual assigned work and voluntary links; no automatic daily session. */
export function SecondaryHome({classMemberships=[],liveSessions:initialLiveSessions=[],assignedHomework=[]}:Props){
  const liveSessions=useStudentLiveSessions(initialLiveSessions);
  const {displayName}=useStudentDisplayName();
  const [selectorOpen,setSelectorOpen]=useState(false);
  useEffect(()=>{
    recordAppDiagnostic("student","mark","secondary_hub_loaded",{classCount:classMemberships.length,homeworkCount:assignedHomework.length});
  },[assignedHomework.length,classMemberships.length]);
  return <>
    <StudentClassSelectorOverlay memberships={classMemberships} open={selectorOpen} onClose={()=>setSelectorOpen(false)}/>
    <StudentHome tone="secondary" displayName={displayName} memberships={classMemberships} assignments={assignedHomework} liveSessions={liveSessions}
      onOpenClassSelector={()=>setSelectorOpen(true)}
      explore={[
        {label:"Learn words",description:"Study useful vocabulary",image:"/teacher-resources/colours.webp",icon:LibraryBig,href:"/secondary/learn/words"},
        {label:"Practice",description:"Try a language activity",image:"/teacher-resources/school.webp",icon:BookOpen,href:"/secondary/learn"},
      ]}
      exploreNav={{label:"Explore",href:"/secondary/learn"}}
      profileActions={[{label:"My progress",href:"/secondary/progress"}]}
    />
  </>;
}
