import { chromium } from "playwright";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
const origin="http://127.0.0.1:4337";const fakeAuth="http://127.0.0.1:54329";
await fs.mkdir("../output/auth-qa",{recursive:true});
const b=await chromium.launch({executablePath:process.env.WKE_BROWSER_EXECUTABLE,headless:true});
const routes=[
 ["student","/login?portal=student","Welcome back"],
 ["primary","/primary/login","Welcome back"],
 ["secondary","/secondary/login","Welcome back"],
 ["teacher","/teacher/login?next=/teacher/classes","Welcome back, teacher"],
 ["signup","/teacher/signup","Start teaching"],
 ["parent","/parent/login","Welcome, parents"],
 ["reset","/teacher/reset-password","Set a new password"],
 ["invitation","/parent/invitations/"+"A".repeat(43),"Sign in to continue"]
];
for(const viewport of [{width:1440,height:900},{width:390,height:844},{width:320,height:700}]){
 const ctx=await b.newContext({viewport,hasTouch:viewport.width<700});
 const p=await ctx.newPage(), errors=[], traffic=[];
 p.on("pageerror",e=>errors.push(e.message));
 await p.route("**/*",async route=>{
  const req=route.request(),url=req.url();
  if(url.startsWith(fakeAuth)){traffic.push({url,method:req.method(),body:req.postData()});
    const headers={"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Headers":"*","Access-Control-Allow-Methods":"GET,POST,OPTIONS"};
    if(req.method()==="OPTIONS")return route.fulfill({status:204,headers});
    return route.fulfill({status:400,headers,contentType:"application/json",body:JSON.stringify({error:"invalid_grant",error_description:"Synthetic rejected"})});
  }
  if(url.startsWith(origin)&&url.includes("/api/auth/password-login")){
    traffic.push({url,method:req.method(),body:req.postData()});return route.fulfill({status:401,contentType:"application/json",body:JSON.stringify({ok:false,error:"Synthetic sign-in rejected"})});
  }
  if(url.startsWith(origin))return route.continue();
  return route.abort();
 });
 const noOverflow=async()=>{const d=await p.evaluate(()=>({w:innerWidth,scroll:document.documentElement.scrollWidth,inputs:[...document.querySelectorAll("input:not([type=hidden])")].filter(e=>e.getClientRects().length).map(e=>Math.round(e.getBoundingClientRect().right))}));assert.ok(d.scroll<=d.w+1&&d.inputs.every(x=>x<=d.w+1),JSON.stringify(d))};
 try{
 for(const [name,path,heading] of routes){
   await p.goto(origin+path,{waitUntil:"domcontentloaded",timeout:120000});await p.getByRole("heading",{name:heading,exact:true}).waitFor({timeout:90000});
   await noOverflow();
   if(name==="student"||name==="primary"||name==="secondary"){
      assert.equal(await p.getByRole("button",{name:"Create a student account"}).count(),0);
      await p.getByText("New student accounts are created with a teacher or parent.",{exact:false}).waitFor();
      if(name!=="student")assert.equal(await p.locator('[aria-current="page"]').filter({hasText:name==="primary"?"Primary":"Secondary"}).count(),1);
      assert.equal(await p.locator("#portal-pin").getAttribute("pattern"),"\\d{4,6}");
   }
   if(name==="teacher")assert.equal(new URL(p.url()).searchParams.get("next"),"/teacher/classes");
   if(name==="signup"){assert.equal(await p.getByLabel("Password",{exact:true}).getAttribute("minlength"),"10");assert.equal(await p.locator("#teacher-signup-school").getAttribute("required"),null);}
   if(name==="reset")await p.getByText("No active reset session.",{exact:false}).waitFor();
   await p.screenshot({path:"../output/auth-qa/"+name+"-"+viewport.width+".png",fullPage:false});
   console.log(viewport.width,name,"ok");
 }
 // Real rendered route interactions with synthetic rejection only.
 await p.goto(origin+"/login?portal=teacher&next=%2Fteacher%2Fclasses");await p.getByLabel("Email",{exact:true}).fill("teacher@example.invalid");await p.getByLabel("Password",{exact:true}).fill("syntheticPass123");await p.getByRole("button",{name:"Teacher sign in",exact:true}).click();await p.getByText("Synthetic sign-in rejected").waitFor();
 assert.ok(traffic.some(r=>r.url.includes("/api/auth/password-login")&&JSON.parse(r.body).expectedRole==="teacher"));
 await p.goto(origin+"/primary/login");await p.getByLabel("Username").fill("fixture_student");await p.getByLabel("Secret code").fill("12");await p.getByRole("button",{name:"Sign in",exact:true}).click();await p.getByText(/Secret code must be 4[-–]6 numbers\./).waitFor();
 await p.getByLabel("Secret code").fill("1234");await p.getByRole("button",{name:"Sign in",exact:true}).click();await p.getByText("Wrong username or secret code.").waitFor();
 await p.goto(origin+"/parent/login");await p.getByRole("button",{name:"VI",exact:true}).click();await p.getByRole("heading",{name:"Ch\u00e0o m\u1eebng ph\u1ee5 huynh"}).waitFor();await p.screenshot({path:"../output/auth-qa/parent-vi-"+viewport.width+".png"});await p.getByRole("button",{name:"EN",exact:true}).click();await p.getByRole("button",{name:"Create a parent account"}).click();await p.getByRole("heading",{name:"Create a parent account"}).waitFor();assert.equal(await p.getByLabel("Password",{exact:true}).getAttribute("minlength"),"8");await noOverflow();await p.screenshot({path:"../output/auth-qa/parent-create-"+viewport.width+".png"});
 assert.deepEqual(errors,[]);
 }catch(e){console.error("Failed",viewport,p.url(),(await p.locator("body").innerText()).slice(0,2000),errors);throw e}
 finally{await ctx.close();}
}
await b.close();
