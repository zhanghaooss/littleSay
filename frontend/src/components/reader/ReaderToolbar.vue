<template>
  <Transition name="toolbar">
    <div v-if="visible" class="reader-toolbar">
      <!-- Top bar -->
      <div class="toolbar-top">
        <van-icon
          name="arrow-left"
          class="toolbar-btn"
          @click="emit('back')"
        />
        <span class="toolbar-title ellipsis">{{ title }}</span>
        <div class="toolbar-actions">
          <van-icon
            name="list-switch"
            class="toolbar-btn"
            @click="emit('openToc')"
          />
          <van-icon
            name="setting-o"
            class="toolbar-btn"
            @click="emit('openSettings')"
          />
        </div>
      </div>

      <!-- Bottom bar -->
      <div class="toolbar-bottom">
        <van-button
          size="small"
          plain
          class="toolbar-chapter-btn"
          @click="emit('prev')"
        >
          上一章
        </van-button>
        <van-button
          size="small"
          plain
          type="primary"
          class="toolbar-chapter-btn"
          @click="emit('next')"
        >
          下一章
        </van-button>
      </div>
    </div>
  </Transition>
</template>

<script setup lang="ts">
defineProps<{
  visible: boolean
  title: string
}>()

const emit = defineEmits<{
  prev: []
  next: []
  openToc: []
  openSettings: []
  back: []
}>()
</script>

<style scoped>
.reader-toolbar {
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 200;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}

.toolbar-top,
.toolbar-bottom {
  pointer-events: all;
  background-color: var(--reader-toolbar-bg, rgba(0, 0, 0, 0.85));
  color: var(--reader-toolbar-color, #ffffff);
  display: flex;
  align-items: center;
}

.toolbar-top {
  padding: calc(env(safe-area-inset-top) + 8px) 16px 12px;
  gap: 12px;
}

.toolbar-bottom {
  padding: 12px 16px;
  padding-bottom: calc(12px + env(safe-area-inset-bottom));
  justify-content: space-around;
  gap: 16px;
}

.toolbar-btn {
  font-size: 22px;
  cursor: pointer;
  padding: 4px;
  color: inherit;
  min-width: 44px;
  min-height: 44px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.toolbar-title {
  flex: 1;
  font-size: 16px;
  font-weight: 500;
  text-align: center;
}

.toolbar-actions {
  display: flex;
  gap: 4px;
}

.toolbar-chapter-btn {
  flex: 1;
  min-height: 44px;
}

/* Transition */
.toolbar-enter-active,
.toolbar-leave-active {
  transition: opacity 0.2s ease;
}

.toolbar-enter-from,
.toolbar-leave-to {
  opacity: 0;
}
</style>
