<script setup lang="ts">
import { profile, skillGroups } from '~/data/profile'

defineProps<{ classic?: boolean }>()
defineEmits<{ projects: [] }>()

const { open, message } = useDesktop()
const contacts = {
  email: { value: profile.email, action: 'Скопировать почту' },
  telegram: { value: profile.telegram.handle, action: 'Скопировать Telegram' },
}
const copying = ref('')

async function copy(value: string) {
  if (copying.value) {
    return
  }
  copying.value = value
  message.value = ''
  try {
    await navigator.clipboard.writeText(value)
    message.value = 'Скопировано — ' + value
  } catch {
    message.value = 'Не удалось скопировать. Проверьте доступ к буферу обмена.'
  } finally {
    copying.value = ''
  }
}
</script>

<template>
  <div class="hero">
    <div>
      <small>{{ profile.role }}</small>
      <h1>{{ profile.name }}</h1>
      <p>{{ profile.bio }}</p>
      <div class="row">
        <button class="primary" @click="classic ? $emit('projects') : open('projects')">
          Проекты
        </button>
        <a :href="profile.github" target="_blank" rel="noopener">GitHub ↗</a>
      </div>
      <div class="contacts">
        <div v-for="(contact, type) in contacts" :key="type" class="contact">
          <a v-if="type === 'email'" :href="'mailto:' + profile.email">
            <svg viewBox="0 0 20 20" aria-hidden="true">
              <rect x="2" y="4" width="16" height="12" rx="2" />
              <path d="m3 6 7 5 7-5" />
            </svg>
            {{ profile.email }}
          </a>
          <a v-else :href="profile.telegram.url" target="_blank" rel="noopener">
            <svg viewBox="0 0 20 20" aria-hidden="true">
              <path d="m2 9 16-6-3 14-6-5 5-5-7 4Z" />
            </svg>
            Telegram {{ profile.telegram.handle }} ↗
          </a>
          <button
            :aria-label="contact.action"
            :title="contact.action"
            :aria-busy="copying === contact.value"
            :aria-disabled="Boolean(copying)"
            @click="copy(contact.value)"
          >
            <svg viewBox="0 0 20 20" aria-hidden="true">
              <rect x="7" y="7" width="10" height="11" rx="2" />
              <path d="M12 5V4a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2" />
            </svg>
          </button>
        </div>
      </div>
    </div>
    <ComputerArt />
    <dl class="skills" aria-label="Стек технологий">
      <div v-for="(skills, label) in skillGroups" :key="label">
        <dt>{{ label }}</dt>
        <dd>{{ skills.join(' · ') }}</dd>
      </div>
    </dl>
  </div>
</template>

<style scoped>
.hero {
  display: grid;
  grid-template-columns: minmax(0, 5fr) minmax(0, 3fr);
  align-content: center;
  gap: 16px 24px;
  padding: 0;
  overflow-wrap: anywhere;
}

.hero small {
  display: block;
  font: 14px/20px var(--mono);
  letter-spacing: 0.04em;
}

.hero h1 {
  margin: 4px 0 12px;
  font-size: clamp(36px, 6cqw, 60px);
  line-height: 1;
}

.hero p {
  margin: 0 0 16px;
  font: 15px/1.48 system-ui;
}

.hero .row > * {
  padding: 10px clamp(12px, 1.5cqw, 16px);
  font-size: 14px;
  line-height: 20px;
}

.contacts {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 20px;
  margin-top: 12px;
}

.contact {
  display: flex;
  align-items: center;
  min-width: 0;
  gap: 6px;
}

.contact button {
  display: grid;
  place-items: center;
  flex: none;
  padding: 6px;
  color: var(--sub);
  background: transparent;
}

.contact button svg {
  stroke: currentColor;
}

.contact button:is(:hover, :focus-visible) {
  background: var(--card);
  color: var(--mint);
}

.contact button[aria-busy='true'] {
  cursor: progress;
}

.contacts a {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  min-height: 28px;
  padding: 0;
  background: transparent;
  font: 14px/1.4 system-ui;
}

.contacts svg {
  flex: none;
  width: 18px;
  height: 18px;
  stroke: var(--mint);
  stroke-width: 1.5;
  stroke-linejoin: round;
  fill: none;
}

.contacts a:is(:hover, :focus-visible) {
  color: var(--mint);
  text-decoration: underline;
  text-underline-offset: 4px;
  box-shadow: none;
  filter: none;
}

.skills {
  grid-column: 1 / -1;
  display: grid;
  grid-template-columns: 1.6fr 1fr 1.3fr;
  gap: 16px;
  margin: 0;
  padding-top: 16px;
  border-top: 1px solid var(--line);
  color: var(--sub);
  font: 14px/20px system-ui;
}

.skills > div + div {
  border-left: 1px solid var(--line);
  padding-left: 16px;
}

.skills dt {
  margin-bottom: 4px;
  color: var(--text);
  font-weight: 600;
}

.skills dd {
  margin: 0;
}

@container (max-width: 760px) {
  .hero {
    grid-template-columns: minmax(0, 1fr);
    gap: 20px;
  }

  .contacts a {
    min-height: 40px;
  }

  .contact button {
    padding: 11px;
  }

  .skills {
    grid-row: 2;
    grid-template-columns: minmax(0, 1fr);
  }

  .skills > div + div {
    border-left: 0;
    padding-left: 0;
  }
}
</style>
