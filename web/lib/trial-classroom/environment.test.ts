import {expect,it} from 'vitest';
import {trustedTrialEnvironment} from './environment';
it('requires explicit trusted configuration, not request headers or a public fallback',()=>{
 expect(trustedTrialEnvironment({NATIVE_TRIAL_ENVIRONMENT:'preview',APP_ORIGIN:'https://preview.weknowenglish.online'})).toBe('preview');
 expect(trustedTrialEnvironment({NATIVE_TRIAL_ENVIRONMENT:'preview',APP_ORIGIN:'https://weknowenglish.online'})).toBeNull();
 expect(trustedTrialEnvironment({NATIVE_TRIAL_ENVIRONMENT:'production',APP_ORIGIN:'https://preview.weknowenglish.online'})).toBeNull();
 expect(trustedTrialEnvironment({NATIVE_TRIAL_ENVIRONMENT:'preview',NEXT_PUBLIC_APP_ORIGIN:'https://preview.weknowenglish.online'})).toBeNull();
 expect(trustedTrialEnvironment({NATIVE_TRIAL_ENVIRONMENT:'local',APP_ORIGIN:'http://127.0.0.1:3000',NODE_ENV:'production'})).toBeNull();
 expect(trustedTrialEnvironment({NATIVE_TRIAL_ENVIRONMENT:'local',APP_ORIGIN:'http://127.0.0.1:3000',NODE_ENV:'test'})).toBe('local');
});
