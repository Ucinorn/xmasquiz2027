<script setup>
defineProps({ credit: { type: String, required: true } })
</script>

<!-- Goes inside a positioned box around the picture. The browser closes it on a tap elsewhere or Escape. -->
<template>
  <button type="button" popovertarget="image-credit" aria-label="Picture credits">
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="12" fill="#fff" fill-opacity="0.85" />
      <circle cx="12" cy="7" r="1.6" fill="currentColor" />
      <path d="M12 11v6.5" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" />
    </svg>
  </button>
  <p id="image-credit" popover>{{ credit }}</p>
</template>

<style scoped>
/* The icon is small, but the area that takes the tap is finger-sized. */
button {
  position: absolute;
  top: 0;
  right: 0;
  width: 2.75rem;
  height: 2.75rem;
  padding: 0.625rem;
  border: 0;
  background: none;
  color: var(--ink);
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
  cursor: pointer;
}
button:focus-visible { outline-offset: -5px; border-radius: 1rem; }
svg { display: block; width: 1.5rem; height: 1.5rem; }
p {
  width: min(20rem, 100vw - 2.5rem);
  margin: auto;
  padding: 1rem 1.25rem;
  border: 3px solid var(--ink);
  border-radius: 1.25rem;
  background: #fff;
  color: var(--ink);
  font-size: 0.9375rem;
  text-align: left;
}
</style>
