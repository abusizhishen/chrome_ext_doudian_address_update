import { post } from "~src/background/api"
import { isTrialValid } from "~src/background/trial"

import { echo } from "./db"

echo("Background script started")

let mainTabId: number | null = null
let openedTabs: number[] = []

/**
 * ============== 业务处理函数（Handlers） ==============
 * 这里全部保持“纯函数风格 + 可同步/异步混用”
 */

const apiCall = async (message) => {
  const { url, body } = message.data
  return post(url, body)
}

const activeTab = async (message, sender) => {
  await chrome.tabs.update(sender.tab.id, { active: true })
  return true
}

const openTab = async (message, sender) => {
  mainTabId = sender.tab.id

  const tab = await chrome.tabs.create({ url: message.url })
  openedTabs.push(tab.id)

  return { openedTabId: tab.id }
}

const closeTab = async (message, sender) => {
  const tabId = sender.tab.id

  if (!openedTabs.includes(tabId)) {
    return { closed: false, reason: "not_in_opened_tabs" }
  }

  await chrome.tabs.remove(tabId)

  if (mainTabId) {
    await chrome.tabs.sendMessage(mainTabId, {
      type: "tabClose",
      data: message.data
    })
  }

  // 从数组里移除
  openedTabs = openedTabs.filter((id) => id !== tabId)

  return { closed: true, tabId }
}

const isInTabs = async (message, sender) => {
  return { isInTabs: openedTabs.includes(sender.tab.id) }
}

const showNotification = async (message, sender) => {
  const { title, msg, iconUrl } = message.data
  // 创建通知的选项
  const options = {
    type: "basic",
    iconUrl: iconUrl || chrome.runtime.getURL("assets/icon.png"), // || "icon.png", // 如果没有提供图标，使用默认
    title: title,
    message: msg,
    priority: 2
  }

  // 使用chrome.notifications.create来创建通知
  // @ts-ignore
  chrome.notifications.create(options, (notificationId) => {
    // 可选：处理通知创建后的回调
    console.log(`通知已创建，ID: ${notificationId}`)
  })

  // await chrome.notifications.create(options)
}

/**
 * 你最关心的：试用校验
 * ✅ 这里可以安全 await
 */
const checkIsTrialValid = async () => {
  try {
    const result = await isTrialValid()
    console.log("Trial valid check result:", result)
    return result
  } catch (error) {
    console.error("Error checking trial validity:", error)
    return false
  }
}

/**
 * ============== 消息路由表 ==============
 */
const msgTypeConfig = {
  apiCall,
  activeTab,
  openTab,
  closeTab,
  isInTabs,
  isTrialValid: checkIsTrialValid,
  showNotification
}

/**
 * ============== 统一消息分发器（核心优化） ==============
 * ✔️ 自动支持 async
 * ✔️ 自动返回结果给发送方
 * ✔️ 不再需要你手动管理 sendResponse
 */
export const onMessage = () => {
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    const { type } = message
    console.log("recv message type:", type, message.data)

    const handler = msgTypeConfig[type]

    if (!handler) {
      console.warn("unknown msg type:", type)
      sendResponse({ ok: false, error: "unknown_type" })
      return false
    }

    // 关键点：统一处理 Promise + sendResponse
    Promise.resolve(handler(message, sender))
      .then((result) => {
        sendResponse({ ok: true, data: result })
      })
      .catch((err) => {
        console.error("handler error:", err)
        sendResponse({ ok: false, error: err?.message || String(err) })
      })

    // ⭐️ 重点：只要走到这里，就保持消息通道
    return true
  })
}
