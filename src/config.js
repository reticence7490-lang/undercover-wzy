/**
 * 运行时配置。
 *
 * 密钥不再写死在源码里，改为从环境变量读取（Vue CLI 5 的 VUE_APP_ 前缀）：
 *   VUE_APP_DIFY_API_URL=http://localhost/v1
 *   VUE_APP_DIFY_API_KEY=app-xxxxxxxx
 *
 * 没配 Dify 时游戏不会报错，会自动切到「本地 AI 模式」——
 * 由 src/ai/localEngine.js 在浏览器里直接生成发言和投票，单机也能玩。
 */

const env = (import.meta && import.meta.env) || {}

export const DIFY_API_URL = String(env.VUE_APP_DIFY_API_URL || '').trim()

export const DIFY_API_KEY = String(env.VUE_APP_DIFY_API_KEY || '').trim()

/** 只有地址和密钥都齐了才走 Dify，否则本地兜底 */
export const HAS_DIFY = Boolean(DIFY_API_URL && DIFY_API_KEY)

/** 界面上用的一行说明 */
export const AI_MODE_LABEL = HAS_DIFY ? 'Dify AI 模式' : '本地 AI 模式（未配置 Dify）'
