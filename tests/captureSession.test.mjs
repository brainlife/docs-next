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

test('a phone session is a touch screen 390 px wide, recorded at its own size', async () => {
    const { contextOptions } = await import('../scripts/capture/session.mjs');
    const phone = contextOptions({ phone: true, recordVideoDir: '/tmp/clip' });
    assert.deepEqual(phone.viewport, { width: 390, height: 844 });
    assert.equal(phone.isMobile, true);
    assert.equal(phone.hasTouch, true);
    assert.equal(phone.deviceScaleFactor, 2);
    assert.match(phone.userAgent, /iPhone/);
    assert.deepEqual(phone.recordVideo, { dir: '/tmp/clip', size: { width: 390, height: 844 } });
});

test('a desktop session keeps its size, scale and light colours', async () => {
    const { contextOptions } = await import('../scripts/capture/session.mjs');
    const desktop = contextOptions({});
    assert.deepEqual(desktop.viewport, { width: 1440, height: 900 });
    assert.equal(desktop.deviceScaleFactor, 1);
    assert.equal(desktop.colorScheme, 'light');
    assert.equal(desktop.isMobile, undefined);
    assert.equal(desktop.recordVideo, undefined);
});

test('a session for 3D viewers asks for the GPU; others launch as before', async () => {
    const { launchOptions } = await import('../scripts/capture/session.mjs');
    assert.deepEqual(launchOptions({}), {});
    const gpu = launchOptions({ gpu: true });
    assert.ok(gpu.args.includes('--enable-gpu'));
    assert.ok(gpu.args.includes('--ignore-gpu-blocklist'));
});
