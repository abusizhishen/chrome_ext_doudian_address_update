import { sleep } from "~src/scripts/utils"

export async function inputFillData(input, value, ms = 800) {
  let events = ["focus", "click", "setVal", "input", "change", "blur"]
  for (let event of events) {
    console.log(`fill value query: ${input} value: ${value} event: ${event}`)

    if (event === "setVal") {
      if (input.tagName.toLowerCase() === "input") {
        input.setAttribute("value", value)
      } else {
        //text
        input.textContent = value
      }
    }
    // else if (event === "input") {
    //   let inputEvent = new InputEvent("input", {
    //     bubbles: true,
    //     cancelable: true,
    //     data: value
    //   })
    //   input.dispatchEvent(inputEvent)
    // }
    else {
      let eventObj = new Event(event, {
        bubbles: true,
        cancelable: true
      })
      input.dispatchEvent(eventObj)
    }
    await sleep(ms)
  }
}

export async function triggerClick(o) {
  const pointerDownEvent = new PointerEvent("pointerdown", { bubbles: true })
  const focusEvent = new FocusEvent("focus", { bubbles: true })
  const clickEvent = new MouseEvent("click", { bubbles: true })

  o.dispatchEvent(pointerDownEvent) // 模拟 pointerdown
  o.dispatchEvent(clickEvent) // 模拟 click
  o.dispatchEvent(focusEvent) // 模拟 focus
  o.focus() // 聚焦到元素
}

function simulateHumanSetTimeOut(target, value, interval = 80) {
  target.focus()

  let oldValue = target.innerText
  target.innerText = "" // 清空旧内容

  let i = 0
  function typeNext() {
    if (i < value.length) {
      // 追加一个字符
      target.innerText += value[i]

      // 生成输入事件
      const inputEvent = new InputEvent("input", {
        bubbles: true,
        data: value[i],
        inputType: "insertText"
      })
      target.dispatchEvent(inputEvent)

      // 生成 keydown/keyup 模拟键盘
      const key = value[i]
      const keyEventDown = new KeyboardEvent("keydown", { key, bubbles: true })
      const keyEventUp = new KeyboardEvent("keyup", { key, bubbles: true })
      target.dispatchEvent(keyEventDown)
      target.dispatchEvent(keyEventUp)

      i++
      setTimeout(typeNext, interval + Math.random() * 30)
    } else {
      // 全部输入后，blur模拟失焦（有时会触发校验）
      target.blur()
    }
  }
  typeNext()
}

export async function simulateHumanInputAwait(target, value, interval = 80) {
  target.focus()
  target.innerText = ""

  for (let i = 0; i < value.length; i++) {
    const char = value[i]
    target.innerText += char

    // 事件触发
    const inputEvent = new InputEvent("input", {
      bubbles: true,
      data: char,
      inputType: "insertText"
    })
    target.dispatchEvent(inputEvent)

    const keyEventDown = new KeyboardEvent("keydown", {
      key: char,
      bubbles: true
    })
    const keyEventUp = new KeyboardEvent("keyup", { key: char, bubbles: true })
    target.dispatchEvent(keyEventDown)
    target.dispatchEvent(keyEventUp)

    // 重点：**强制把 sleep 放到 setTimeout 包裹的 Promise**
    await new Promise((r) => setTimeout(r, interval + Math.random() * 30))
  }
  target.blur()
}

export async function simulateHumanInput(target, value, interval = 80) {
  target.focus()
  target.innerText = ""

  for (let i = 0; i < value.length; i++) {
    const char = value[i]
    target.innerText += char

    // 生成输入事件
    const inputEvent = new InputEvent("input", {
      bubbles: true,
      data: char,
      inputType: "insertText"
    })
    target.dispatchEvent(inputEvent)

    // 键盘事件
    const keyEventDown = new KeyboardEvent("keydown", {
      key: char,
      bubbles: true
    })
    const keyEventUp = new KeyboardEvent("keyup", { key: char, bubbles: true })
    target.dispatchEvent(keyEventDown)
    target.dispatchEvent(keyEventUp)

    await sleep(interval + Math.random() * 30)
  }

  target.blur()
}
