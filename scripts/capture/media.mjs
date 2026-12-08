// Turning raw recordings into the files tutorials use, and the size budgets they must meet.
import { execFileSync } from 'node:child_process';

export const BUDGET = { webp: 400 * 1024, mp4: 5 * 1024 * 1024 };

// ffmpeg arguments for a silent, web-ready H.264 clip, 1280 px wide.
// `crop` ({ x, y, width, height } in recorded pixels) keeps only that part of the screen.
export function encodeArgs(input, output, { trimStart = 0, trimEnd, crop } = {}) {
    const cropFilter = crop ? `crop=${Math.round(crop.width)}:${Math.round(crop.height)}:${Math.round(crop.x)}:${Math.round(crop.y)},` : '';
    return [
        '-y',
        '-ss', String(trimStart),
        '-i', input,
        ...(trimEnd !== undefined ? ['-t', String(trimEnd - trimStart)] : []),
        '-an',
        '-vf', `${cropFilter}scale=1280:-2`,
        '-c:v', 'libx264', '-preset', 'slow', '-crf', '28', '-pix_fmt', 'yuv420p',
        '-movflags', '+faststart',
        output,
    ];
}

// ffmpeg arguments for a clip's poster: a frame `at` seconds in (the page has drawn by then) as PNG (then made WebP with webpCommand).
export function posterArgs(input, output, { at = 2 } = {}) {
    return ['-y', '-ss', String(at), '-i', input, '-frames:v', '1', '-vf', 'scale=1280:-2', output];
}

// The command that turns a PNG into WebP. Pillow, because Homebrew's ffmpeg has no WebP encoder.
export function webpCommand(input, output) {
    const code = 'import sys; from PIL import Image; Image.open(sys.argv[1]).save(sys.argv[2], "WEBP", quality=82, method=6)';
    return ['python3', ['-c', code, input, output]];
}

export function toWebp(input, output) {
    const [cmd, args] = webpCommand(input, output);
    execFileSync(cmd, args, { stdio: 'inherit' });
}

export function clipSeconds(file) {
    const out = execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file]);
    return Number(String(out).trim());
}

export function overBudget(file, bytes) {
    const ext = file.split('.').pop();
    return bytes > (BUDGET[ext] ?? Infinity);
}

export function ffmpeg(args) {
    execFileSync('ffmpeg', ['-loglevel', 'error', ...args], { stdio: 'inherit' });
}
