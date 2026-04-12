import { defineStore } from "pinia";
import { ref } from "vue";
import { api } from "@/utils/api.js";

export const useFeedStore = defineStore("feed", () => {
  const builds = ref([]);
  const pagination = ref({ limit: 20, offset: 0, total: 0, hasMore: false });
  const loading = ref(false);

  async function fetchBuilds({ limit = 20, offset = 0, realm, pursuit } = {}) {
    loading.value = true;
    try {
      const params = new URLSearchParams({ limit, offset });
      if (realm) params.set("realm", realm);
      if (pursuit) params.set("pursuit", pursuit);
      const res = await api.get(`/api/v1/builds?${params}`);
      builds.value = res.data || [];
      pagination.value = res.pagination || pagination.value;
    } finally {
      loading.value = false;
    }
  }

  async function loadMore() {
    if (!pagination.value.hasMore || loading.value) return;
    const nextOffset = pagination.value.offset + pagination.value.limit;
    loading.value = true;
    try {
      const params = new URLSearchParams({
        limit: pagination.value.limit,
        offset: nextOffset,
      });
      const res = await api.get(`/api/v1/builds?${params}`);
      builds.value.push(...(res.data || []));
      pagination.value = res.pagination || pagination.value;
    } finally {
      loading.value = false;
    }
  }

  return { builds, pagination, loading, fetchBuilds, loadMore };
});
