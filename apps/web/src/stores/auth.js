import { defineStore } from "pinia";
import { ref, computed } from "vue";
import { api } from "@/utils/api.js";

export const useAuthStore = defineStore("auth", () => {
  const user = ref(null);
  const token = ref(null);

  const isAuthenticated = computed(() => !!user.value);
  const isAdmin = computed(() =>
    ["admin", "super_admin"].includes(user.value?.role),
  );

  function setSession(userData) {
    user.value = userData;
    token.value = true;
  }

  function clearSession() {
    user.value = null;
    token.value = null;
  }

  async function logout() {
    try {
      await api.post("/api/v1/auth/logout", {});
    } catch {}
    clearSession();
  }

  return {
    user,
    token,
    isAuthenticated,
    isAdmin,
    setSession,
    clearSession,
    logout,
  };
});
