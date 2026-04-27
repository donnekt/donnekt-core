import { createApp } from "vue";
import { createPinia } from "pinia";
import App from "./App.vue";
import router from "./router/index.js";
import "./assets/css/main.css";

const app = createApp(App);
const pinia = createPinia();
app.use(pinia);
app.use(router);

app.config.errorHandler = (err) => {
  fetch("/api/v1/errors/client", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      message: err?.message,
      stack: err?.stack,
      url: window.location.href,
    }),
  }).catch(() => {});
};

async function boot() {
  const { useAuthStore } = await import("./stores/auth.js");
  const { api } = await import("./utils/api.js");
  const auth = useAuthStore();

  try {
    const res = await api.get("/api/v1/users/me");
    if (res.data) auth.setSession(res.data);
  } catch {}

  app.mount("#app");
}

boot();
