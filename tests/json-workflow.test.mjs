import assert from 'node:assert/strict'
import { test } from 'node:test'
import { loadJsonRecipe, saveJsonRecipe, serializeJsonMatches } from '../src/composables/jsonWorkflow.ts'

function memoryStorage() {
    const entries = new Map();
    return { getItem: (key) => entries.get(key) ?? null, setItem: (key, value) => entries.set(key, value) };
}

test("the recipe stores settings without any document or result", () => {
    const storage = memoryStorage();
    const recipe = { path: "$.items[*]", schema: '{"type":"array"}' };
    assert.equal(saveJsonRecipe(storage, { ...recipe, input: "private document" }), true);
    assert.deepEqual(loadJsonRecipe(storage), recipe);
});

test("invalid settings and unavailable browser storage are recoverable", () => {
    assert.equal(loadJsonRecipe({ getItem: () => '{"path":9}' }), null);
    assert.equal(saveJsonRecipe({ setItem() { throw new Error("quota"); } }, { path: "$", schema: "{}" }), false);
    assert.equal(loadJsonRecipe(undefined), null);
});

test("JSONPath values arrive as valid JSON arrays, even with zero matches", () => {
    assert.deepEqual(JSON.parse(serializeJsonMatches([])), []);
    assert.deepEqual(JSON.parse(serializeJsonMatches([{ id: 7 }, null])), [{ id: 7 }, null]);
});
