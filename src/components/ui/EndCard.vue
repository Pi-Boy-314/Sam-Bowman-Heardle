<script setup>
// After a round. Props: title, number (the big one), word (beside it), best (text), isNew (says "New best" instead).
// Slots: default (more, inside the card), actions (more buttons), after (below the card's buttons). Emits: again.
import { onMounted, onUnmounted } from 'vue';
import { go } from '@/nav';

defineProps({ title: String, number: [Number, String], word: String, best: String, isNew: Boolean });
const emit = defineEmits(['again']);
function enter(e) { if (e.key === 'Enter' && document.activeElement === document.body && !document.querySelector('dialog[open]')) emit('again'); }
onMounted(() => document.addEventListener('keydown', enter));
onUnmounted(() => document.removeEventListener('keydown', enter));
</script>

<template>
  <div class="intro card">
    <h1>{{ title }}</h1>
    <p class="final"><b>{{ number }}</b> {{ word }}</p>
    <p v-if="isNew || best" class="best">{{ isNew ? 'New best' : best }}</p>
    <slot/>
  </div>
  <div class="actions">
    <button class="btn go" @click="emit('again')">Play again</button>
    <slot name="actions"/>
    <button class="btn" @click="go('games')">All games</button>
    <slot name="after"/>
  </div>
</template>
