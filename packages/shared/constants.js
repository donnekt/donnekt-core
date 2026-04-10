export const APP_NAME = "InConnect";
export const APP_COMPANY = "Onnect LLC";
export const APP_DOMAIN = "inconnect.com";
export const APP_URL = "https://inconnect.com";
export const APP_API_URL = "https://api.inconnect.com";
export const APP_AI_URL = "https://ai.inconnect.com";
export const APP_STATUS_URL = "https://status.inconnect.com";
export const APP_CENTRAL_URL = "https://central.inconnect.com";
export const APP_CDN_URL = "https://cdn.inconnect.com";
export const APP_EMAIL_FROM = "go@run.inconnect.com";
export const APP_SUPPORT_EMAIL = "support@inconnect.com";
export const APP_TWITTER = "https://x.com/inconnectrw";
export const APP_LINKEDIN = "https://linkedin.com/company/inconnectrw";

export const ROLES = Object.freeze({
  USER: "user",
  NAVIGATOR: "navigator",
  MODERATOR: "moderator",
  ADMIN: "admin",
  SUPER_ADMIN: "super_admin",
  GUARDIAN: "guardian",
  DATA_ANALYST: "data_analyst",
  SUPPORT_AGENT: "support_agent",
  BOT: "bot",
  TEST_ACCOUNT: "test_account",
  ORG_ACCOUNT: "org_account",
  SUSPENDED: "suspended",
  BANNED: "banned",
});

export const PURSUITS = Object.freeze({
  NEKTLEARN: "nektlearn",
  LAUNCHPAD: "launchpad",
  DISKOVERY: "diskovery",
  CREARTS: "crearts",
  TEKORA: "tekora",
});

export const CLIMBS = Object.freeze({
  BEGINNER: "Beginner",
  INTERMEDIATE: "Intermediate",
  ADVANCED: "Advanced",
  EXPERT: "Expert",
  MASTER: "Master",
});

export const TX_STATUS = Object.freeze({
  PENDING: "PENDING",
  SUCCESS: "SUCCESS",
  FAILED: "FAILED",
  REFUNDED: "REFUNDED",
  CANCELLED: "CANCELLED",
});

export const ACCOUNT_STATUS = Object.freeze({
  ACTIVE: "active",
  DISABLED: "disabled",
  SUSPENDED: "suspended",
  BANNED: "banned",
  PENDING_DELETE: "pending_delete",
  PENDING_VERIFY: "pending_verify",
});

export const SESSION_DURATION_OPTIONS = Object.freeze([
  { label: "1 day", seconds: 86400 },
  { label: "7 days", seconds: 604800 },
  { label: "30 days", seconds: 2592000 },
  { label: "60 days", seconds: 5184000 },
  { label: "Until I log out", seconds: null },
]);

export const REACTION_TYPES = Object.freeze([
  "fire",
  "nod",
  "vibe",
  "build",
  "respect",
  "spark",
  "collect",
  "award",
]);

export const API_VERSION = "v1";
export const API_PREFIX = `/api/${API_VERSION}`;
