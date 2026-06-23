// Plugin signing tool for Lab 4
// Usage: node sign-plugin.mjs <plugin.js> [--key <secret>]
// Signs a compiled plugin JS file with HMAC-SHA256 signature

import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

const SECRET_KEY = 'ksenia-dmitrievna-❤️';

function signPlugin(filePath, secret) {
  const content = fs.readFileSync(filePath, 'utf-8');

  // Remove existing signature if present
  const cleanContent = content.replace(/\/\*\s*SIGNATURE:\s*\{[\s\S]*?\}\s*\*\/\s*/, '').trim();

  // Extract plugin name from filename
  const baseName = path.basename(filePath, '.js');
  const timestamp = Date.now();

  // Compute HMAC-SHA256 signature
  const data = cleanContent + timestamp.toString();
  const hmac = crypto.createHmac('sha256', secret);
  hmac.update(data);
  const signature = hmac.digest('hex');

  // Build signature header
  const header = `/* SIGNATURE:${JSON.stringify({
    name: baseName,
    timestamp: timestamp,
    hash: signature
  })} */`;

  // Write signed file
  const signedContent = header + '\n' + cleanContent;
  fs.writeFileSync(filePath, signedContent, 'utf-8');

  console.log(`Signed: ${filePath}`);
  console.log(`  Plugin:   ${baseName}`);
  console.log(`  Time:     ${new Date(timestamp).toISOString()}`);
  console.log(`  Expires:  ${new Date(timestamp + 365 * 24 * 60 * 60 * 1000).toISOString()}`);
  console.log(`  Hash:     ${signature}`);
}

// Parse args
const args = process.argv.slice(2);
let secret = SECRET_KEY;

const files = [];
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--key' && i + 1 < args.length) {
    secret = args[++i];
  } else {
    files.push(args[i]);
  }
}

if (files.length === 0) {
  console.log('Usage: node sign-plugin.mjs <plugin.js> [--key <secret>]');
  process.exit(1);
}

for (const file of files) {
  if (!fs.existsSync(file)) {
    console.error(`File not found: ${file}`);
    continue;
  }
  signPlugin(file, secret);
}
