export const portalDoAtleta = (
  import.meta.env.PORTAL_URL ??
  import.meta.env.PUBLIC_URL ??
  'http://127.0.0.1:3000'
).replace(/\/$/, '');