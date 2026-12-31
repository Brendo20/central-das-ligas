import { lerEnv } from './ambiente.ts';

export const portalDoAtleta = (lerEnv('PORTAL_URL') || lerEnv('PUBLIC_URL') || 'http://127.0.0.1:3000').replace(
  /\/+$/,
  '',
);
