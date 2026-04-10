<template>
  <div class="legal-page">
    <div class="legal-page__inner">
      <div class="legal-page__meta">
        <span class="text-label">AI Data Usage Policy</span>
        <span class="text-label" v-if="version">Version {{ version }} &middot; Last updated {{ updatedAt }}</span>
      </div>

      <h1>AI Data Usage Policy</h1>
      <p class="legal-page__lead">
        InConnect uses AI features to improve your learning experience. This policy explains exactly
        what data is involved, what is never used, and how you stay in control.
      </p>
      <p class="legal-page__operator">
        <strong>Contact:</strong> <a href="mailto:support@inconnect.com">support@inconnect.com</a><br>
        <strong>DPO:</strong> <a href="mailto:dpo@inconnect.com">dpo@inconnect.com</a>
      </p>

      <section>
        <h2>1. What this policy covers</h2>
        <p>This policy covers how InConnect uses your data to train, improve, and operate AI features —
          including behavioral pattern analysis, skill matching, and future AI-assisted writing tools
          (Kompile polish, FAQtor suggestions). It is separate from the Privacy Policy, which covers
          all data collection.</p>
        <p>AI training consent is separate from general terms acceptance. You can use InConnect fully
          without consenting to AI training use.</p>
      </section>

      <section>
        <h2>2. What data is used for AI training</h2>
        <p>If you consent to AI training use, the following data may be analyzed:</p>
        <ul>
          <li>Your activity logs — what features you use, in what order, for how long</li>
          <li>Your pursuit selection and Climb level progression</li>
          <li>Your assessment responses (aggregated patterns only — not individual answers linked to your name)</li>
          <li>Build and post engagement patterns (reactions received, views, time-to-completion)</li>
        </ul>
        <p>This data is used to generate behavioral profiles that help InConnect match Nektizens
          with relevant opportunities — anonymously. No raw text of your builds or posts is used
          in model training.</p>
      </section>

      <section>
        <h2>3. What data is never used for AI</h2>
        <p>The following data is never used for AI training under any circumstances:</p>
        <ul>
          <li>Your name, email address, phone number, or national ID</li>
          <li>Your financial transaction details</li>
          <li>Data from users under 16 (unless separate, documented guardian consent is given)</li>
          <li>Private messages or direct communications</li>
          <li>Assessment answers in raw, individually-identifiable form</li>
          <li>Data from users who have opted out</li>
        </ul>
      </section>

      <section>
        <h2>4. External AI models — what happens when you use them</h2>
        <p>InConnect's Kompile polish feature and future AI tools may route requests to external AI providers
          (such as Anthropic or similar). When this happens:</p>
        <ul>
          <li>Only the specific text you submit for that action is sent — not your profile or history</li>
          <li>Your name and personal details are stripped before any external request is made</li>
          <li>External providers process your text under their own privacy policies — we select providers
            who commit to not training on user inputs</li>
          <li>You are always told when an AI provider is being used for a specific action</li>
        </ul>
      </section>

      <section>
        <h2>5. How to opt in</h2>
        <p>AI training consent is offered at registration — Step 3, the checkbox labelled
          "I agree my activity may help improve InConnect AI features." You can also opt in at any
          time from Controls → Privacy → AI training consent.</p>
        <p>Opting in is voluntary. Your access to InConnect does not depend on it.</p>
      </section>

      <section>
        <h2>6. How to opt out</h2>
        <p>Go to Controls → Privacy → AI training consent → toggle off. Your opt-out is recorded
          immediately. Within 30 days, your previously collected activity data used for training
          purposes will be anonymized — the records will remain for platform function but will no
          longer be associated with your identity in any AI training context.</p>
        <p>Opting out does not delete your account or affect your platform access.</p>
      </section>

      <section>
        <h2>7. Your rights over AI-processed data</h2>
        <p>Under Rwanda Law No. 058/2021 and the emerging AI governance frameworks across East Africa
          and the EU, you have the right to:</p>
        <ul>
          <li>Know whether your data has been used in AI training</li>
          <li>Request that your data be excluded from future training</li>
          <li>Request anonymization of past training data</li>
          <li>Not be subject to a fully automated decision that significantly affects you without
            a human review option</li>
        </ul>
        <p>To exercise these rights, email <a href="mailto:dpo@inconnect.com">dpo@inconnect.com</a>.</p>
      </section>

      <section>
        <h2>8. How automated decisions affect you</h2>
        <p>InConnect uses behavioral analysis to personalize your feed, suggest Realms, and surface
          career opportunities. These are recommendations — they do not block you from accessing
          any feature. No automated decision on InConnect will deny you a certificate, fail your
          assessment, or restrict your account without a human Architect being involved.</p>
        <p>If you believe an automated recommendation is wrong or harmful, you can flag it in Controls
          or email <a href="mailto:support@inconnect.com">support@inconnect.com</a>.</p>
      </section>

      <section>
        <h2>9. Contact</h2>
        <p>
          AI Data concerns: <a href="mailto:dpo@inconnect.com">dpo@inconnect.com</a><br>
          General support: <a href="mailto:support@inconnect.com">support@inconnect.com</a>
        </p>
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
    const res = await api.get('/api/v1/legal/policy-version/ai_usage')
    if (res.data) {
      version.value   = res.data.versionNumber
      updatedAt.value = new Date(res.data.publishedAt).toLocaleDateString('en-RW', {
        year: 'numeric', month: 'long', day: 'numeric',
      })
    }
  } catch {}
})
</script>
