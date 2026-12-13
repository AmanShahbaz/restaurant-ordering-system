// Central configuration read from Vite environment variables.
// By default the API and WebSocket are on the same address as the website
// (the Vite dev server and the web server in web-server/ pass them to the API).
// VITE_USE_MOCK=true runs the frontend alone with fake data in the browser.
const env = import.meta.env || {};

function defaultWsUrl() {
  if (typeof window === 'undefined') return '';
  const protocol = window.location.protocol === 'https:' ? 'wss' : 'ws';
  return `${protocol}://${window.location.host}/ws`;
}

export const USE_MOCK = env.VITE_USE_MOCK === 'true';
export const API_URL = env.VITE_API_URL || '';
export const WS_URL = env.VITE_WS_URL || defaultWsUrl();
export const SHOW_DEMO = USE_MOCK || Boolean(env.DEV) || env.VITE_SHOW_DEMO === 'true';

export const RESTAURANT_NAME = 'Spice Route';
export const CURRENCY = 'Rs';
export const SINCE_YEAR = 2026;

// Shown in the footer and on the Contact us page.
// EXAMPLE DETAILS – replace them with the restaurant's real ones.
export const CONTACT = {
  phone: '0300 1234567',
  whatsapp: '923001234567', // international format without + or spaces, for wa.me links
  instagram: 'spiceroute.pk',
  email: 'hello@spiceroute.pk',
  address: '12 Mall Road, Lahore, Pakistan',
  hours: '12:00 pm to 11:30 pm',
};
