<script setup>
import { computed } from 'vue'

/** Used for both multiple-choice (pick one) and multiple-answers (pick any number). */
const props = defineProps({ question: { type: Object, required: true } })
const response = defineModel()

const many = props.question.type === 'multiple-answers'
// Checkboxes need a list to add to. An empty one means "None of these", so unticking everything goes back to null.
const picked = computed({
  get: () => (many ? (response.value ?? []) : response.value),
  set: (value) => (response.value = many && !value.length ? null : value),
})
const none = computed({
  get: () => response.value?.length === 0,
  set: (yes) => (response.value = yes ? [] : null),
})
</script>

<template>
  <p v-if="many" id="hint">
    Pick all that apply.
    {{ question.each ? 'Each wrong pick cancels out a right one.' : 'You need all the right ones and no wrong ones.' }}
  </p>
  <div
    class="options"
    :role="many ? 'group' : 'radiogroup'"
    aria-labelledby="prompt"
    :aria-describedby="many ? 'hint' : undefined"
  >
    <label v-for="option in question.options" :key="option" class="option">
      <input v-model="picked" :type="many ? 'checkbox' : 'radio'" :name="question.id" :value="option" />
      <span class="bauble" aria-hidden="true" />
      <span class="label">{{ option }}</span>
    </label>
    <label v-if="many" class="option">
      <input v-model="none" type="checkbox" />
      <span class="bauble" aria-hidden="true" />
      <span class="label">None of these</span>
    </label>
  </div>
</template>

<style scoped>
#hint { margin-bottom: 1rem; }
.options {
  display: grid;
  gap: 0.75rem;
}
.option {
  position: relative;
  display: flex;
  align-items: center;
  gap: 1rem;
  min-height: 4.25rem;
  padding: 0.75rem 1.125rem;
  border: 3px solid transparent;
  border-radius: 1.5rem;
  background: var(--tint);
  font-size: 1.125rem;
  font-weight: 600;
  line-height: 1.25;
  cursor: pointer;
  touch-action: manipulation;
  transition: transform 0.15s, border-color 0.15s;
}
.option:nth-child(4n + 1) { --tint: var(--pink); --deep: var(--pink-deep); }
.option:nth-child(4n + 2) { --tint: var(--butter); --deep: var(--butter-deep); }
.option:nth-child(4n + 3) { --tint: var(--mint); --deep: var(--mint-deep); }
.option:nth-child(4n) { --tint: var(--sky); --deep: var(--sky-deep); }
.option:active { transform: scale(0.98); }
.option:has(:checked) { border-color: var(--ink); }
.option:has(:focus-visible) { outline: 3px solid var(--ink); outline-offset: 3px; }
input { position: absolute; opacity: 0; pointer-events: none; }

/* A bauble that fills with colour when its option is picked. */
.bauble {
  position: relative;
  flex: none;
  width: 2rem;
  height: 2rem;
  border: 3px solid var(--ink);
  border-radius: 50%;
  background: #fff;
}
.bauble::before {
  content: '';
  position: absolute;
  top: -9px;
  left: 50%;
  width: 8px;
  height: 6px;
  border-radius: 2px 2px 0 0;
  background: var(--ink);
  translate: -50%;
}
.bauble::after {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: 50%;
  background: var(--deep);
  scale: 0;
  transition: scale 0.2s cubic-bezier(0.3, 1.6, 0.6, 1);
}
:checked + .bauble::after { scale: 1; }
.label { overflow-wrap: anywhere; }
</style>
