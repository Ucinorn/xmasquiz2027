<script setup>
import { computed, nextTick, ref, watch } from 'vue'
import FairyLights from '../components/FairyLights.vue'
import ImageCredit from '../components/ImageCredit.vue'
import { worth } from '../points.js'
import { player, questions, unsent } from '../quiz.js'
import { isAnswered, questionTypes } from '../questions/index.js'
import { go, route, scrollToTop } from '../route.js'

const total = computed(() => questions.value.length)
const number = computed(() => {
  const n = Number.parseInt(route.value.param, 10)
  return Number.isNaN(n) ? 1 : Math.min(Math.max(n, 1), total.value)
})
const question = computed(() => questions.value[number.value - 1])
const answered = computed(() => isAnswered(question.value, player.answers[question.value.id]))
const heading = ref(null)

watch(number, (n) => (player.position = n), { immediate: true })
watch(number, async () => {
  await nextTick()
  heading.value?.focus()
  scrollToTop()
})

const next = () => go(number.value < total.value ? `question/${number.value + 1}` : 'finish')
</script>

<template>
  <section>
    <FairyLights :current="number" />
    <p v-if="unsent" class="unsent">Your changes aren’t submitted yet. <a href="#/finish">Submit them</a></p>
    <form :key="question.id" class="question" @submit.prevent="next">
      <p class="meta">Question {{ number }} of {{ total }}: {{ question.category }}</p>
      <h1 id="prompt" ref="heading" tabindex="-1">{{ question.prompt }}</h1>
      <p class="worth">{{ worth(question) }}</p>
      <figure v-if="question.image && !questionTypes[question.type].ownImage">
        <img :src="`/images/${question.image}`" :alt="question.description" />
        <ImageCredit v-if="question.credit" :credit="question.credit" />
      </figure>
      <component
        :is="questionTypes[question.type].component"
        v-model="player.answers[question.id]"
        :question="question"
      />
      <div class="actions">
        <button v-if="number > 1" type="button" class="button quiet" @click="go(`question/${number - 1}`)">
          Back
        </button>
        <button class="button" :class="{ quiet: !answered }">{{ answered ? 'Next' : 'Skip for now' }}</button>
      </div>
    </form>
  </section>
</template>

<style scoped>
.question { display: flex; flex: 1; flex-direction: column; padding-top: 1rem; animation: arrive 0.3s ease-out; }
.unsent { margin-top: 0.75rem; padding: 0.625rem 1rem; border-radius: 1rem; background: #fff; font-size: 0.9375rem; }
.unsent a { font-weight: 700; }
.meta { margin-bottom: 0.5rem; font-weight: 600; }
h1 {
  margin-bottom: 0.5rem;
  font-size: 1.75rem;
  line-height: 1.12;
  outline: none;
}
/* Sized to its words, like a gift tag. */
.worth {
  align-self: flex-start;
  margin-bottom: 1.25rem;
  padding: 0.125rem 0.75rem;
  border-radius: 1rem;
  background: var(--butter-deep);
  font-size: 0.9375rem;
  font-weight: 650;
}
figure { position: relative; align-self: center; margin: 0 0 1.25rem; }
img { display: block; max-width: 100%; max-height: 16rem; border-radius: 1.5rem; }
/* Leave room for the phone keyboard while typing. */
.question:has(input[type='text']:focus) .actions { position: static; }
/* While filling in the crossword, its clue bar takes the place of the buttons. */
.question:has(.dock) .actions { display: none; }
@keyframes arrive { from { opacity: 0; transform: translateX(1.5rem); } }
</style>
