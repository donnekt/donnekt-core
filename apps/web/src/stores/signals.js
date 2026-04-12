import { defineStore } from "pinia";
import { ref } from "vue";
import { api } from "@/utils/api.js";

export const useSignalStore = defineStore("signals", () => {
  const unreadCount = ref(0);
  const signals = ref([]);

  async function fetchUnreadCount() {
    try {
      const res = await api.get("/api/v1/signals/unread-count");
      unreadCount.value = res.data?.count || 0;
    } catch {}
  }

  async function fetchSignals(limit = 20, offset = 0) {
    const res = await api.get(
      `/api/v1/signals?limit=${limit}&offset=${offset}`,
    );
    signals.value = res.data || [];
    return res;
  }

  async function markRead(signalId) {
    await api.patch(`/api/v1/signals/${signalId}/read`);
    const s = signals.value.find((x) => x.signalId === signalId);
    if (s) s.isRead = true;
    if (unreadCount.value > 0) unreadCount.value--;
  }

  async function markAllRead() {
    await api.patch("/api/v1/signals/read-all");
    signals.value.forEach((s) => {
      s.isRead = true;
    });
    unreadCount.value = 0;
  }

  return {
    unreadCount,
    signals,
    fetchUnreadCount,
    fetchSignals,
    markRead,
    markAllRead,
  };
});
