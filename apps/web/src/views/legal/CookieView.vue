<template>
  <div class="legal-page">
    <div class="legal-page__inner">
      <div class="legal-page__meta">
        <span class="text-label">Cookie and Storage Policy</span>
        <span class="text-label" v-if="version">Version {{ version }} &middot; Last updated {{ updatedAt }}</span>
      </div>

      <h1>Cookie and Storage Policy</h1>
      <p class="legal-page__lead">
        This page explains what data InConnect stores in your browser and on our servers, and why.
        We keep it minimal.
      </p>
      <p class="legal-page__operator">
        <strong>Contact:</strong> <a href="mailto:support@inconnect.com">support@inconnect.com</a><br>
        <strong>DPO:</strong> <a href="mailto:dpo@inconnect.com">dpo@inconnect.com</a>
      </p>

      <section>
        <h2>1. What cookies and storage we use</h2>
        <p>InConnect uses a small number of storage mechanisms. We do not use advertising cookies.
          We do not use third-party tracking scripts. We do not use Google Analytics or similar tools.</p>
      </section>

      <section>
        <h2>2. Essential storage</h2>
        <p>These are required for the platform to work. You cannot opt out of them while using InConnect.</p>
        <ul>
          <li>
            <strong>ic_token</strong> (HttpOnly secure cookie) — your session token. Expires in 7 days
            (or 60 days if you chose "Remember this device"). HttpOnly means JavaScript cannot read it —
            this protects you from certain attacks.
          </li>
          <li>
            <strong>ic_refresh</strong> (HttpOnly secure cookie) — your refresh token for silent session renewal.
            Path-restricted to the auth endpoint.
          </li>
          <li>
            <strong>localStorage: ic_lang</strong> — your language preference (en/fr/sw/rw/de). Not personal data.
          </li>
          <li>
            <strong>localStorage: ic_dismissed_announcement_[id]</strong> — records which announcement banners
            you have dismissed. Contains only an ID, not personal data.
          </li>
          <li>
            <strong>localStorage: ic_dismissed_ad_[id]</strong> — records dismissed ad bar sessions.
            Contains only an ID.
          </li>
        </ul>
      </section>

      <section>
        <h2>3. Analytics storage</h2>
        <p>InConnect logs your activity server-side in the activity_logs table. This is not a cookie —
          it is a server record tied to your account. It records what actions you take, when, and from
          which session. This is used to operate the platform and, if you consented, to improve AI features.</p>
        <p>We do not use client-side analytics scripts (no Google Analytics, no Mixpanel, no Hotjar).
          All analytics are derived from server-side logs that you can request access to under your
          data rights.</p>
      </section>

      <section>
        <h2>4. How to control storage</h2>
        <p>You can clear cookies and localStorage at any time through your browser settings. Clearing
          ic_token will log you out. Clearing localStorage preferences will reset your language and
          banner dismissal state — this causes no harm to your account.</p>
        <p>To request deletion of server-side activity logs, use Controls → Privacy → Request data erasure,
          or email <a href="mailto:dpo@inconnect.com">dpo@inconnect.com</a>.</p>
      </section>

      <section>
        <h2>5. Third-party storage</h2>
        <p>InConnect currently has no third-party cookies. If this changes — for example, if we add an
          embedded payment widget or video player — we will update this policy and notify you before
          the change takes effect.</p>
      </section>

    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { api }             from '@/utils/api.js'

const version   = ref('')
const updatedAt = ref('')

onMounted(async () => {
  try {
    const res = await api.get('/api/v1/legal/policy-version/cookie')
    if (res.data) {
      version.value   = res.data.versionNumber
      updatedAt.value = new Date(res.data.publishedAt).toLocaleDateString('en-RW', {
        year: 'numeric', month: 'long', day: 'numeric',
      })
    }
  } catch {}
})
</script>
