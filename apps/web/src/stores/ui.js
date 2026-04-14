import { defineStore } from "pinia";
import { ref } from "vue";

const EN = {
  "logo.in": "in",
  "logo.connect": "connect",
  "nav.feed": "Feed",
  "nav.builds": "Builds",
  "nav.realms": "Realms",
  "nav.faqtor": "FAQtor",
  "nav.launchpads": "Launchpads",
  "nav.login": "Sign in",
  "nav.register": "Get started",
  "nav.toggleLeft": "Menu",
  "feed.empty": "Nothing here yet. Start by joining a Realm.",
  "feed.reactions": "reactions",
  "feed.loadMore": "Load more",
  "signals.title": "Signals",
  "signals.markAll": "Mark all read",
  "signals.empty": "No signals yet.",
  "liquidity.title": "Liquidity",
  "liquidity.balance": "Balance",
  "liquidity.inflow": "Total inflow",
  "liquidity.outflow": "Total outflow",
  "launchpads.title": "Launchpads",
  "launchpads.seatsLeft": "seats left",
  "launchpads.free": "Free",
  "launchpads.viewDetails": "View details",
  "footer.privacy": "Privacy",
  "footer.terms": "Terms",
  "footer.cookies": "Cookies",
  "footer.aiPolicy": "AI Policy",
  "footer.about": "About",
  "home.tagline": "Build. Connect. Get recognized.",
  "verify.verifying": "Verifying your email…",
  "verify.success": "Email verified!",
  "verify.redirect": "Taking you to your feed…",
  "verify.failed": "Verification failed",
  "verify.backToLogin": "Back to login",
};

export const useUiStore = defineStore("ui", () => {
  const language = ref("en");
  const translations = ref({ en: EN });
  const flashes = ref([]);
  const leftOpen = ref(false);
  const rightOpen = ref(false);

  function flash(message, type = "info", duration = 4000) {
    const id = Date.now() + Math.random();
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
