import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";
const origin="http://127.0.0.1:"+(process.env.PORT||4528);
const completePicture=async(page)=>{
 const texts=["The visitors saw a very snowy mountain.","The man found a very messy garage.","The child and grandfather watched the television together.","The girls all made beautiful models together."];
 const fields=page.getByRole("textbox",{name:"Your complete sentence"});
 assert.equal(await fields.count(),texts.length);
 for(let i=0;i<texts.length;i++)await fields.nth(i).fill(texts[i]);
 await page.getByRole("button",{name:"Check my writing"}).click();
 await page.getByRole("button",{name:"Send for teacher review"}).click();
 await page.getByRole("button",{name:"Done",exact:true}).click();
};
for(const [name,engine] of [["chromium",chromium],["webkit",webkit]]){
 const browser=await engine.launch({headless:true,executablePath:process.env[name === "chromium" ? "QA_CHROMIUM_EXECUTABLE" : "QA_WEBKIT_EXECUTABLE"]});
 const context=await browser.newContext({viewport:{width:name==="chromium"?1440:390,height:844},hasTouch:name==="webkit"});
 try{
  const page=await context.newPage();const errors=[];page.on("pageerror",e=>errors.push(e.message));
  const open=async(id,student="synthetic-student")=>{await page.goto(origin+"/primary/homework/"+id+"?band=a1&student="+student);await page.getByRole("button",{name:"Start homework",exact:true}).click()};
  const resume=async()=>{await page.reload();await page.getByRole("button",{name:"Start homework",exact:true}).click()};
  await open("template-writing");
  const picture=page.getByRole("textbox",{name:"Your complete sentence"}).first();
  await picture.waitFor();
  await page.evaluate(()=>localStorage.setItem("wke-pilot-homework-template-one:v3:template-writing",JSON.stringify({activeSectionId:"question-writing",doneSectionIds:["picture-cloze","picture-writing","question-writing"]})));
  await picture.fill("Unsaved sentence for this learner.");
  await resume();assert.equal(await picture.inputValue(),"Unsaved sentence for this learner.");
  await open("template-writing","another-student");
  await page.getByRole("button",{name:/Write from a picture/}).waitFor();
  assert.equal(await page.getByRole("button",{name:/Write from a picture/}).isDisabled(),true);
  assert.equal(await picture.count(),0);
  await open("template-writing");assert.equal(await picture.inputValue(),"Unsaved sentence for this learner.");
  await completePicture(page);
  const question=page.getByRole("textbox",{name:"Write the complete question"}).first();
  await question.waitFor();await question.fill("Have you ever swum");
  await resume();assert.equal(await question.inputValue(),"Have you ever swum");
  await page.getByRole("button",{name:/Write from a picture/}).click();
  await picture.waitFor();assert.equal(await picture.inputValue(),"The visitors saw a very snowy mountain.");
  await page.getByRole("button",{name:/Write the questions/}).click();
  await question.waitFor();assert.equal(await question.inputValue(),"Have you ever swum");
  await open("mixed");
  await picture.fill("Mixed track local answer.");
  await page.getByRole("button",{name:"Activity 2: Write about your day"}).click();
  const free=page.getByRole("textbox",{name:/What did you do today/});
  await free.fill("I read a book.");
  await page.getByRole("button",{name:"Submit homework",exact:true}).click();
  await page.getByText("Save this activity before submitting: Picture writing",{exact:true}).waitFor();
  assert.equal(await page.evaluate(()=>window.__fixtureActions.filter(x=>x.name==="saveHomeworkCollectionAttempt"&&x.args[0].submit).length),0);
  await page.getByRole("button",{name:"Activity 1: Picture writing"}).click();
  await picture.waitFor();assert.equal(await picture.inputValue(),"Mixed track local answer.");
  await completePicture(page);
  await page.getByText("Part saved.",{exact:true}).waitFor();
  await page.getByRole("button",{name:"Save & continue",exact:true}).click();
  await free.waitFor();assert.equal(await free.inputValue(),"I read a book.");
  await page.getByRole("button",{name:"Submit homework",exact:true}).click();
  await page.getByText("Homework submitted",{exact:true}).waitFor();
  assert.equal(await page.evaluate(()=>window.__fixtureActions.filter(x=>x.name==="saveHomeworkCollectionAttempt"&&x.args[0].submit).length),1);
  assert.equal(errors.length,0,errors.join("\n"));
  console.log(name+": Primary standalone template authoritative cursor/account scope, picture/question draft reload, server snapshot re-open, mixed track unsaved part guard, recovered writing and one final submission.");
 }finally{await context.close();await browser.close();}
}
