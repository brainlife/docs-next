// The token of the brainlife account used for tutorial captures. It is a separate account made for tutorials, so
// screens show what a new learner sees and nothing from anyone's own projects. Never committed.
import { chmodSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';

export function tokenFile() {
    return process.env.BL_CAPTURE_JWT || path.join(homedir(), '.config/brainlife/tutorial-jwt');
}

export function readToken() {
    let token;
    try {
        token = readFileSync(tokenFile(), 'utf8').trim();
    } catch {
        throw new Error(`no tutorial account token at ${tokenFile()}: run npm run capture:login`);
    }
    const payload = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString('utf8'));
    if (payload.exp * 1000 < Date.now() + 10 * 60 * 1000) {
        throw new Error('the tutorial account token expires within 10 minutes: run npm run capture:login');
    }
    return { token, profile: payload.profile || {}, sub: String(payload.sub) };
}

export function saveToken(token) {
    mkdirSync(path.dirname(tokenFile()), { recursive: true });
    writeFileSync(tokenFile(), `${token}\n`, { mode: 0o600 });
    chmodSync(tokenFile(), 0o600);
}
