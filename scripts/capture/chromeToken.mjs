// Saves the tutorial account's brainlife token from a Chrome profile where you signed in to connects.brainlife.io
// the usual way (Google sign-in works there, unlike in a window run by a script).
//   npm run capture:chrome-token -- "<Chrome profile folder>" <account email>
// It reads only that profile's site storage, keeps only a brainlife token for that email, and saves it to
// ~/.config/brainlife/tutorial-jwt.
import { readdirSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { saveToken, tokenFile } from './token.mjs';

const JWT = /eyJ[A-Za-z0-9_-]{8,}\.eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]+/g;

// The newest unexpired brainlife token for `email` among raw storage files, or null.
export function pickToken(buffers, email) {
    let best = null;
    for (const buffer of buffers) {
        for (const token of buffer.toString('latin1').match(JWT) || []) {
            let payload;
            try {
                payload = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString('utf8'));
            } catch {
                continue;
            }
            if (!String(payload.iss || '').includes('brainlife.io')) continue;
            if (payload.profile?.email !== email || payload.exp * 1000 < Date.now()) continue;
            if (!best || payload.iat > best.iat) best = { token, iat: payload.iat };
        }
    }
    return best?.token ?? null;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
    const [profileDir, email] = process.argv.slice(2);
    if (!profileDir || !email) {
        console.error('usage: npm run capture:chrome-token -- "<Chrome profile folder>" <account email>');
        process.exit(2);
    }
    const dir = path.join(homedir(), 'Library/Application Support/Google/Chrome', profileDir, 'Local Storage/leveldb');
    const files = readdirSync(dir).filter((f) => /\.(log|ldb)$/.test(f));
    const token = pickToken(files.map((f) => readFileSync(path.join(dir, f))), email);
    if (!token) {
        console.error(`No brainlife sign-in for ${email} found in ${profileDir}. Sign in at connects.brainlife.io in that profile, then run this again.`);
        process.exit(1);
    }
    saveToken(token);
    console.log(`Saved the token for ${email} to ${tokenFile()}.`);
}
