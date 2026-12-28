import {expect,it} from "vitest";
import {POST} from "@/app/api/virtual-classroom/[sessionId]/document/route";
it.each(["waiting","active","collected","revision","ended"])("retires old document launch without changing any %s round",async phase=>{expect((await POST(new Request("https://fixture.test",{method:"POST",body:JSON.stringify({phase})}))).status).toBe(410)});
