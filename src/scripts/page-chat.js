let iframe,iframeDoc
async function simulateHumanInput(target, value, interval = 80) {
  target.focus();
  target.innerText = "";

  for (let i = 0; i < value.length; i++) {
    const char = value[i];
    target.innerText += char;

    // 生成输入事件
    const inputEvent = new InputEvent("input", {
      bubbles: true,
      data: char,
      inputType: "insertText"
    });
    target.dispatchEvent(inputEvent);

    // 键盘事件
    const keyEventDown = new KeyboardEvent("keydown", { key: char, bubbles: true });
    const keyEventUp = new KeyboardEvent("keyup", { key: char, bubbles: true });
    target.dispatchEvent(keyEventDown);
    target.dispatchEvent(keyEventUp);

    await new Promise(r => setTimeout(r, interval + Math.random() * 30))
  }

  target.blur();
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

const fillMsgAndSend = async () => {
  console.log("Sending...");

  let orderId =null;
  while (true) {
    iframe = document.querySelector('iframe')
    if (!iframe) {
      console.log('waiting for iframe')
      await sleep(1000)
      continue
    }

    break
  }

  console.log('got iframe')

  await sleep(200)

  while (true) {
    iframeDoc = iframe.contentDocument || iframe.contentWindow.document

    orderId = iframeDoc.querySelector('.order-id')
    if (orderId) {
      orderId = orderId.textContent.trim()
      break
    } else {
      await sleep(1000)
      console.log('waiting for orderId')
    }
  }


  console.log('got orderId')

    while (true){
      let msg = localStorage.getItem("msg-input-value")
      let interval = Number(localStorage.getItem("msg-input-interval")) || 6;
      if (!msg){
        console.log('waiting for msg')
        await sleep(300)
        continue
      }

      console.log('got msg', msg)

      // let input = iframeDoc.querySelectorAll('.editBox')[1].querySelector('pre')
      let input = iframeDoc.querySelector('pre.edit[contenteditable="true"]')
      await sleep(300)
      console.log('模拟输入:', msg, input)
      await simulateHumanInput(input, msg|| '你好')

      await sleep(1000)
      const send = iframeDoc.querySelector('span[class="send-text"]')

      // click
      console.log('模拟点击', send.innerText)
      send.click()

      await checkInputError()
      await sleep(interval*1000)

      break
    }




    // chrome.runtime.sendMessage({
    //   type: "chatClose",
    // })

}

setTimeout(fillMsgAndSend,2000)

// 检测告警消息
async function checkInputError(msg, ms=6000) {
  const startTime = Date.now().valueOf();
  while (startTime > Date.now().valueOf()-ms) {
    const errorMsg = iframeDoc.querySelector('div.next-message-title');
    const rows = iframeDoc.querySelectorAll('.message-item.self')

    if (rows.length > 0 && !errorMsg && rows[rows.length - 1].innerText.includes(msg)) {
      console.log('消息发送成功');
      return false
    }

    if (!errorMsg) {
      await sleep(200);
      console.log('没有检测到错误消息，继续等待');
      continue; // 没有错误消息，继续等待
    }

    console.log('检测到错误消息:', errorMsg.innerText);
    if (errorMsg.innerText.includes('请输入')) {
      console.error('检测到错误消息:', errorMsg.innerText);
      alert(errorMsg.innerText);
      return true; // 检测到错误消息
    }
    await sleep(200);
  }

  return false;
}


