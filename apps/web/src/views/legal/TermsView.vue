<template>
  <div class="legal-page">
    <div class="legal-page__inner">
      <div class="legal-page__meta">
        <span class="text-label">Terms and Conditions</span>
        <span class="text-label" v-if="version">Version {{ version }} &middot; Last updated {{ updatedAt }}</span>
      </div>

      <h1>Terms and Conditions</h1>
      <p class="legal-page__lead">
        These terms are the agreement between you and Onnect LLC when you use InConnect.
        Please read them. They are written in plain language.
      </p>
      <p class="legal-page__operator">
        <strong>Operator:</strong> Onnect LLC, registered in Rwanda (RDB).<br>
        <strong>Contact:</strong> <a href="mailto:support@inconnect.com">support@inconnect.com</a>
      </p>

      <section>
        <h2>1. Who can use InConnect</h2>
        <p>InConnect is open to anyone aged 7 and above. Users under 16 must have a guardian-linked account
          with documented guardian consent before accessing certain features. Users under 7 are not permitted.</p>
        <p>You must provide accurate information when registering. You may not register on behalf of someone
          else or create fake accounts.</p>
      </section>

      <section>
        <h2>2. Your account</h2>
        <p>You are responsible for keeping your password secure. Do not share your account.
          If you suspect unauthorized access, change your password immediately and contact us.</p>
        <p>You may have one account per person. Duplicate accounts may be suspended without notice.</p>
      </section>

      <section>
        <h2>3. What you can do on InConnect</h2>
        <p>You may: create builds and posts, join Realms and Launchpads, complete assessments, earn certificates,
          send Sparks, participate in Kompile projects, upload Stances, and use all features available at your
          Climb level.</p>
        <p>Access to certain features (Stance/Dropcast, advanced Launchpads, Kompile payment gate) requires
          a minimum Climb level. These gates are clearly labelled.</p>
      </section>

      <section>
        <h2>4. What you may not do</h2>
        <p>You may not:</p>
        <ul>
          <li>Post content that is violent, hateful, sexually explicit, or targeted at harassing another person</li>
          <li>Post content that infringes another person's copyright or intellectual property</li>
          <li>Attempt to access another user's account or data</li>
          <li>Use automated tools to scrape, copy, or abuse the platform</li>
          <li>Impersonate InConnect, Onnect LLC, or any real person</li>
          <li>Use the platform to facilitate illegal financial transactions</li>
          <li>Attempt to defeat assessment integrity controls (copy-paste blocks, tab-switch detection)</li>
          <li>Post content that is misleading or designed to deceive other Nektizens</li>
        </ul>
        <p>Violations may result in content removal, suspension, or a permanent ban depending on severity.</p>
      </section>

      <section>
        <h2>5. Content you post</h2>
        <p>You own the content you create on InConnect. By posting it, you give Onnect LLC a limited license
          to display, store, and transmit that content to operate the platform. We do not claim ownership of
          your work.</p>
        <p>You confirm that content you post does not violate anyone else's rights. If we receive a valid
          takedown request about your content, we will notify you and give you an opportunity to respond
          before acting, unless the content presents an immediate safety risk.</p>
      </section>

      <section>
        <h2>6. Payments and Liquidity</h2>
        <p>Enrollment fees, certification fees, and Spark transfers are processed through InTouch Communications,
          a licensed payment provider. InConnect does not store your mobile money PIN or payment credentials.</p>
        <p>Payments are generally non-refundable once confirmed, except where a Launchpad is cancelled by
          the Navigator or Onnect LLC. Refund requests are reviewed within 7 business days.</p>
        <p>Your Liquidity (wallet) balance belongs to you. Withdrawals are subject to identity verification
          for amounts above the regulatory threshold. Liquidity does not earn interest.</p>
        <p>Sparks (minimum 100 RWF) are final once sent. You cannot reverse a Spark.</p>
      </section>

      <section>
        <h2>7. Assessments and certificates</h2>
        <p>Assessments must be completed by you personally. Using AI assistance, sharing questions, or
          attempting to circumvent integrity controls is grounds for immediate disqualification and
          possible account suspension.</p>
        <p>Certificates issued by InConnect are digitally signed. They can be verified using the public key
          published on the platform. InConnect certificates reflect completion of the specific Launchpad
          programme — they are not equivalent to government-issued qualifications unless stated otherwise.</p>
      </section>

      <section>
        <h2>8. Moderation and enforcement</h2>
        <p>Architects (admins) and Moderators review reported content. Actions include: content removal,
          warning, temporary suspension (days to weeks), or permanent ban. Serious violations (criminal content,
          identity fraud, financial abuse) are referred to the relevant authorities.</p>
        <p>You may appeal any moderation decision by emailing
          <a href="mailto:support@inconnect.com">support@inconnect.com</a> within 14 days.</p>
      </section>

      <section>
        <h2>9. Availability and changes</h2>
        <p>We aim to keep InConnect available at all times. We cannot guarantee 100% uptime. Planned maintenance
          will be announced on status.inconnect.com. We are not liable for losses caused by downtime.</p>
        <p>We may add, change, or remove features at any time. Where a change removes a feature you paid for,
          we will provide reasonable notice and a fair resolution.</p>
      </section>

      <section>
        <h2>10. Intellectual property</h2>
        <p>InConnect, the InConnect logo, the design system, and all platform code are owned by Onnect LLC.
          You may not copy, reproduce, or distribute them without written permission.</p>
        <p>The platform name, Nektizen terminology, and feature names (Kompile, Stance, Sparks, Liquidity, etc.)
          are trademarks of Onnect LLC.</p>
      </section>

      <section>
        <h2>11. Limitation of liability</h2>
        <p>InConnect is provided as-is. Onnect LLC is not liable for: loss of data, loss of earnings, business
          interruption, or any indirect losses arising from your use of the platform, to the maximum extent
          permitted by Rwandan law.</p>
        <p>Our total liability for any direct loss is limited to the amount you paid to InConnect in the
          3 months before the event giving rise to the claim.</p>
      </section>

      <section>
        <h2>12. Dispute resolution</h2>
        <p>If you have a dispute with InConnect, contact us first at
          <a href="mailto:support@inconnect.com">support@inconnect.com</a>. We will try to resolve it within
          14 business days. If we cannot resolve it, disputes are subject to the laws of Rwanda and the
          jurisdiction of Rwandan courts.</p>
      </section>

      <section>
        <h2>13. Changes to these terms</h2>
        <p>We will notify you at least 14 days before any material change to these terms, by email and
          in-platform banner. Your continued use of InConnect after that date means you accept the updated terms.</p>
      </section>

      <section>
        <h2>14. Contact</h2>
        <p>
          Onnect LLC — InConnect<br>
          <a href="mailto:support@inconnect.com">support@inconnect.com</a>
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
    const res = await api.get('/api/v1/legal/policy-version/terms')
    if (res.data) {
      version.value   = res.data.versionNumber
      updatedAt.value = new Date(res.data.publishedAt).toLocaleDateString('en-RW', {
        year: 'numeric', month: 'long', day: 'numeric',
      })
    }
  } catch {}
})
</script>
