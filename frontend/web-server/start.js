// Starts the frontend web server (used in the Docker image).
//   PORT     port to listen on (default 8080)
//   API_URL  address of the API container (default http://api:4000)
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createWebServer } from './server.js';

const port = Number(process.env.PORT) || 8080;
const apiUrl = process.env.API_URL || 'http://api:4000';
const distDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist');

const server = createWebServer({ distDir, apiUrl });
server.listen(port, () => console.log(`Website on port ${port}, passing /api and /ws to ${apiUrl}`));

const stop = () => server.close(() => process.exit(0));
process.on('SIGTERM', stop);
process.on('SIGINT', stop);
