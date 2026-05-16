import type { PlasmoCSConfig } from "plasmo"

export const config: PlasmoCSConfig = {
  matches: ["$PLASMO_PUBLIC_SITE_URL/*"],
  all_frames: true,
  run_at: "document_start"
}
;(function () {
  // 创建隐藏的iframe作为沙盒

  const iframe = document.createElement("iframe")
  iframe.style.display = "none"
  iframe.srcdoc = `
    <script>
        const listenUrls = ['profile/other',];
        const dispatch = (data) => {
    window.top.dispatchEvent(
      new CustomEvent("response", {
        detail: {
          type: "searchResult",
          pathname: location.pathname,
          ...data
        }
      })
    )
  }
       
      // 保存原始方法
      const nativeFetch = window.top.fetch;
      const nativeXHR = window.top.XMLHttpRequest;
      
      // 立即开始监控
      (function() {
        // 监控XHR
        window.top.XMLHttpRequest = function() {
          const xhr = new nativeXHR();
          let url = '';
          
          const originalOpen = xhr.open;
          xhr.open = function(method, urlStr) {
            url = urlStr;
            return originalOpen.apply(this, arguments);
          };
          
//           xhr.addEventListener('load', function() {
//                         // console.log('url', url);
// if (listenUrls.filter(u=> url.includes(u)).length > 0) {
//               try {
//                 dispatch({response:JSON.parse(this.responseText),url})
//               } catch(e) {
//                 console.error('Error fetch response text:', e);
//               }
//             }
//           });
          xhr.onreadystatechange =  function() {
            // console.log('url', url);
            if (this.readyState !== 4) {
              return;
            }
            if (listenUrls.filter(u=> url.includes(u)).length > 0) {
              try {
                dispatch({response:JSON.parse(this.responseText),url})
              } catch(e) {
                console.error('Error fetch response text:', e);
              }
            }
          }
          
          return xhr;
        };
        window.top.XMLHttpRequest.prototype = nativeXHR.prototype;
        
        // 监控fetch
        window.top.fetch = function(...args) {
          const [url] = args;
          const promise = nativeFetch.apply(this, args);
          
          if (url && url.includes && listenUrls.filter(u=> url.includes(u)).length > 0) {
            promise.then(response => {
              const cloned = response.clone();
              try{
                cloned.json().then(data => {
                dispatch({response:data,url})
              });
              }catch(e) {
                console.error('Error fetch response text:', e);
              }
            });
          }
          
          return promise;
        };
      })();
    </script>
  `

  // 立即注入
  document.documentElement.appendChild(iframe)

  // 监听iframe发送的消息
  window.addEventListener("message", (event) => {
    if (
      event.data.type === "xhr_captured" ||
      event.data.type === "fetch_captured"
    ) {
      // 立即发送给background
      console.log("xhr_captured", event.data)
      chrome.runtime.sendMessage({
        type: "immediate_capture",
        data: event.data
      })
    }
  })
})()
