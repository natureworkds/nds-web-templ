<template>
  <div data-shell="blank" data-shell-id="portal" data-testid="custom-shell" class="portal-shell">
    <header class="portal-header">独立门户示例</header>
    <main class="portal-content"><slot /></main>
  </div>
</template>
<style scoped>
/* Trusted local implementation under Blank capability: scoped tokens, no Admin dependencies. */
.portal-shell {
  --nds-portal-accent: #0f766e;
  min-height: 100vh;
  box-sizing: border-box;
  background: var(--td-bg-color-page);
  color: var(--td-text-color-primary);
}
.portal-header { padding: 16px 24px; color: var(--nds-portal-accent); background: var(--td-bg-color-container); font-weight: 600; border-bottom: 2px solid var(--nds-portal-accent); }
.portal-content { padding: 24px; }
</style>
