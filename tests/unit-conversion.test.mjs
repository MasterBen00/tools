import assert from 'node:assert/strict';
import { test } from 'node:test';
import { convertUnit, findUnit } from '../src/tools/utilities/units.ts';

test('converts large numbers without overflowing an intermediate base unit', () => {
    const { cat, unit: kilometers } = findUnit('km');
    const { unit: miles } = findUnit('mi');
    assert.equal(convertUnit(1e308, cat, kilometers, kilometers), 1e308);
    const converted = convertUnit(1e308, cat, kilometers, miles);
    assert.ok(Math.abs(converted / 1e308 - 0.621371192237334) < 1e-12);
});
