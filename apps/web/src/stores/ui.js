import { defineStore } from "pinia";
import { ref } from "vue";

export const useUiStore = defineStore("ui", () => {
  const language = ref("en");
  const translations = ref({});
  const flashes = ref([]);
  const leftOpen = ref(false);
  const rightOpen = ref(false);

  function flash(message, type = "info", duration = 4000) {
    const id = Date.now();
    flashes.value.push({ id, message, type });
    setTimeout(() => {
      flashes.value = flashes.value.filter((f) => f.id !== id);
    }, duration);
  }

  function toggleLeft() {
    leftOpen.value = !leftOpen.value;
  }
  function toggleRight() {
    rightOpen.value = !rightOpen.value;
  }

  return {
    language,
    translations,
    flashes,
    leftOpen,
    rightOpen,
    flash,
    toggleLeft,
    toggleRight,
  };
});
