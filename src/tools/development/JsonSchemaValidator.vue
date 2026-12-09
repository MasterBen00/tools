<script setup lang="ts">
import { useHandoff } from "@/composables/handoff";
import { jsonRecipeStorage, saveJsonRecipe } from "@/composables/jsonWorkflow";
import { useRouter } from "vue-router";
import { computed, ref } from "vue";
import Ajv2020 from "ajv/dist/2020";
import type { ValidateFunction } from "ajv";
import * as yaml from "js-yaml";
import { FileJson } from "lucide-vue-next";
import { Btn, CodeArea, Notice, Panel, ToolPage } from "@/components/ui";

const SCHEMA = `{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "type": "object",
  "required": ["name", "age", "email"],
  "properties": {
    "name": { "type": "string", "minLength": 2 },
    "age": { "type": "integer", "minimum": 0, "maximum": 120 },
    "email": { "type": "string", "pattern": "^[^@\\\\s]+@[^@\\\\s]+$" },
    "tags": { "type": "array", "items": { "type": "string" }, "uniqueItems": true }
  },
  "additionalProperties": false
}`;
const DATA = `name: A
age: 130
email: not-an-email
tags: [a, a]
extra: true
`;

const schemaText = ref(SCHEMA);
const dataText = ref(DATA);
const workflowPath = ref<string>();
const recipeStatus = ref("");
const router = useRouter();

function parse(text: string): { value?: unknown; error?: string } {
    if (!text.trim()) return { error: "Empty input" };
    try {
        return { value: JSON.parse(text) };
    } catch (jsonErr) {
        try {
            return { value: yaml.load(text) };
        } catch (yamlErr) {
            const looksJson = /^\s*[[{]/.test(text);
            return { error: ((looksJson ? jsonErr : yamlErr) as Error).message };
        }
    }
}

interface Err {
    path: string;
    message: string;
    keyword: string;
}

const compiled = computed<{ validate?: ValidateFunction; error?: string }>(() => {
    const s = parse(schemaText.value);
    if (s.error) return { error: s.error };
    try {
        const ajv = new Ajv2020({ allErrors: true, strict: false, validateFormats: false });
        return { validate: ajv.compile(s.value as object) };
    } catch (e) {
        return { error: (e as Error).message };
    }
});

const result = computed<{ schemaError?: string; dataError?: string; errors: Err[]; valid: boolean; ready: boolean }>(() => {
    const d = parse(dataText.value);
    const { validate, error } = compiled.value;
    if (!validate || d.error) {
        return { schemaError: error, dataError: d.error, errors: [], valid: false, ready: false };
    }
    try {
        const valid = validate(d.value) as boolean;
        return {
            valid,
            ready: true,
            errors: (validate.errors ?? []).map((e) => ({
                path: e.instancePath || "(root)",
                message: e.message ?? "invalid",
                keyword: e.keyword,
            })),
        };
    } catch (e) {
        return { schemaError: (e as Error).message, errors: [], valid: false, ready: false };
    }
});

// Input sent from the chat assistant.
useHandoff<{ input?: string; schema?: string; workflowPath?: string }>("json-schema-validator", (p) => {
    workflowPath.value = p.workflowPath;
    recipeStatus.value = "";
    if (p.schema != null) schemaText.value = p.schema;
    if (p.input != null) dataText.value = p.input;
});

function saveWorkflow() {
    if (!workflowPath.value || !compiled.value.validate) return;
    recipeStatus.value = saveJsonRecipe(jsonRecipeStorage(), { path: workflowPath.value, schema: schemaText.value })
        ? "JSONPath and schema saved in this browser."
        : "Could not save this recipe in browser storage.";
}
</script>

<template>
    <ToolPage>
        <Panel v-if="workflowPath" title="JSON workflow">
            <p class="text-sm text-muted">Validating values matched by <code class="code break-all">{{ workflowPath }}</code>. Save the path and schema to reuse them with another document.</p>
            <div class="mt-3 flex flex-wrap items-center gap-2">
                <Btn size="sm" :disabled="!compiled.validate" @click="saveWorkflow">Save recipe</Btn>
                <Btn size="sm" variant="ghost" @click="router.push('/json-formatter')">Back to JSON Formatter</Btn>
                <p v-if="recipeStatus" class="text-sm text-muted" role="status">{{ recipeStatus }}</p>
            </div>
        </Panel>
        <div class="grid gap-4 lg:grid-cols-2">
            <Panel title="Schema (JSON or YAML)" flush>
                <template #actions>
                    <Btn v-if="!workflowPath" size="sm" variant="ghost" @click="((schemaText = SCHEMA), (dataText = DATA))"><FileJson /> Sample</Btn>
                </template>
                <CodeArea language="json" v-model="schemaText" :wrap="false" height="18rem" placeholder="Paste a JSON Schema…" :invalid="!!result.schemaError" />
                <div v-if="result.schemaError" class="border-t border-line p-3"><Notice type="error">Schema: {{ result.schemaError }}</Notice></div>
            </Panel>
            <Panel title="Data (JSON or YAML)" flush>
                <CodeArea language="json" v-model="dataText" :wrap="false" height="18rem" placeholder="Paste data to validate…" :invalid="!!result.dataError" />
                <div v-if="result.dataError" class="border-t border-line p-3"><Notice type="error">Data: {{ result.dataError }}</Notice></div>
            </Panel>
        </div>

        <Panel title="Result">
            <Notice v-if="result.ready && result.valid" type="success">Valid. The data conforms to the schema.</Notice>
            <Notice v-else-if="!result.ready" type="warning">Fix the parse errors above to validate.</Notice>
            <div v-else>
                <Notice type="error">{{ result.errors.length }} validation error{{ result.errors.length === 1 ? "" : "s" }}</Notice>
                <ul class="mt-3 divide-y divide-line rounded-lg border border-line">
                    <li v-for="(e, i) in result.errors" :key="i" class="flex flex-wrap items-baseline gap-x-3 gap-y-1 px-3 py-2 text-sm">
                        <code class="code text-danger break-all">{{ e.path }}</code>
                        <span>{{ e.message }}</span>
                        <span class="chip ml-auto">{{ e.keyword }}</span>
                    </li>
                </ul>
            </div>
        </Panel>
    </ToolPage>
</template>
