import React, { useState } from "react"

function Popup() {
  const [count, setCount] = useState(0)
  const handleIncrement = () => {
    // 使用 setCount 来更新 count 的值
    setCount(count + 1)
    // 或者使用函数式更新，当新状态依赖于旧状态时更安全：
    // setCount(prevCount => prevCount + 1);
  }
  const link = process.env.PLASMO_PUBLIC_AUTHOR_LINK

  return (
    <div
      style={{
        padding: 16,
        width: 300,
        height: 400
      }}>
      <a href={link} className="href" target="_blank">
        联系开发者
      </a>
      <h1 style={{ color: "blue" }}>计数器示例</h1> {/* 标题 */}
      {/* 3. 显示当前的状态值 */}
      <p>当前的计数是: {count}</p>
      {/* 4. 按钮，并将事件处理函数绑定到 onClick 事件 */}
      <button
        onClick={handleIncrement}
        style={{ display: "block", margin: "32px auto" }}>
        点击增加计数
      </button>
    </div>
  )
}

export default Popup
