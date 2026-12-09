export interface JsonRecipe {
    path: string;
    schema: string;
}

const STORAGE_KEY = "devtools:json-workflow:v1";

export function jsonRecipeStorage(): Storage | undefined {
    try {
        return window.localStorage;
    } catch {
        return undefined;
    }
}

export function loadJsonRecipe(storage: Pick<Storage, "getItem"> | undefined): JsonRecipe | null {
    try {
        const stored = JSON.parse(storage?.getItem(STORAGE_KEY) ?? "null") as Partial<JsonRecipe> | null;
        if (typeof stored?.path === "string" && stored.path.trim() && typeof stored.schema === "string" && stored.schema.trim()) {
            return { path: stored.path, schema: stored.schema };
        }
    } catch {
        // Missing or malformed settings leave the default workflow available.
    }
    return null;
}

export function saveJsonRecipe(storage: Pick<Storage, "setItem"> | undefined, { path, schema }: JsonRecipe): boolean {
    if (!storage || !path.trim() || !schema.trim()) return false;
    try {
        storage.setItem(STORAGE_KEY, JSON.stringify({ path, schema }));
        return true;
    } catch {
        return false;
    }
}

export function serializeJsonMatches(values: readonly unknown[]): string {
    return JSON.stringify(values, null, 2);
}
