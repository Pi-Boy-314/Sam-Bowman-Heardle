<script setup>
// Small drawings for buttons and answers. Props: name ('play' | 'stop' | 'tick' | 'cross' | 'flag').
defineProps({ name: String });
</script>

<template>
  <svg class="icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <path v-if="name === 'play'" d="M8 5l12 7-12 7z" fill="currentColor"/>
    <path v-else-if="name === 'stop'" d="M6 6h12v12H6z" fill="currentColor"/>
    <path v-else-if="name === 'tick'" d="M4 12.5l5 5L20 6.5" fill="none" stroke="currentColor" stroke-width="3"/>
    <path v-else-if="name === 'flag'" d="M6 22V3.500h12.500L15.500 8.500l3 5H6" fill="none" stroke="currentColor" stroke-width="2"/>
    <path v-else d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="3"/>
  </svg>
</template>
