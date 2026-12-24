<script setup>
import { nextTick, ref } from 'vue'
import ImageCredit from '../components/ImageCredit.vue'

const props = defineProps({ question: { type: Object, required: true } })
const response = defineModel()

const { labels } = props.question
const saved = Array.isArray(response.value) ? response.value : []
const texts = ref(labels.map((_, i) => (typeof saved[i] === 'string' ? saved[i] : '')))
const inputs = ref([])
const current = ref(-1)

const save = () => (response.value = [...texts.value])

/** The keyboard's Next key moves through the labels, then closes the keyboard. */
async function next(i) {
  await nextTick()
  if (i + 1 < labels.length) inputs.value[i + 1].focus()
  else inputs.value[i].blur()
}
</script>

<template>
  <div class="labelling">
    <div class="picture">
      <img :src="`/images/${question.image}`" :alt="question.description" />
      <label
        v-for="(label, i) in labels"
        :key="i"
        :for="`label-${i}`"
        class="tag"
        :class="{ filled: texts[i].trim(), current: current === i }"
        :style="{ left: `${label.x}%`, top: `${label.y}%` }"
        aria-hidden="true"
      >
        <b>{{ i + 1 }}</b><span v-if="texts[i].trim()">{{ texts[i] }}</span>
      </label>
      <ImageCredit v-if="question.credit" :credit="question.credit" />
    </div>
    <ol>
      <li v-for="(label, i) in labels" :key="i">
        <b aria-hidden="true">{{ i + 1 }}</b>
        <input
          :id="`label-${i}`"
          ref="inputs"
          v-model="texts[i]"
          type="text"
          maxlength="60"
          autocomplete="off"
          autocapitalize="words"
          autocorrect="off"
          spellcheck="false"
          :enterkeyhint="i + 1 < labels.length ? 'next' : 'done'"
          :aria-label="`Label ${i + 1}`"
          @input="save"
          @focus="current = i"
          @blur="current = -1"
          @keydown.enter.prevent="next(i)"
        />
      </li>
    </ol>
  </div>
</template>

<style scoped>
/* The picture stays in view while the player types further down. */
.picture {
  position: sticky;
  top: 0;
  z-index: 1;
  margin-inline: -1.25rem;
  background: var(--backdrop);
}
img { display: block; width: 100%; }
.tag {
  position: absolute;
  display: flex;
  align-items: center;
  gap: 0.375rem;
  max-width: 47%;
  min-height: 2rem;
  padding: 0.125rem;
  border: 3px solid var(--ink);
  border-radius: 1.25rem;
  background: #fff;
  font-size: 0.9375rem;
  font-weight: 650;
  line-height: 1.2;
  translate: -50% -50%;
}
.tag b, li b {
  display: grid;
  flex: none;
  place-items: center;
  width: 1.625rem;
  height: 1.625rem;
  border-radius: 50%;
}
.tag span { overflow: hidden; padding-right: 0.5rem; text-overflow: ellipsis; white-space: nowrap; }
.tag.filled { background: var(--butter); }
.tag.current { background: var(--pink-deep); }
ol { display: grid; gap: 0.625rem; margin-top: 1rem; padding: 0; list-style: none; }
li { display: flex; align-items: center; gap: 0.625rem; }
li b { background: var(--ink); color: #fff; }
input {
  flex: 1;
  min-width: 0;
  padding: 0.625rem 1rem;
  border: 3px solid var(--ink);
  border-radius: 1rem;
  background: #fff;
  color: inherit;
  font: inherit;
  /* Clear of the picture above, which is up to a phone's width tall. */
  scroll-margin: calc(min(100vw, 24.5rem) + 0.25rem) 0 0.25rem;
}
</style>
