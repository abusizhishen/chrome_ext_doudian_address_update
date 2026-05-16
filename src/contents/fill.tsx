import { StyleProvider } from "@ant-design/cssinjs"
import { UploadOutlined } from "@ant-design/icons"
import { Card, Input, Upload } from "antd"
import Button from "antd/es/button"
import antdResetCssText from "data-text:antd/dist/reset.css"
import type { PlasmoCSConfig, PlasmoGetShadowHostId } from "plasmo"
import React, { useState } from "react"

import { error, success } from "~src/scripts/notify"
import { sleep } from "~src/scripts/utils"
import { handleUploadedExcel } from "~src/scripts/xlsx"
import { ThemeProvider } from "~src/theme"

import { inputFillData, simulateHumanInputAwait } from "../scripts/form.js"

export const config: PlasmoCSConfig = {
  matches: ["$PLASMO_PUBLIC_SITE_URL/*"],
  all_frames: false,
  run_at: "document_end"
}

const HOST_ID = "engage-a"

export const getShadowHostId: PlasmoGetShadowHostId = () => HOST_ID

export const getStyle = () => {
  const style = document.createElement("style")
  style.textContent = antdResetCssText
  return style
}

const fillMsgAndSend = async () => {
  let orderId = null
  let iframe, iframeDoc

  while (true) {
    iframe = document.querySelector("iframe")
    if (!iframe) {
      console.log("waiting for iframe")
      await sleep(1000)
      continue
    }

    break
  }

  await sleep(200)

  while (true) {
    iframeDoc = iframe.contentDocument || iframe.contentWindow.document
    break
    // orderId = iframeDoc.querySelector(".order-id")
    // if (orderId) {
    //   orderId = orderId.textContent.trim()
    //   break
    // } else {
    //   await sleep(1000)
    //   console.log("waiting for orderId")
    // }
  }

  chrome.runtime.sendMessage(
    {
      type: "getConfig",
      data: orderId
    },
    async (data) => {
      console.log("config received:", data)
      const { msg, interval } = data.data.config
      // if (data.orderId !== orderId) {
      //   console.log("unexpected orderId:", data.orderId, orderId)
      //   return
      // }

      let input = iframeDoc.querySelector('pre.edit[contenteditable="true"]')
      await sleep(300)
      console.log("模拟输入:", msg, input)
      await simulateHumanInputAwait(input, msg || "你好")

      await sleep(1000)
      const send = iframeDoc.querySelector('span[class="send-text"]')

      // click
      console.log("模拟点击", send.innerText)

      send.click()

      // let err = await checkInputError(iframeDoc, msg)
      // if (err === false) {
      let end = interval
      let inte = setInterval(() => {
        success(`关闭倒计时${end--}秒`)
      }, 1000)
      await sleep(interval * 1000)
      clearInterval(inte)
      chrome.runtime.sendMessage({
        type: "chatClose"
      })
      // } else if (err === -1) {
      //   error("检测超时:")
      // } else {
      //   error(`检测到错误消息: ${err}`)
      // }
    }
  )
}

// 检测告警消息
async function checkInputError(iframeDoc, msg, ms = 6000) {
  const startTime = Date.now().valueOf()
  while (startTime > Date.now().valueOf() - ms) {
    const errorMsg = iframeDoc.querySelector("div.next-message-title")
    const rows = iframeDoc.querySelectorAll(".message-item.self")

    if (
      rows.length > 0 &&
      !errorMsg &&
      rows[rows.length - 1].innerText.includes(msg)
    ) {
      console.log("消息发送成功")
      success("消息发送成功")
      return false
    }

    if (!errorMsg) {
      await sleep(200)
      console.log("没有检测到错误消息，继续等待")
      continue // 没有错误消息，继续等待
    }

    console.log("检测到错误消息:", errorMsg.innerText)
    if (errorMsg.innerText.includes("请输入")) {
      console.error("检测到错误消息:", errorMsg.innerText)

      return errorMsg.innerText // 检测到错误消息
    }
    await sleep(200)
  }

  return -1
}

const Fill = () => {
  setTimeout(fillMsgAndSend, 2000)

  return (
    <ThemeProvider>
      <StyleProvider
        container={document.getElementById(HOST_ID).shadowRoot}></StyleProvider>
    </ThemeProvider>
  )
}

export default Fill
