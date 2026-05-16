import type { PlasmoCSConfig } from "plasmo"
import { useEffect } from "react"

import { keepTwoIfNeeded } from "~src/scripts/math"
import { info, success } from "~src/scripts/notify"
import { formatTime, sleep } from "~src/scripts/utils"

const matches = process.env.PLASMO_PUBLIC_SITE_URL.split(",").map(
  (url) => `https://${url}/*`
)
console.log("info", matches)
export const config: PlasmoCSConfig = {
  matches: ["$PLASMO_PUBLIC_SITE_URL/*"],
  all_frames: true,
  run_at: "document_start"
}

const App = () => {
  let isHandlePage = location.href.includes("getGoodsInfo")
  //https://shopee.tw/api/v4/pdp/get_pc
  let productInfo

  let saleCount30Days
  //https://www.shopdora.com/api/plugin/productList
  let saleInfo
  let checkStatus = false
  let isInTabs = false
  chrome.runtime.sendMessage({ type: "isInTabs" }, (response) => {
    isInTabs = response.data.isInTabs
    if (isInTabs && isHandlePage) {
      info("获取商品数据页面...")
    } else {
      console.log("not in tabs or not handle page", { isInTabs, isHandlePage })
    }
  })

  let getResult = () => {
    // if (!productInfo || !saleInfo) {
    //   return null
    // }

    let data = productInfo.data
    let item = data.item

    // let imgPre = window.__ASSETS__.MMS_IMAGE_DOMAIN[Object.keys(window.__ASSETS__.MMS_IMAGE_DOMAIN)[0]]
    let imgPre = document
      .querySelector('link[rel="preconnect"]')
      .getAttribute("href")

    let imgUrl = `https:${imgPre}/file/` + item.image
    let ctime = item.ctime
    ctime = formatTime(ctime, "Y-M-D")
    saleCount30Days = saleCount30Days || saleInfo.data.list[0].sales30DayText
    let rating_star = data.product_review.rating_star
    let skus = item.models.map((i) => {
      return { name: i.name || item.title, price: i.price }
    })
    let searchParams = new URL(location.href).searchParams
    searchParams.delete("getGoodsInfo")

    let link =
      location.origin + location.pathname + "?" + searchParams.toString()
    return {
      title: item.title,
      productUrl: link,
      imageUrl: imgUrl,
      ctime: ctime,
      price: item.price,
      saleCount30Days: saleCount30Days,
      rating: keepTwoIfNeeded(rating_star, 1),
      skus: skus.map((i) => `${i.name}:${i.price}`).join("\n")
    }
  }

  async function checkData() {
    while (!saleCount30Days) {
      try {
        saleCount30Days = document.querySelector(
          ".detail-info .detail-info-list:nth-of-type(5) .detail-info-item-main"
        ).textContent

        console.log("saleCount30Days: ", saleCount30Days)
      } catch (e) {
        console.log("get saleCount30Days error", e)
      }

      console.log("waiting for saleCount30Days")
      info("等待虾多拉销量数据中...")
      await sleep(1500)
    }

    while (true) {
      if (productInfo && saleCount30Days) {
        let result = getResult()
        console.log("result", result)
        success("数据获取成功，马上关闭")
        await sleep(2000)
        chrome.runtime.sendMessage({
          type: "closeTab",
          data: result
        })
        break
      }

      console.log("waiting for productInfo && saleCount30Days")
      await sleep(1000)
    }
  }

  useEffect(() => {
    window.addEventListener("response",  (event:any) => {
      let { response, url } = event.detail
      console.log("收到response事件:", url)

      if (isHandlePage && url.includes("api/v4/pdp/get_pc")) {
        success("已获取基础数据")
        productInfo = response
        if (isInTabs && !checkStatus) {
          checkStatus = true
          checkData()
        }
      } else if (url.includes("api/plugin/productList")) {
        saleInfo = response
      }
    })
  }, [])
}

export default App
