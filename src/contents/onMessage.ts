import type { PlasmoCSConfig } from "plasmo"

export const config: PlasmoCSConfig = {
  matches: ["$PLASMO_PUBLIC_SITE_URL/abcd*"],
  all_frames: false,
  run_at: "document_start"
}

window.addEventListener("message", (event) => {
  let { type, data } = event.data
  if (type === "douyin-api-response") {
    console.log("douyin-api-response")
    chrome.runtime.sendMessage({
      type: "apiCall",
      data
    })
  } else {
    console.log("未知消息类型:", type)
  }
})
