import { createApp } from "vue";
import { createPinia } from "pinia";
import App from "./App.vue";
import router from "./router/index.js";
import "./assets/css/main.css";

const app = createApp(App);

app.use(createPinia());
app.use(router);

app.config.errorHandler = (err, _instance, info) => {
  console.error(err);
  fetch("/api/v1/errors/client", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      message: err?.message,
      stack: err?.stack,
      url: window.location.href,
      userAgent: navigator.userAgent,
      info,
    }),
  }).catch(() => {});
};

app.mount("#app");
