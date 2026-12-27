<template>
  <div class="nds-blank-shell" data-shell="blank">
    <slot />
  </div>
</template>

<style>
.nds-blank-shell { min-height:100vh; display:flex; align-items:center; justify-content:center; padding:1.5rem; background:var(--td-bg-color-page); box-sizing:border-box; }
</style>
