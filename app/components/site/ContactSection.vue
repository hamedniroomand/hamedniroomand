<script setup lang="ts">
  import { githubUrl, linkLabel, mailtoUrl } from '#shared/cv/links';
  import { COPY, fill } from '~/data/copy';

  defineProps<{ num: string; heat: number }>();

  const { links, location, remote } = useCv().profile;
  const github = githubUrl(links.github);
  const place = [
    `${location.city}, ${location.country}`,
    location.tz,
    remote ? 'Remote' : undefined,
  ]
    .filter(Boolean)
    .join(' · ');

  const { form, state, error, errors, submit } = useContactForm();
  const { copy, copied } = useClipboard();
  const copyFailed = ref(false);
  const copyStatus = computed(() => {
    if (copied.value) return fill(COPY.feedback.copied, { n: links.email.length });
    return copyFailed.value ? COPY.feedback.failed : '';
  });
  const siteKey = useRuntimeConfig().public.turnstile.siteKey;
  /** Turnstile loads a third-party script, so the widget waits until a visitor starts to write. */
  const started = ref(false);
  const checkFailed = ref(false);
  const formEl = ref<HTMLFormElement | null>(null);
  const sentEl = ref<HTMLElement | null>(null);
  const widget = ref<{ reset: () => void } | null>(null);
  const verified = computed(() => !siteKey || form.turnstileToken !== '');
  const sending = computed(() => state.value === 'sending');

  /** A visitor can reach the form before the scripts do. The focus they gave still counts. */
  onMounted(() => {
    if (formEl.value?.contains(document.activeElement)) started.value = true;
  });

  async function copyEmail(): Promise<void> {
    copyFailed.value = !(await copy(links.email));
  }

  async function onSubmit(): Promise<void> {
    const sent = await submit();
    await nextTick();
    if (sent) {
      sentEl.value?.focus();
      return;
    }
    widget.value?.reset();
    focusContactError(formEl.value);
  }
</script>

<template>
  <section
    id="contact"
    class="sec wrap"
    aria-labelledby="contact-section-title"
    data-heat
    :style="{ '--heat': heat }"
    data-src="content/profile.json"
    data-cmd="contact"
  >
    <SectionHead
      :num="num"
      kicker="contact"
      title-id="contact-section-title"
      :title="COPY.contact.title"
      :intro="COPY.contact.intro"
    />

    <div class="contact">
      <div class="contact__direct">
        <dl class="contact__details">
          <div>
            <dt>Email</dt>
            <dd>
              <a :href="mailtoUrl(links.email)">{{ links.email }}</a>
              <button
                type="button"
                class="contact__copy"
                @click="copyEmail"
              >
                {{ copied ? 'Copied' : 'Copy' }}<span class="visually-hidden"> email address</span>
              </button>
              <span
                class="contact__copied"
                aria-live="polite"
                >{{ copyStatus }}</span
              >
            </dd>
          </div>
          <div>
            <dt>LinkedIn</dt>
            <dd>
              <a
                :href="links.linkedin"
                target="_blank"
                rel="noopener"
                >{{ linkLabel(links.linkedin) }}</a
              >
            </dd>
          </div>
          <div>
            <dt>GitHub</dt>
            <dd>
              <a
                :href="github"
                target="_blank"
                rel="noopener"
                >{{ linkLabel(github) }}</a
              >
            </dd>
          </div>
          <div>
            <dt>Location</dt>
            <dd>{{ place }}</dd>
          </div>
        </dl>
        <TimeOverlap class="contact__overlap" />
      </div>

      <form
        ref="formEl"
        class="contact__form"
        novalidate
        @focusin="started = true"
        @input="started = true"
        @submit.prevent="onSubmit"
      >
        <template v-if="state !== 'sent'">
          <ContactField
            v-for="field in CONTACT_FIELDS"
            :key="field.name"
            v-model="form[field.name]"
            v-bind="field.attrs"
            :name="field.name"
            :label="COPY.contact.labels[field.name]"
            :multiline="field.multiline"
            :error="errors[field.name]"
            stacked
          />
          <input
            v-model="form.website"
            class="visually-hidden"
            type="text"
            name="website"
            tabindex="-1"
            autocomplete="off"
            aria-hidden="true"
          />
          <TurnstileWidget
            v-if="siteKey && started"
            ref="widget"
            v-model="form.turnstileToken"
            :site-key="siteKey"
            @failed="checkFailed = $event"
          />
          <p
            v-if="error"
            class="contact__error"
            role="alert"
            tabindex="-1"
          >
            {{ error }}
          </p>
          <button
            type="submit"
            class="btn"
            :disabled="sending || !verified"
          >
            {{ sending ? COPY.contact.sending : COPY.contact.button }}
            <span aria-hidden="true">→</span>
          </button>
          <p
            v-if="checkFailed"
            class="contact__error"
            role="alert"
            tabindex="-1"
          >
            {{ fill(COPY.contact.spamFailed, { email: links.email }) }}
          </p>
        </template>
        <p
          v-else
          ref="sentEl"
          class="contact__ok"
          role="status"
          tabindex="-1"
        >
          {{ COPY.contact.success }}
        </p>
      </form>
    </div>
  </section>
</template>

<style scoped>
  .contact {
    display: grid;
    grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
    gap: clamp(2rem, 5vw, 5rem);
    align-items: start;
  }

  .contact__details {
    margin: 0;
    border-top: 1px solid var(--border-strong);
  }

  .contact__details > div {
    display: grid;
    grid-template-columns: 6rem minmax(0, 1fr);
    gap: var(--space-4);
    padding-block: 0.8rem;
    border-bottom: 1px solid var(--border);
  }

  .contact__details dt {
    padding-top: 0.2em;
    color: var(--fg-dim);
    font-family: var(--font-mono);
    font-size: var(--text-2xs);
    font-stretch: var(--mono-label);
    letter-spacing: var(--tracking-label);
    text-transform: uppercase;
  }

  .contact__details dd {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px var(--space-3);
    margin: 0;
    overflow-wrap: anywhere;
  }

  .contact__details a {
    color: var(--fg);
    text-decoration-color: var(--border-strong);
  }

  .contact__details a:hover {
    color: var(--cold);
    text-decoration-color: currentcolor;
  }

  .contact__copy {
    min-height: 28px;
    padding: 2px 9px;
    border: 1px solid var(--border-strong);
    border-radius: var(--radius-md);
    background: transparent;
    color: var(--fg-dim);
    font-family: var(--font-mono);
    font-size: var(--text-3xs);
    cursor: pointer;
  }

  .contact__copy:hover {
    border-color: var(--fg);
    color: var(--fg);
  }

  .contact__copied {
    color: var(--cold);
    font-family: var(--font-mono);
    font-size: var(--text-3xs);
  }

  .contact__overlap {
    margin-top: var(--space-8);
  }

  .contact__form {
    display: grid;
    gap: var(--space-4);
    padding: clamp(1.25rem, 0.8rem + 2vw, 2.25rem);
    border: 1px solid var(--border-strong);
    border-radius: var(--radius-lg);
    background: var(--bg-elev);
  }

  .contact__form :deep(.field span) {
    font-family: var(--font-mono);
    font-size: var(--text-2xs);
    font-stretch: var(--mono-label);
    letter-spacing: var(--tracking-label);
    text-transform: uppercase;
  }

  .contact__form :deep(.field input),
  .contact__form :deep(.field textarea) {
    padding: 0.7rem 0.8rem;
    border-color: var(--border-strong);
    border-radius: var(--radius-md);
    font-size: var(--text-md);
  }

  .contact__form .btn {
    justify-self: start;
  }

  .contact__error {
    margin: 0;
    color: var(--error);
    font-size: var(--text-sm);
  }

  .contact__ok {
    margin: 0;
    padding: var(--space-8) 0;
    color: var(--cold);
    font-family: var(--font-mono);
    font-size: var(--text-md);
    line-height: 1.6;
  }

  @media (max-width: 900px) {
    .contact {
      grid-template-columns: minmax(0, 1fr);
    }
  }

  @media (max-width: 520px) {
    .contact__form .btn {
      justify-self: stretch;
    }
  }
</style>
