import { useUiStore } from "@/stores/ui.js";

export function t(key, fallback = key) {
  const ui = useUiStore();
  return (
    ui.translations[ui.language]?.[key] ??
    ui.translations["en"]?.[key] ??
    fallback
  );
}
