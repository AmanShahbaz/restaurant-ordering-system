// Single entry point for data access. Pages import { api } from here.
// Switching from mock data to the real backend only needs VITE_API_URL.
import { USE_MOCK } from '../config.js';
import { mockApi } from './mockApi.js';
import { httpApi } from './httpApi.js';

export const api = USE_MOCK ? mockApi : httpApi;
