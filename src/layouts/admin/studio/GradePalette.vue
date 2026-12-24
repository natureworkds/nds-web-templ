<template>
  <div class="grade-palette" :data-testid="'palette-' + type">
    <div class="grades">
      <button
        v-for="grade in grades"
        :key="grade.key"
        type="button"
        :title="grade.key + ' ' + grade.value"
        :aria-label="grade.key"
        :style="{ background: grade.value }"
        @click="selected = grade.key"
      />
    </div>
    <div v-if="selected" class="grade-selected">
      <ColorEditor :label="selected" :value="value(selected)" @change="setTokens({ [selected]: $event })" />
      <code>
        {{ selected }}
        <small>{{ value(selected) }}</small>
      </code>
      <button type="button" @click="selected = ''">×</button>
    </div>
    <div class="semantic">
      <div v-for="row in rows" :key="row.key" class="semantic-row" :data-token="row.key">
        <ColorEditor :label="row.key" :value="row.value" @change="setTokens({ [row.grade]: $event })" />
        <code>
          {{ row.key.replace('--td-', '') }}
          <small>{{ row.grade.replace('--td-', '') }} {{ row.value }}</small>
        </code>
      </div>
    </div>
    <t-button v-if="modified" size="small" variant="outline" @click="recover">恢复色阶</t-button>
  </div>
</template>
<script setup lang="ts">
import { computed, ref } from 'vue';
import { useStudio } from './use-studio';
import ColorEditor from './ColorEditor.vue';
const props = defineProps<{ type: string; count: number; semantic: string[] }>();
const { profile, tokens, value, setTokens, clearTokens } = useStudio();
const selected = ref('');
const prefix = computed(() => '--td-' + props.type + '-color-');
const grades = computed(() =>
  Array.from({ length: props.count }, (_, i) => {
    const key = prefix.value + (i + 1);
    return { key, value: value(key) };
  })
);
const rows = computed(() =>
  props.semantic
    .flatMap(key => {
      const match = /^var\((--td-[\w-]+)\)$/.exec(tokens.value[key] ?? '');
      if (!match || !match[1]!.startsWith(prefix.value)) return [];
      return [{ key, grade: match[1]!, value: value(key) }];
    })
    .sort((a, b) => Number(a.grade.split('-').at(-1)) - Number(b.grade.split('-').at(-1)))
);
const modified = computed(() => Object.keys(profile.value.overrides).some(key => key.startsWith(prefix.value)));
function recover() {
  clearTokens(prefix.value);
  selected.value = '';
}
</script>
<style scoped>
.grades {
  display: flex;
  height: 32px;
  margin: 12px 0;
  border-radius: 6px;
  overflow: hidden;
}
.grades button {
  flex: 1;
  border: 0;
  cursor: pointer;
}
.grades button:hover,
.grades button:focus-visible {
  outline: 2px solid var(--td-text-color-primary);
  outline-offset: -2px;
}
.semantic {
  background: var(--td-bg-color-secondarycontainer);
  border-radius: 9px;
  padding: 4px;
}
.semantic-row,
.grade-selected {
  display: flex;
  gap: 8px;
  align-items: center;
  padding: 4px;
}
.semantic-row code,
.grade-selected code {
  font-size: 11px;
  overflow-wrap: anywhere;
}
small {
  display: block;
  color: var(--td-text-color-secondary);
}
</style>
