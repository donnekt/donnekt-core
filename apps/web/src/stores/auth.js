import { defineStore } from "pinia";
import { ref, computed } from "vue";

export const useAuthStore = defineStore("auth", () => {
  const user = ref(null);
  const token = ref(null);

  const isAuthenticated = computed(() => !!token.value);
  const isAdmin = computed(() =>
    ["admin", "super_admin"].includes(user.value?.role),
  );

  function setSession(userData, tokenValue) {
    user.value = userData;
    token.value = tokenValue;
  }

  function clearSession() {
    user.value = null;
    token.value = null;
  }

  return { user, token, isAuthenticated, isAdmin, setSession, clearSession };
});
