<template>
  <van-tabbar v-model="active" fixed safe-area-inset-bottom>
    <van-tabbar-item name="home" icon="home-o" @click="router.push('/')">
      首页
    </van-tabbar-item>
    <van-tabbar-item name="shelf" icon="bookmark-o" @click="router.push('/shelf')">
      书架
    </van-tabbar-item>
  </van-tabbar>
</template>

<script setup lang="ts">
import { ref, watchEffect } from 'vue'
import { useRouter, useRoute } from 'vue-router'

const router = useRouter()
const route = useRoute()

const active = ref<'home' | 'shelf'>('home')

watchEffect(() => {
  if (route.path === '/shelf') {
    active.value = 'shelf'
  } else {
    active.value = 'home'
  }
})
</script>
