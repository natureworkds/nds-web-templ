// Host integration wrapper supplies the actual packaged Screen CSS for adapter membership validation.
if (!process.argv.includes('--screen-css')) process.argv.push('--screen-css', 'packages/theme-runtime/screen.css');
await import('../packages/theme-core/tools/theme-upstream.mjs');
