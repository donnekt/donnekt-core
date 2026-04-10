import { createRouter, createWebHistory } from "vue-router";
import { useAuthStore } from "@/stores/auth.js";

const router = createRouter({
  history: createWebHistory(),
  scrollBehavior: () => ({ top: 0 }),
  routes: [
    { path: "/", component: () => import("@/views/HomeView.vue") },
    { path: "/register", component: () => import("@/views/RegisterView.vue") },
    { path: "/login", component: () => import("@/views/LoginView.vue") },
    {
      path: "/forgot-password",
      component: () => import("@/views/ForgotView.vue"),
    },
    {
      path: "/reset-password",
      component: () => import("@/views/ResetView.vue"),
    },
    {
      path: "/verify-email",
      component: () => import("@/views/VerifyEmailView.vue"),
    },

    {
      path: "/privacy",
      component: () => import("@/views/legal/PrivacyView.vue"),
    },
    { path: "/terms", component: () => import("@/views/legal/TermsView.vue") },
    {
      path: "/cookies",
      component: () => import("@/views/legal/CookieView.vue"),
    },
    {
      path: "/ai-policy",
      component: () => import("@/views/legal/AiPolicyView.vue"),
    },

    {
      path: "/feed",
      component: () => import("@/views/FeedView.vue"),
      meta: { requiresAuth: true },
    },
    {
      path: "/controls",
      component: () => import("@/views/ControlsView.vue"),
      meta: { requiresAuth: true },
    },
    { path: "/:pathMatch(.*)*", redirect: "/" },
  ],
});

router.beforeEach((to) => {
  const auth = useAuthStore();
  if (to.meta.requiresAuth && !auth.isAuthenticated) {
    return { path: "/login", query: { redirect: to.fullPath } };
  }
});

export default router;
