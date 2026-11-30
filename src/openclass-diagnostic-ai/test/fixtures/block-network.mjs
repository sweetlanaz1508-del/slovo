// Preload: считает и блокирует любые попытки сетевого доступа. Итог печатается при выходе.
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
let attempts = 0;
const boom = (what) => () => { attempts++; throw new Error(`NETWORK BLOCKED: ${what}`); };
globalThis.fetch = boom('fetch');
const net = require('node:net'); net.Socket.prototype.connect = boom('net.Socket.connect'); net.connect = boom('net.connect');
const dns = require('node:dns'); dns.lookup = boom('dns.lookup'); dns.resolve = boom('dns.resolve');
const http = require('node:http'); http.request = boom('http.request'); http.get = boom('http.get');
const https = require('node:https'); https.request = boom('https.request'); https.get = boom('https.get');
process.on('exit', () => { console.log(`NET_ATTEMPTS=${attempts}`); });
if (process.env.NET_CANARY) { try { await fetch('https://example.invalid'); } catch {} }
