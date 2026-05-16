export const config = {
  world: "MAIN",
  run_at: "document_start",
  matches: ["$PLASMO_PUBLIC_SITE_URL/def*"],
  all_frames: true
}

const dispatch = (data) => {
  window.dispatchEvent(
    new CustomEvent("response", {
      detail: {
        type: "apiCall",
        pathname: location.pathname,
        ...data
      }
    })
  )
}

//TODO localStorage.setItem('extendUrls', JSON.stringify(['list']))

const listenUrls = function () {
  let urls = ["api/plugin/productList"]

  let extendUrls = localStorage.getItem("extendUrls")
  if (extendUrls !== undefined) {
    try {
      JSON.parse(extendUrls).forEach((url) => {
        urls.push(url)
      })
    } catch (e) {}
  }

  return urls
}

const listenHandler = (xhr) => {
  try {
    let data
    const type = xhr.responseType || "text"
    console.log("xhr.responseType: ", type)
    switch (type) {
      case "json":
        data = JSON.parse(xhr.response)
        break
      case "text":
        data = xhr.responseText
        break
      default:
        return
    }
    let message = { url: xhr._url, data }
    // console.log('message', message)
    dispatch(message)
  } catch (e) {
    console.error("response hook error", e)
  }
}

;(function () {
  window.__PLASMO_MAIN_INJECTED__ = true
  console.log("[plasmo main] injected")

  const originalOpen = XMLHttpRequest.prototype.open
  const originalSend = XMLHttpRequest.prototype.send

  XMLHttpRequest.prototype.open = function (
    method,
    url,
    async,
    user,
    password
  ) {
    this._url = url
    this._method = method
    return originalOpen.apply(this, arguments)
  }

  XMLHttpRequest.prototype.send = function (body) {
    const xhr = this

    xhr.onreadystatechange = (s) => {
      if (!listenUrls().some((listenUrl) => xhr._url.includes(listenUrl)))
        return
      if (xhr.readyState !== 4) return

      try {
        listenHandler(xhr)
      } catch {}
    }
    return originalSend.apply(this, arguments)
  }
})()
;(function () {
  // 防止重复注入
  if (window.__FETCH_HOOK_INSTALLED__) return

  window.__FETCH_HOOK_INSTALLED__ = true

  const originalFetch = window.fetch

  window.fetch = async function (input, init) {
    let url = ""

    try {
      if (typeof input === "string") {
        url = input
      } else if (input instanceof Request) {
        url = input.url
      }
    } catch (e) {
      console.error("[fetch hook] get url error:", e)
    }

    const response = await originalFetch.apply(this, arguments)

    try {
      if (!listenUrls().some((listenUrl) => url.includes(listenUrl))) return
      // clone 非常关键，否则会破坏页面原逻辑
      const cloned = response.clone()
      const contentType = cloned.headers.get("content-type") || ""
      let data

      if (contentType.includes("application/json")) {
        data = await cloned.json()
        dispatch({ url: url, data: data })
      } else if (contentType.includes("text")) {
        data = await cloned.text()
        dispatch({ url: url, data: data })
      } else {
        const blob = await cloned.blob()
        const reader = new FileReader()
        reader.onload = function () {
          dispatch({ url, data: reader.result })
        }
        reader.readAsText(blob)
        return response
      }
    } catch (err) {
      console.error("[response hook error]", err)
    }

    return response
  }

  console.log("[plasmo main] fetch hook installed")
})()
