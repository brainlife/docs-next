// The capture helpers that find a dataset's row in a project's Data table by the size the table shows.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sizeText, rowIndex } from '../scripts/capture/shared.mjs';

test('sizes are written as the Data table writes them (three significant digits, kB/MB/GB)', () => {
    assert.equal(sizeText(364383438), '364 MB');
    assert.equal(sizeText(22648457), '22.6 MB');
    assert.equal(sizeText(671305), '671 kB');
    assert.equal(sizeText(186194), '186 kB');
    assert.equal(sizeText(22001787), '22 MB'); // trailing zero dropped, as pretty-bytes does
    assert.equal(sizeText(1055459634), '1.06 GB');
    assert.equal(sizeText(512), '512 B');
});

test('rows of the same size are told apart by subject (the table groups rows by subject)', () => {
    const all = [
        { _id: 'a', size: 364383438, meta: { subject: 'test001' } },
        { _id: 'b', size: 363664857, meta: { subject: 'test004' } }, // also "364 MB"
        { _id: 'c', size: 22648457, meta: { subject: 'test002' } },
    ];
    assert.equal(rowIndex(all, all[0]), 0);
    assert.equal(rowIndex(all, all[1]), 1);
    assert.equal(rowIndex(all, all[2]), 0);
});
