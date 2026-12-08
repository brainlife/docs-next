import { test } from 'node:test';
import assert from 'node:assert/strict';
import { homedir } from 'node:os';
import { tokenFile } from '../scripts/capture/token.mjs';

test('captures use the tutorial account token, not the personal one', () => {
    delete process.env.BL_CAPTURE_JWT;
    assert.equal(tokenFile(), `${homedir()}/.config/brainlife/tutorial-jwt`);
});

test('the token file can be overridden', () => {
    process.env.BL_CAPTURE_JWT = '/tmp/other-jwt';
    assert.equal(tokenFile(), '/tmp/other-jwt');
    delete process.env.BL_CAPTURE_JWT;
});
