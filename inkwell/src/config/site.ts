// Where the app is, for the addresses search engines and shared links need in full. Vercel
// sets this one itself, and it follows the domain when it changes.
const domain = process.env.VERCEL_PROJECT_PRODUCTION_URL;

export const SITE_URL = domain ? `https://${domain}` : "http://localhost:3000";
