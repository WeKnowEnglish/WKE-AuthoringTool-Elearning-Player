import {chromium} from "playwright";
import assert from "node:assert/strict";
const origin="http://127.0.0.1:"+(process.env.PORT||4333);
const b=await chromium.launch({...(process.env.WKE_BROWSER_EXECUTABLE?{executablePath:process.env.WKE_BROWSER_EXECUTABLE}:{}),headless:true});
for(const width of [320,390,1440]) {
 const p=await b.newPage({viewport:{width,height:844},hasTouch:width<700});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto(origin+"/teacher/classes/synthetic-class?role=plus&course=1&tab=lesson");
 await p.getByRole("region",{name:"Course sequence"}).waitFor();
 await p.getByRole("region",{name:"Upcoming meeting"}).waitFor();
 await p.getByText("Suggested from the course order, not assigned to a meeting.").waitFor();
 await p.screenshot({path:"../output/teacher-workspace-qa/course-plan-"+width+".png"});
 if(width<700){await p.getByRole("region",{name:"Course sequence"}).locator("summary").first().scrollIntoViewIfNeeded();await p.screenshot({path:"../output/teacher-workspace-qa/course-units-"+width+".png"});}
 const dims=async()=>p.evaluate(()=>({viewport:innerWidth,root:document.documentElement.scrollWidth,owners:[...document.querySelectorAll("[data-teacher-content],[data-teacher-workspace-scroll]")].map(e=>[e.clientWidth,e.scrollWidth])}));
 const check=async()=>{let d=await dims();assert.ok(d.root<=d.viewport+1&&d.owners.every(([a,b])=>b<=a+1),JSON.stringify(d))};
 await check();
 const prepare=p.getByRole("button",{name:"Prepare lesson",exact:true}).first();assert.ok((await prepare.boundingBox()).height>=44);
 await prepare.click();await p.waitForURL(/lessonId=imported-map-lesson-b/);
 await p.getByRole("region",{name:"Lesson materials"}).waitFor();
 assert.equal((await p.evaluate(()=>window.__fixtureCalls)).filter(c=>c.method==="IMPORT").length,1);
 await p.getByRole("button",{name:"Add existing material"}).click();
 await p.getByRole("button",{name:/Market picture quiz/}).click();
 await p.getByText("Market picture quiz",{exact:true}).waitFor();
 await p.getByRole("region",{name:"Lesson materials"}).scrollIntoViewIfNeeded();
 await p.screenshot({path:"../output/teacher-workspace-qa/course-lesson-material-"+width+".png"});
 await p.goBack();await p.getByRole("region",{name:"Course sequence"}).waitFor();
 await p.goForward();await p.getByText("Market picture quiz",{exact:true}).waitFor();
 await check();assert.deepEqual(errors,[]);
 console.log(width,"course sequencing, actual inline-import UI, attach saved material, Back/Forward draft preservation and no overflow");
 await p.close();
}
for(const role of ["beta","light","admin"]){const p=await b.newPage({viewport:{width:390,height:844}});await p.goto(origin+"/teacher/classes/synthetic-class?role="+role+"&course=1&tab=lesson");await p.getByRole("region",{name:"Course sequence"}).waitFor();assert.equal(await p.getByRole("region",{name:"Upcoming meeting"}).count(),role==="beta"?0:1);await p.close();}
await b.close();
