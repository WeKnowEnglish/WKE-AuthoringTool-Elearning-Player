// Actual Primary/Secondary homework routes and components, synthetic auth/data/actions only.
import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";
const origin="http://127.0.0.1:"+(process.env.PORT||4528);
const expectVisible=async (locator)=>locator.waitFor({state:"visible",timeout:15000});
for(const [engineName,engine] of [["chromium",chromium],["webkit",webkit]]){
 const browser=await engine.launch({headless:true,executablePath:process.env[engineName === "chromium" ? "QA_CHROMIUM_EXECUTABLE" : "QA_WEBKIT_EXECUTABLE"]});
 try {
  for(const [portal,band] of [["primary","a1"],["secondary","a2"]]){
   const context=await browser.newContext({viewport:{width:engineName==="webkit"?390:1440,height:844},hasTouch:engineName==="webkit"});
   const page=await context.newPage();const errors=[];page.on("pageerror",error=>errors.push(error.message));
   const base=origin+"/"+portal+"/homework/";
   const open=async (id,student="synthetic-student")=>{await page.goto(base+id+"?band="+band+"&student="+student);await page.getByRole("button",{name:"Start homework",exact:true}).click();};
   const resume=async()=>{await page.reload();await page.getByRole("button",{name:"Start homework",exact:true}).click();};
   const textbox=()=>page.getByRole("textbox").first();
   const saveButton=()=>page.getByRole("button",{name:"Save & continue",exact:true});
   await open("collection");await textbox().fill("I read a book today.");
   await expectVisible(page.getByText("Draft kept on this device. Save draft to sync your work.",{exact:true}));
   await resume();assert.equal(await textbox().inputValue(),"I read a book today.");
   // A different authenticated learner using the same device cannot see this draft.
   await open("collection","another-student");assert.equal(await textbox().inputValue(),"");
   await open("collection");assert.equal(await textbox().inputValue(),"I read a book today.");
   await page.evaluate(()=>sessionStorage.setItem("fixture-fault","auth-save"));
   await saveButton().click();await expectVisible(page.getByRole("link",{name:"Sign in and return"}));await page.getByRole("link",{name:"Sign in and return"}).click();await expectVisible(page.getByRole("heading",{name:"Fixture sign-in required"}));
   await open("collection");assert.equal(await textbox().inputValue(),"I read a book today.");
   await page.evaluate(()=>sessionStorage.setItem("fixture-fault","reject-save"));
   await saveButton().click();await expectVisible(page.getByRole("button",{name:"Retry save",exact:true}));
   assert.equal(await textbox().inputValue(),"I read a book today.");
   await page.getByRole("button",{name:"Retry save",exact:true}).click();
   await expectVisible(page.getByRole("radio",{name:"Apple"}));
   await page.evaluate(()=>localStorage.removeItem("wke-homework-collection-draft-v1:collection:synthetic-student"));await resume();await expectVisible(page.getByRole("radio",{name:"Apple"}));
   await page.getByRole("radio",{name:"Apple"}).check();await resume();
   await expectVisible(page.getByRole("radio",{name:"Apple"}));assert.equal(await page.getByRole("radio",{name:"Apple"}).isChecked(),true);
   // Simulate another device's newer server revision; unrelated edits must survive.
   await page.evaluate(()=>{const key="wke-fixture-collection:synthetic-student:collection";const remote=JSON.parse(localStorage.getItem(key));remote.updatedAt=new Date(Date.now()+10000).toISOString();remote.content.parts["write-part"].answers.response="A newer sentence from another device.";remote.content.parts["choice-part"].answers.choice="book";localStorage.setItem(key,JSON.stringify(remote));});
   await page.getByRole("button",{name:"Submit homework",exact:true}).click();await expectVisible(page.getByRole("button",{name:"Reload to recover"}));
   await page.getByRole("button",{name:"Reload to recover"}).click();await page.getByRole("button",{name:"Start homework",exact:true}).click();
   await page.getByRole("button",{name:"Keep this device's answers"}).click();
   assert.equal(await page.getByRole("radio",{name:"Apple"}).isChecked(),true);
   await page.getByRole("button",{name:"Previous",exact:true}).click();
   await expectVisible(textbox());assert.equal(await textbox().inputValue(),"A newer sentence from another device.");
   await saveButton().click();await expectVisible(page.getByRole("radio",{name:"Apple"}));assert.equal(await page.getByRole("radio",{name:"Apple"}).isChecked(),true);
   // Server committed, but the response disappeared. An idempotent retry stays safe.
   await page.evaluate(()=>sessionStorage.setItem("fixture-fault","lost-submit"));
   await page.getByRole("button",{name:"Submit homework",exact:true}).click();
   await expectVisible(page.getByRole("button",{name:"Retry submission",exact:true}));
   await page.getByRole("button",{name:"Retry submission",exact:true}).click();await expectVisible(page.getByText("Homework submitted",{exact:true}));
   assert.equal(await page.evaluate(()=>localStorage.getItem("wke-fixture-collection:synthetic-student:collection:commits")),"1");
   assert.equal(await page.evaluate(()=>localStorage.getItem("wke-homework-collection-draft-v1:collection:synthetic-student")),null);
   await page.getByRole("button",{name:"Review activities"}).click();assert.equal(await page.getByRole("radio",{name:"Apple"}).isDisabled(),true);
   // Writing: clear a previously synced draft; reload cannot restore the erased text.
   await open("writing");const writing=page.getByRole("textbox",{name:"Your writing"});
   await writing.fill("This is my writing.");await page.getByRole("button",{name:"Save draft",exact:true}).click();await expectVisible(page.getByText("Draft saved.",{exact:true}));
   await writing.fill("");await resume();assert.equal(await writing.inputValue(),"");
   await page.evaluate(()=>sessionStorage.setItem("fixture-fault","reject-save"));
   await page.getByRole("button",{name:"Save draft",exact:true}).click();await expectVisible(page.getByRole("button",{name:"Retry save",exact:true}));
   await page.getByRole("button",{name:"Retry save",exact:true}).click();await expectVisible(page.getByText("Draft saved.",{exact:true}));
   assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem("wke-fixture-writing")).text),"");
   await writing.fill("A new local sentence.");
   await page.evaluate(()=>{const key="wke-fixture-writing";const remote=JSON.parse(localStorage.getItem(key));remote.updatedAt=new Date(Date.now()+10000).toISOString();remote.text="A newer saved sentence.";localStorage.setItem(key,JSON.stringify(remote));});
   await page.getByRole("button",{name:"Save draft",exact:true}).click();await expectVisible(page.getByRole("button",{name:"Reload to recover"}));
   await page.getByRole("button",{name:"Reload to recover"}).click();await page.getByRole("button",{name:"Start homework",exact:true}).click();await page.getByRole("button",{name:"Keep this device\'s writing"}).click();assert.equal(await writing.inputValue(),"A new local sentence.");
   await page.getByRole("button",{name:"Save draft",exact:true}).click();await expectVisible(page.getByText("Draft saved.",{exact:true}));
   // Storage denied: no false "kept" message.
   await page.addInitScript(()=>{const set=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k.startsWith("wke-homework-collection-draft-v1"))throw new Error("Synthetic quota limit");return set.call(this,k,v);};});
   await open("collection","storage-denied-student");await textbox().fill("Still editing.");
   await expectVisible(page.getByText("This device cannot keep a backup. Save your draft before leaving.",{exact:true}));
   assert.equal(await page.getByText("Draft kept on this device. Save draft to sync your work.",{exact:true}).count(),0);
   assert.equal(errors.length,0,errors.join("\n"));
   console.log(engineName+" "+portal+": unsaved reload, account isolation, session recovery, failed save/retry, server/device activity resume, collection and writing conflict recovery, lost submission response (one commit), immutable review, cleared writing recovery, quota warning.");
   await context.close();
  }
 }finally{await browser.close();}
}
