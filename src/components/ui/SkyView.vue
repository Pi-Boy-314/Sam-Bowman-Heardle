<script setup>
// The box that marks the opening for the picture. It puts the world's horizon and figure there, and sets their mood.
// Props (all optional):
//   pose 'stand'|'listen'|'puzzled'|'delight'|'sleep'    hour 0 night - 1 day (default: the artist's own)    fade seconds to get there
//   level 0-5    open (the big finish)    glass 0-7 lit windows in timed games    playing (gentle sway)
//   clear  keep clouds out above the clock (or header)
//   place(el, sky) -> { y, x, foot, size }  horizon, and the figure's x, feet and size; default: between clock and answers
import { onMounted, onUnmounted, ref, watch } from 'vue';
import { inks, sky } from '@/sky';

const props = defineProps({
  pose: { type: String, default: 'stand' }, hour: Number, fade: { type: Number, default: 1.2 },
  level: { type: Number, default: 5 }, open: Boolean, glass: Number, playing: Boolean, clear: Boolean, place: Function,
});
const box = ref();

const opening = (el) => {
  const rect = el.getBoundingClientRect(), foot = rect.bottom - (sky.wide ? 60 : 30);
  return { y: foot, x: sky.wide ? sky.W / 2 - Math.min(sky.W * .3, 400) : sky.W * .17, foot: foot + (sky.wide ? 26 : 14), size: sky.wide ? 92 : 62 };
};
function settle(fast) {
  if (!box.value) return;
  const at = (props.place ?? opening)(box.value, sky);
  const clear = props.clear ? (document.querySelector('.clock') ?? document.querySelector('.top')).getBoundingClientRect().bottom : 0;
  sky.look(at.y, { fast, clear });
  sky.stand(at.x, at.foot, at.size, { fast });
  inks();
}
const light = () => { sky.glass(props.glass ?? null); props.open ? sky.open() : sky.level(props.level); inks(); };
const time = (fade) => { sky.hour(props.hour ?? sky.rest, fade); inks(); };

watch(() => [props.level, props.open, props.glass], light);
watch(() => props.hour, () => time(props.fade));
watch(() => props.pose, (pose) => sky.pose(pose));
watch(() => props.playing, (on) => sky.playing(on));

let unbuild;
onMounted(() => {
  light(); time(props.fade); sky.pose(props.pose); sky.playing(props.playing); settle();
  unbuild = sky.onBuild(() => settle(true));
  document.fonts.ready.then(() => { if (document.activeElement?.tagName !== 'INPUT') settle(); });
});
onUnmounted(() => { unbuild(); sky.glass(null); sky.playing(false); });
defineExpose({ settle });
</script>

<template>
  <div ref="box"><slot/></div>
</template>
