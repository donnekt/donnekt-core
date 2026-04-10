<template>
  <div class="legal-page">
    <div class="legal-page__inner">
      <div class="legal-page__meta">
        <span class="text-label">Privacy Policy</span>
        <span class="text-label" v-if="version">Version {{ version }} &middot; Last updated {{ updatedAt }}</span>
      </div>

      <h1>Privacy Policy</h1>
      <p class="legal-page__lead">
        This policy explains what information InConnect collects about you, why we collect it,
        how we use it, and what rights you have over it. It is written in plain language.
      </p>
      <p class="legal-page__operator">
        <strong>Operator:</strong> Onnect LLC, registered in Rwanda (Rwanda Development Board).<br>
        <strong>Platform:</strong> InConnect (inconnect.com).<br>
        <strong>Infrastructure:</strong> Hostinger UAB, Vilnius, Lithuania (EU — data processed under Standard Contractual Clauses).<br>
        <strong>Contact:</strong> <a href="mailto:support@inconnect.com">support@inconnect.com</a><br>
        <strong>Data Protection Officer:</strong> <a href="mailto:dpo@inconnect.com">dpo@inconnect.com</a>
      </p>

      <section>
        <h2>1. Who this policy applies to</h2>
        <p>This policy applies to every person who uses InConnect — including visitors who have not registered,
          registered Nektizens, Navigators (instructors), and Architects (admins). It applies regardless of
          your country, but we note specific obligations for users in Rwanda, Kenya, Uganda, Tanzania, and Burundi
          where relevant.</p>
        <p>InConnect serves users from age 7. Users under 16 require a linked guardian account.
          Children's data receives additional protections described in section 6.</p>
      </section>

      <section>
        <h2>2. What information we collect and why</h2>

        <h3>Identity and account data</h3>
        <p>We collect your first name, last name, username, email address, and password (stored as a one-way hash —
          never in readable form). We collect your phone number for SMS notifications. We collect your date of birth
          to apply age-appropriate protections. Nationality and city are optional.</p>
        <p><em>Legal basis:</em> Contract (you cannot have an account without these). Consent (optional fields).</p>

        <h3>Profile and career data</h3>
        <p>Your tagline, current role, skills, learning goals, educational history, and social links.
          All voluntary after registration.</p>
        <p><em>Legal basis:</em> Consent.</p>

        <h3>Activity and behavioral data</h3>
        <p>Every action you take on InConnect is logged — what you view, post, react to, and how long you spend.
          This includes your IP address and session identifier. We use this to operate the platform, prevent fraud,
          and — if you consent separately — to improve our AI features.</p>
        <p><em>Legal basis:</em> Contract (platform function). Legitimate interest (security). Consent (AI training).</p>

        <h3>Financial data</h3>
        <p>Payment amounts, mobile money transaction references, and invoice records. We never store card numbers
          or mobile money PINs. Payments go through InTouch Communications, a licensed payment gateway.
          Financial records are kept permanently as required by Rwanda Revenue Authority tax compliance rules.</p>
        <p><em>Legal basis:</em> Legal obligation. Contract.</p>

        <h3>National ID</h3>
        <p>We only ask for your national ID number when required for financial transactions above a regulatory
          threshold. It is stored as a one-way hash — we cannot read it back. It is never displayed on screen.</p>
        <p><em>Legal basis:</em> Legal obligation.</p>
      </section>

      <section>
        <h2>3. How we use your information</h2>
        <p>We use your information to:</p>
        <ul>
          <li>Create and maintain your account</li>
          <li>Deliver the training, assessment, and career features you signed up for</li>
          <li>Send you notifications about your activity, payments, and account security</li>
          <li>Verify your identity for financial transactions</li>
          <li>Detect fraud, abuse, and unauthorized access</li>
          <li>Generate certificates and invoices</li>
          <li>Meet our tax and regulatory obligations under Rwandan law</li>
          <li>Improve InConnect's AI features — only if you gave explicit consent at registration or in Controls</li>
        </ul>
        <p>We do not use your information for advertising. We do not sell your data to third parties.
          We do not use your data for any purpose not listed here without first asking for your consent.</p>
      </section>

      <section>
        <h2>4. Who we share your information with</h2>
        <p>We share data only where necessary to operate the platform:</p>
        <ul>
          <li><strong>Hostinger UAB (Lithuania/EU)</strong> — our server infrastructure. Data is processed under
            Standard Contractual Clauses aligned with Rwanda's cross-border transfer requirements.</li>
          <li><strong>InTouch Communications (Rwanda)</strong> — SMS delivery and mobile money payments.</li>
          <li><strong>Resend (USA)</strong> — email delivery. Only your email address and the email content are
            shared. Resend does not use this for advertising.</li>
          <li><strong>Rwanda Revenue Authority</strong> — tax-required financial records when legally obligated.</li>
          <li><strong>NCSA (Rwanda)</strong> — security incident reports as required by law.</li>
        </ul>
        <p>We never share your data with advertisers, data brokers, or any party for commercial purposes.</p>
      </section>

      <section>
        <h2>5. How long we keep your data</h2>
        <p>Your account data is kept while your account is active. If you request account deletion, your data
          is scheduled for permanent removal 4 years after your request, to preserve audit integrity
          (required by Rwanda Law No. 058/2021). You will see a message that your account is closed immediately —
          the delay applies only to the underlying data records.</p>
        <p>Financial audit records are kept permanently as required by the Rwanda Revenue Authority.</p>
        <p>Security audit logs are kept for 7 years.</p>
        <p>If you opt out of AI training, your activity data used for training purposes is anonymized within 30 days.</p>
      </section>

      <section>
        <h2>6. Children's data</h2>
        <p>Users under 16 require a verified guardian account. The guardian must give explicit consent before
          a child account is activated. Child accounts have restricted features — no financial transactions,
          no public builds without guardian approval, and no AI training data collection without separate
          documented guardian consent.</p>
        <p>We never show behavioral advertising to users under 18. We never profile children for commercial purposes.</p>
      </section>

      <section>
        <h2>7. Your rights</h2>
        <p>Under Rwanda Law No. 058/2021, Kenya DPA 2019, Uganda DPPA 2019, and EU GDPR (for EU users),
          you have the right to:</p>
        <ul>
          <li><strong>Access</strong> — request a copy of all data we hold about you</li>
          <li><strong>Rectification</strong> — correct inaccurate data</li>
          <li><strong>Erasure</strong> — request deletion of your data (subject to legal retention obligations)</li>
          <li><strong>Portability</strong> — receive your data in a machine-readable format</li>
          <li><strong>Restriction</strong> — ask us to pause processing while a dispute is resolved</li>
          <li><strong>Objection</strong> — object to processing based on legitimate interest</li>
          <li><strong>AI opt-out</strong> — stop your data being used for AI training at any time from Controls</li>
        </ul>
        <p>To exercise any of these rights, go to Controls → Privacy, or email
          <a href="mailto:dpo@inconnect.com">dpo@inconnect.com</a>.
          We will respond within 30 days as required by law.</p>
      </section>

      <section>
        <h2>8. Security</h2>
        <p>Your password is hashed using bcrypt (cost factor 12) — we cannot recover it.
          Sessions use secure, HttpOnly cookies. All connections are encrypted using TLS.
          Every login, failed login, and suspicious action is logged to an immutable audit table.
          We report security incidents to Rwanda's NCSA within 72 hours of discovery.</p>
      </section>

      <section>
        <h2>9. Cross-border data transfers</h2>
        <p>InConnect stores data on Hostinger servers in Lithuania (EU). This is a cross-border transfer of
          Rwandan citizen data. We comply with this under Standard Contractual Clauses (SCCs) as accepted
          by Rwanda's data protection framework. We are actively monitoring the feasibility of data residency
          within Rwanda and will migrate when a viable option exists.</p>
      </section>

      <section>
        <h2>10. Data breach response</h2>
        <p>If a breach affecting your personal data occurs, we will notify the NCSA within 72 hours.
          If the breach poses a high risk to you personally, we will notify you directly by email within
          the same window. We will tell you what happened, what data was affected, and what we are doing
          about it.</p>
      </section>

      <section>
        <h2>11. Changes to this policy</h2>
        <p>If we make material changes to this policy, we will notify you by email and show a banner
          in the platform at least 14 days before the change takes effect. Your continued use after that
          date means you accept the updated policy. We keep a version history — you can always ask for
          a previous version.</p>
      </section>

      <section>
        <h2>12. Contact</h2>
        <p>
          General: <a href="mailto:support@inconnect.com">support@inconnect.com</a><br>
          Data Protection Officer: <a href="mailto:dpo@inconnect.com">dpo@inconnect.com</a><br>
          Supervisory authority (Rwanda): <a href="https://ncsa.rw" target="_blank" rel="noopener">ncsa.rw</a>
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
    const res = await api.get('/api/v1/legal/policy-version/privacy')
    if (res.data) {
      version.value   = res.data.versionNumber
      updatedAt.value = new Date(res.data.publishedAt).toLocaleDateString('en-RW', {
        year: 'numeric', month: 'long', day: 'numeric',
      })
    }
  } catch {}
})
</script>
