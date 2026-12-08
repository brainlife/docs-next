import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pickToken } from '../scripts/capture/chromeToken.mjs';

const jwt = (payload) =>
    ['eyJhbGciOiJSUzI1NiJ9', Buffer.from(JSON.stringify(payload)).toString('base64url'), 'c2ln'].join('.');
const now = Date.now() / 1000;

test('picks the newest unexpired brainlife token for the email', () => {
    const old = jwt({ iss: 'https://brainlife.io/auth', iat: now - 100, exp: now + 3600, profile: { email: 'a@x.org' } });
    const fresh = jwt({ iss: 'https://brainlife.io/auth', iat: now - 10, exp: now + 3600, profile: { email: 'a@x.org' } });
    const other = jwt({ iss: 'https://brainlife.io/auth', iat: now, exp: now + 3600, profile: { email: 'b@x.org' } });
    const raw = Buffer.from(`junk\u0001${old}\u0000more${other}\u0001${fresh}\u0000tail`, 'latin1');
    assert.equal(pickToken([raw], 'a@x.org'), fresh);
});

test('expired tokens and other issuers are ignored', () => {
    const expired = jwt({ iss: 'https://brainlife.io/auth', iat: now - 9000, exp: now - 10, profile: { email: 'a@x.org' } });
    const foreign = jwt({ iss: 'https://example.org', iat: now, exp: now + 3600, profile: { email: 'a@x.org' } });
    assert.equal(pickToken([Buffer.from(`${expired} ${foreign}`, 'latin1')], 'a@x.org'), null);
});
