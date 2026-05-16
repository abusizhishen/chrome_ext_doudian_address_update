import type { PlasmoCSConfig } from "plasmo"

export const config: PlasmoCSConfig = {
  matches: ["$PLASMO_PUBLIC_SITE_URL/*"],
  all_frames: false,
  run_at: "document_start"
}

window.addEventListener("response", (event:any) => {
  console.log("收到response事件:", event)
  let { type, data } = event.detail
  // if (type === "detail") {
  //   console.log("douyin-api-clone")
  //   chrome.runtime.sendMessage({
  //     type:"apiCall",
  //     data,
  //   })
  // }else{
  //   console.log("未知消息类型:", type)
  // }
})
