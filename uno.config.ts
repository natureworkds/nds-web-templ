import { defineConfig, presetWind3, transformerDirectives, transformerVariantGroup } from 'unocss';

export default defineConfig({
  content: {
    pipeline: {
      exclude: ['node_modules', 'dist', 'tests/m0-prototype']
    }
  },
  shortcuts: {
    'nds-card': 'rounded-8px bg-[var(--td-bg-color-container)] border border-[var(--td-component-stroke)] p-4'
  },
  transformers: [transformerDirectives(), transformerVariantGroup()],
  presets: [presetWind3({ dark: 'class' })]
});
