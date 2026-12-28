import { expect,it } from "vitest";
import { assessmentReviewItems } from "./assessment-review-items";
import type { AssessmentPart } from "@/lib/assessment";
it("uses frozen choices and recorded answer correctness, leaving an unanswered item ungraded",()=>{
 const part:AssessmentPart={kind:"read_and_answer",id:"p",partNumber:1,title:"Morning",instructions:"Read",activity:{title:"Morning",instructions:"Read",passage:{text:"Mia eats breakfast."},shuffleOptions:false,questions:[{id:"q1",prompt:"What does Mia eat?",options:[{id:"a",text:"Breakfast"},{id:"b",text:"Lunch"}],correctOptionId:"a"},{id:"q2",prompt:"Which word?",options:[{id:"c",text:"Mia"},{id:"d",text:"Ben"}],correctOptionId:"c"}]}};
 const items=assessmentReviewItems(part,{q1:"b"}); expect(items[0]).toMatchObject({answer:"Lunch",expected:"Breakfast",correct:false});expect(items[1]).toMatchObject({answer:"No answer",expected:"Mia"});expect(items[1]?.correct).toBeUndefined();
});
