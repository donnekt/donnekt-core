import { createRouter, createWebHistory } from "vue-router";
import { useAuthStore } from "@/stores/auth.js";

const router = createRouter({
  history: createWebHistory(),
  scrollBehavior: () => ({ top: 0 }),
  routes: [
    { path: "/", component: () => import("@/views/HomeView.vue") },
    { path: "/about", component: () => import("@/views/AboutView.vue") },
    {
      path: "/bulletins",
      component: () => import("@/views/BulletinsView.vue"),
    },
    { path: "/insights", component: () => import("@/views/InsightsView.vue") },
    {
      path: "/launchpads",
      component: () => import("@/views/LaunchpadsView.vue"),
    },
    {
      path: "/launchpads/:id",
      component: () => import("@/views/LaunchpadDetailView.vue"),
    },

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
      path: "/builds",
      component: () => import("@/views/BuildsView.vue"),
      meta: { requiresAuth: true },
    },
    {
      path: "/builds/:id",
      component: () => import("@/views/BuildDetailView.vue"),
      meta: { requiresAuth: true },
    },
    {
      path: "/realms",
      component: () => import("@/views/RealmsView.vue"),
      meta: { requiresAuth: true },
    },
    {
      path: "/faqtor",
      component: () => import("@/views/FaqtorView.vue"),
      meta: { requiresAuth: true },
    },
    {
      path: "/signals",
      component: () => import("@/views/SignalsView.vue"),
      meta: { requiresAuth: true },
    },
    {
      path: "/profile",
      component: () => import("@/views/ProfileView.vue"),
      meta: { requiresAuth: true },
    },
    {
      path: "/controls",
      component: () => import("@/views/ControlsView.vue"),
      meta: { requiresAuth: true },
    },
    {
      path: "/liquidity",
      component: () => import("@/views/LiquidityView.vue"),
      meta: { requiresAuth: true },
    },

    { path: "/:pathMatch(.*)*", redirect: "/" },
  ],
});

router.beforeEach(async (to) => {
  const { useAuthStore } = await import("@/stores/auth.js");
  const auth = useAuthStore();
  if (to.meta.requiresAuth && !auth.isAuthenticated) {
    return { path: "/login", query: { redirect: to.fullPath } };
  }
});

export default router;
