<template>
  <AuthCard :title="$t('auth2.welcome', { siteName })">
    <template #description>
      <i18n-t keypath="auth2.loginSub" tag="span" scope="global">
        <template #domain><span class="font-mono text-y-text">{{ exampleDomain }}</span></template>
      </i18n-t>
    </template>

    <div class="flex flex-col gap-4">
        <OAuthButtons :oauth="siteConfigStore.oauth" :api-base="apiBase" />
    </div>

    <template #footer>
      <p class="text-sm text-y-muted">
        {{ $t('auth2.noAccount') }}
        <router-link to="/register" class="font-medium text-y-mint-text hover:underline">{{ $t('auth2.register') }}</router-link>
      </p>
      <AuthLegal />
    </template>
  </AuthCard>
</template>

<script setup>
import { computed } from 'vue'
import { useSiteConfigStore } from '../stores/siteConfig'
import AuthCard from '../components/ui/AuthCard.vue'
import OAuthButtons from '../components/ui/OAuthButtons.vue'
import AuthLegal from '../components/auth/AuthLegal.vue'

// 登录仅支持 NodeLoc OAuth
const siteConfigStore = useSiteConfigStore()
const apiBase = import.meta.env.VITE_API_BASE_URL || ''

const siteName = computed(() => siteConfigStore.siteName || '乐子Domain')
const exampleDomain = 'myproject.feok.uk'
</script>
