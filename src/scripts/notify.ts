import { message } from "antd"

message.config({
  top: 100,
  duration: 2,
  maxCount: 3,
  rtl: true,
  prefixCls: "my-message"
})

export const success = async (msg: string, duration = 1) => {
  await message.success(msg, duration)
}
export const error = async (msg: string, duration = 1) => {
  await message.error(msg, duration)
}
export const warning = async (msg: string, duration = 1) => {
  await message.warning(msg, duration)
}

export const info = async (msg: string, duration = 1) => {
  await message.info(msg, duration)
}
