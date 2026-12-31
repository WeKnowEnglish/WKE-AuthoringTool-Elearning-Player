import "server-only";
export type TrialEnvironment = "preview" | "production" | "local";
export function trustedTrialEnvironment(settings: Record<string,string|undefined> = process.env): TrialEnvironment | null {
 const scope=settings.NATIVE_TRIAL_ENVIRONMENT, origin=settings.APP_ORIGIN?.trim();
 if(scope==="preview" && origin==="https://preview.weknowenglish.online")return scope;
 if(scope==="production" && origin==="https://weknowenglish.online")return scope;
 if(scope==="local" && settings.NODE_ENV!=="production" && /^http:\/\/127\.0\.0\.1:[0-9]{1,5}$/.test(origin??""))return scope;
 return null;
}
export function requireTrialEnvironment(): TrialEnvironment {
 const environment=trustedTrialEnvironment();
 if(!environment)throw new Error("Private trial environment unavailable");
 return environment;
}
