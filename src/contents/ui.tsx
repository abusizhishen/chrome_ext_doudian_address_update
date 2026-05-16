import { StyleProvider } from "@ant-design/cssinjs"
import { UploadOutlined } from "@ant-design/icons"
import {
  Button,
  Card,
  Form,
  Input,
  InputNumber,
  Progress,
  Radio,
  Switch,
  Upload,
  type FormInstance
} from "antd"
import cssText from "data-text:~/style.css"
import antdResetCssText from "data-text:antd/dist/reset.css"
import type { PlasmoCSConfig, PlasmoGetShadowHostId } from "plasmo"
import React, { useEffect, useRef, useState } from "react"
import Draggable from "react-draggable"

import { exportToExcelWithImagesOptimized } from "~src/scripts/excel"
import { error, success, warning } from "~src/scripts/notify"
import { randomString } from "~src/scripts/utils"
import { handleUploadedExcel } from "~src/scripts/xlsx"
import { ThemeProvider } from "~src/theme"

const { TextArea } = Input

export const config: PlasmoCSConfig = {
  matches: ["$PLASMO_PUBLIC_SITE_URL/*"],
  // all_frames: true,
  run_at: "document_end"
}

const HOST_ID = randomString(8)

export const getShadowHostId: PlasmoGetShadowHostId = () => HOST_ID

export const getStyle = (): HTMLStyleElement => {
  const baseFontSize = 16

  let updatedCssText =
    cssText.replaceAll(":root", ":host(plasmo-csui)") + antdResetCssText
  const remRegex = /([\d.]+)rem/g
  updatedCssText = updatedCssText.replace(remRegex, (match, remValue) => {
    const pixelsValue = parseFloat(remValue) * baseFontSize

    return `${pixelsValue}px`
  })

  const styleElement = document.createElement("style")

  styleElement.textContent = updatedCssText

  return styleElement
}

const SimplePopup = () => {
  const formKey = "pluginForm"
  const isShowUiKey = "isShowUi"
  const [fileList, setFileList] = useState([])
  const [result, setResult] = useState([])
  const [handlerIdx, setHandlerIdx] = useState(0)
  const [progress, setProgress] = useState(0)
  const [links, setLinks] = useState([])
  const [uploadTime, setUploadTime] = useState(Date.now().valueOf())
  const [tip, setTip] = useState("")
  const [isProcessing, setIsProcessing] = useState(false) // 新增：处理状态标志
  const [isShowUi, setIsShowUi] = useState(
    localStorage.getItem(isShowUiKey) !== "false"
  )
  const [form] = Form.useForm<FormValues>()
  const linkType = Form.useWatch("type", form)

  // 使用 ref 存储数据，避免闭包问题
  const resultRef = useRef([])
  const linksRef = useRef([])
  const handlerIdxRef = useRef(0)

  // 同步 ref 和 state
  useEffect(() => {
    resultRef.current = result
  }, [result])

  useEffect(() => {
    linksRef.current = links
  }, [links])

  useEffect(() => {
    handlerIdxRef.current = handlerIdx
  }, [handlerIdx])

  const handlerNext = (data: any) => {
    if (data) {
      // data.skus = null
      console.log("获取到商品结果: ", data)
      const newResult = [...resultRef.current, data]
      setResult(newResult)
    }

    const nextHandlerIdx = handlerIdxRef.current + 1
    const currentLinks = linksRef.current

    setProgress(Math.floor((nextHandlerIdx / currentLinks.length) * 100))
    setHandlerIdx(nextHandlerIdx)
    console.log(`进度: ${nextHandlerIdx} / ${currentLinks.length}`)

    if (nextHandlerIdx >= currentLinks.length) {
      setProgress(100)
      success("所有订单处理完成")
      // exportToCSV("goods", resultRef.current)

      chrome.runtime.sendMessage({ type: "activeTab" })
      setTimeout(() => {
        console.log("数据", resultRef.current)
        success("导出结果中")
        exportToExcelWithImagesOptimized(
          "shopee_goods",
          resultRef.current,
          3
        ).then((result) => {
          setIsProcessing(false)
          setTip("处理完毕")
        })
      }, 1000)
      // 重置状态，为下一次处理做准备

      return
    }

    chrome.runtime.sendMessage({
      type: "openTab",
      url: currentLinks[nextHandlerIdx] + "&getGoodsInfo=true"
    })
  }

  // 使用 useEffect 监听消息，只添加一次
  useEffect(() => {
    const messageListener = async (message, sender, sendResponse) => {
      console.log("接收到消息:", message)
      if (message.type === "tabClose") {
        handlerNext(message.data)
      }
    }

    chrome.runtime.onMessage.addListener(messageListener)

    // 清理函数
    return () => {
      chrome.runtime.onMessage.removeListener(messageListener)
    }
  }, []) // 空依赖数组，只添加一次

  const getGoodsLinks = () => {
    const num = form.getFieldValue("num") || 10
    const linkElements = document.querySelectorAll(
      "ul.shopee-search-item-result__items a.contents"
    )

    console.log(`找到 ${linkElements.length} 个商品链接，准备获取前 ${num} 个`)

    if (linkElements.length === 0) {
      error("没有找到商品链接，请确保在商品搜索页面")
      return []
    }

    return Array.from(linkElements)
      .map((a) => {
        const href = a.getAttribute("href")
        return href ? location.origin + href + "&getGoodsInfo=true" : null
      })
      .filter(Boolean) // 过滤掉 null 值
      .slice(0, num)
  }

  const listenseResponse = () => {
    const responseListener = (event) => {
      console.log("收到response事件:", event)
      let { response, url } = event.detail
      const items = response.items || []
      if (!url.includes("api/v4/search/search_items")) {
        return
      }

      setIsShowUi(true)
    }

    window.addEventListener("response", responseListener)

    return () => {
      window.removeEventListener("response", responseListener)
    }
  }

  const getInitialValues = () => {
    const saved = localStorage.getItem(formKey)
    if (!saved) {
      return {
        type: "搜索结果",
        num: 10
      }
    }

    try {
      return JSON.parse(saved)
    } catch {
      console.log("saved form parse error:", saved)
      return {
        type: "搜索结果",
        num: 10
      }
    }
  }

  const initialValues = React.useMemo(getInitialValues, [])

  useEffect(() => {
    return listenseResponse()
  }, [])

  const containerPosKey = "panel-position-container"
  const containerPosSaved = JSON.parse(
    localStorage.getItem(containerPosKey) || "{}"
  )
  const [containerPos, setContainerPos] = useState({
    x: containerPosSaved.x ?? 0,
    y: containerPosSaved.y ?? 0
  })

  const iconPosKey = "panel-position-icon"
  const iconPosSaved = JSON.parse(localStorage.getItem(iconPosKey) || "{}")
  const [iconPos, setIconPos] = useState({
    x: iconPosSaved.x ?? 0,
    y: iconPosSaved.y ?? 0
  })

  const handler = () => {
    if (isProcessing) {
      warning("正在处理中，请等待完成后再试")
      return
    }

    setResult([])
    setHandlerIdx(0)
    setProgress(0)

    let goodsLinks: string[] = []
    if (form.getFieldValue("type") == "搜索结果") {
      goodsLinks = getGoodsLinks()
      if (goodsLinks.length === 0) {
        error("没有获取到商品链接，请检查页面")
        setIsProcessing(false)
        setTip("")
        return
      }
    } else {
      const linksStr = form.getFieldValue("links").split("\n")
      goodsLinks = linksStr
        .map((link: string) => link.trim())
        .filter((link: string) => link.length > 0)
      if (goodsLinks.length === 0) {
        error("请填写商品链接")
        setIsProcessing(false)
        setTip("")
        return
      }
    }

    setTip("处理中，请稍等...")
    setIsProcessing(true)

    // 重置状态
    setResult([])
    setHandlerIdx(0)
    setProgress(0)

    console.log("获取到的商品链接:", goodsLinks)
    setLinks(goodsLinks)

    // 稍微延迟，确保状态已更新
    setTimeout(() => {
      const url = goodsLinks[0]
      console.log("准备打开第一个链接:", url)
      if (url) {
        chrome.runtime.sendMessage({
          type: "openTab",
          url: url + "&getGoodsInfo=true"
        })
      }
    }, 100)
  }

  interface FormValues extends FormInstance {
    type: string
    num?: number
    links?: string
  }

  const handlerFileChange = (info: any) => {
    if (Date.now().valueOf() - uploadTime < 1000) {
      return
    }

    setUploadTime(Date.now().valueOf())

    if (info.fileList) {
      console.log(info.fileList[0])
      setFileList(info.fileList)
      handleUploadedExcel(info.fileList[0].originFileObj, (data) => {
        console.log("excel content", data)
        if (data.length === 0) {
          alert("Excel文件内容为空，请检查文件格式")
          return
        }
        // setOrderIds(data)
      })
    }
  }

  const handleSubmit = () => {}

  const onFormValuesChange = (changedFields, allFields) => {
    console.log(allFields)
    allFields.links = ""
    localStorage.setItem(formKey, JSON.stringify(allFields))
  }

  return (
    <ThemeProvider>
      <StyleProvider container={document.getElementById(HOST_ID).shadowRoot}>
        <Draggable
          position={containerPos}
          onStop={(e, data) => {
            const p = { x: data.x, y: data.y }
            setContainerPos(p)
            localStorage.setItem(containerPosKey, JSON.stringify(p))
          }}>
          <div
            className="
          fixed bottom-20 right-20
          flex flex-col items-center
          rounded-2xl
          p-2
          z-[10000]

        ">
            <div
            // className="bg-gray-300 p-1"
            >
              {isShowUi && (
                <Card
                  className="
                select-none
          min-w-[400px] min-h-[24px]
          "
                  title="插件(可拖动)">
                  <Form
                    name="wrap"
                    labelAlign="left"
                    labelWrap
                    colon={false}
                    style={{ maxWidth: 700 }}
                    onFinish={handleSubmit}
                    form={form}
                    labelCol={{ span: 6 }}
                    wrapperCol={{ span: 16 }}
                    layout="horizontal"
                    initialValues={initialValues}
                    onValuesChange={onFormValuesChange}
                    className="select-auto">
                    <Form.Item
                      label="链接"
                      name="url"
                      rules={[{ required: true }]}>
                      <Input />
                    </Form.Item>
                    <Form.Item
                      label="类型"
                      name="type"
                      rules={[{ required: true }]}>
                      <Radio.Group
                        options={[
                          { value: "json", label: "json" },
                          { value: "csv", label: "csv" }
                        ]}
                      />
                    </Form.Item>
                    <Form.Item
                      label="开关"
                      name="switch"
                      rules={[{ required: true }]}>
                      <Switch />
                    </Form.Item>
                    <Form.Item
                      label="间隔时间"
                      name="interval"
                      rules={[{ required: true }]}>
                      <Input />
                    </Form.Item>
                    <Form.Item
                      label="Excel"
                      name="file"
                      rules={[{ required: false }]}>
                      <Upload
                        beforeUpload={() => false} // 阻止自动上传
                        accept=".xlsx,.xls"
                        fileList={fileList}
                        maxCount={1}
                        onChange={(info) => handlerFileChange(info)}>
                        <Button icon={<UploadOutlined />}>选择Excel文件</Button>
                      </Upload>
                    </Form.Item>
                    {linkType == "json" ? (
                      <Form.Item
                        label="获取数量"
                        name="num"
                        rules={[{ required: true }]}>
                        <InputNumber min={1} max={15} />
                      </Form.Item>
                    ) : (
                      <Form.Item
                        label="链接地址"
                        name="links"
                        rules={[{ required: true }]}>
                        <TextArea rows={6} />
                      </Form.Item>
                    )}
                  </Form>

                  <Button
                    type="primary"
                    className="w-full mt-4"
                    disabled={isProcessing} // 处理中禁用按钮
                    onClick={() => {
                      // let keyword = form.getFieldValue("keyword")
                      // if (!keyword || keyword.trim() === "") {
                      //   error("请输入关键词")
                      //   return
                      // }
                      handler()
                    }}
                    style={{ width: "100%", marginTop: 16 }}>
                    {isProcessing ? "处理中..." : `开始处理`}
                  </Button>
                  {progress > 0 && progress < 100 ? (
                    <Progress percent={progress} />
                  ) : (
                    ""
                  )}
                  {tip ? <p>{tip}</p> : ""}
                  <p></p>
                </Card>
              )}
            </div>
          </div>
        </Draggable>
        <Draggable
          position={iconPos}
          onStop={(e, data) => {
            const p = { x: data.x, y: data.y }
            setIconPos(p)
            localStorage.setItem(iconPosKey, JSON.stringify(p))
          }}>
          <div
            id="plugin"
            className="
          fixed bottom-10 right-10
          flex flex-col items-center
          rounded-2xl
          p-2
          z-[10000]

        ">
            <Button
              type="primary"
              shape="circle"
              className="bg-blue-300"
              style={{
                height: "80px",
                width: "80px"
              }}
              onClick={() => {
                localStorage.setItem(isShowUiKey, (!isShowUi).toString())
                setIsShowUi(!isShowUi)
              }}>
              虾皮插件
            </Button>
          </div>
        </Draggable>
      </StyleProvider>
    </ThemeProvider>
  )
}

export default SimplePopup
