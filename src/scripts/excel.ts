import ExcelJS from "exceljs"

import { error, info, success } from "~src/scripts/notify"

// 将图片URL转换为ArrayBuffer
async function fetchImageToArrayBuffer(url) {
  try {
    const response = await fetch(url)
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`)
    }

    const blob = await response.blob()
    const arrayBuffer = await blob.arrayBuffer()

    return {
      buffer: arrayBuffer,
      extension: getImageExtensionFromBlob(blob),
      mimeType: blob.type
    }
  } catch (error) {
    console.error("下载图片失败:", url, error)
    return null
  }
}

// 从Blob获取图片扩展名
function getImageExtensionFromBlob(blob) {
  const mimeToExt = {
    "image/jpeg": "jpeg",
    "image/jpg": "jpg",
    "image/png": "png",
    "image/gif": "gif",
    "image/webp": "webp",
    "image/svg+xml": "svg",
    "image/bmp": "bmp"
  }

  return mimeToExt[blob.type] || "jpg"
}

// 获取图片扩展名从URL
function getImageExtensionFromUrl(url) {
  const ext = url.split(".").pop().toLowerCase().split("?")[0]
  const extMap = {
    jpg: "jpeg",
    jpeg: "jpeg",
    png: "png",
    gif: "gif",
    webp: "webp",
    svg: "svg",
    bmp: "bmp"
  }

  return extMap[ext] || "jpeg"
}

export async function exportToExcelWithImagesOptimized(
  filename,
  data,
  maxConcurrent = 3
) {
  console.log("开始生成Excel，共", data.length, "条数据")

  const workbook = new ExcelJS.Workbook()
  const worksheet = workbook.addWorksheet("商品信息")

  worksheet.columns = [
    { header: "商品名称", key: "title", width: 40 }, // A
    { header: "图片预览", key: "imagePreview", width: 80 }, // B
    { header: "价格", key: "price", width: 15 }, // C
    { header: "30天销量", key: "saleCount30Days", width: 15 }, // D
    { header: "评分", key: "rating", width: 10 }, // E
    { header: "skus", key: "skus", width: 30 }, // F
    { header: "创建时间", key: "ctime", width: 15 }, // G
    { header: "商品链接", key: "productUrl", width: 35 } // H
  ]

  // 标题样式
  worksheet.getRow(1).font = { bold: true }

  // --------- 1️⃣ 预下载图片 ----------
  const imageBuffers = new Array(data.length).fill(null)

  for (let i = 0; i < data.length; i += maxConcurrent) {
    const batch = data.slice(i, i + maxConcurrent)

    const promises = batch.map((item) =>
      item.imageUrl
        ? fetchImageToArrayBuffer(item.imageUrl)
        : Promise.resolve(null)
    )

    const results = await Promise.allSettled(promises)

    results.forEach((r, idx) => {
      if (r.status === "fulfilled" && r.value) {
        imageBuffers[i + idx] = r.value
      }
    })

    console.log(
      `图片下载进度: ${Math.min(i + maxConcurrent, data.length)}/${data.length}`
    )
  }

  console.log("图片缓存：", imageBuffers)

  // --------- 2️⃣ 写入数据 + 插入图片 ----------
  for (let i = 0; i < data.length; i++) {
    const item = data[i]
    const rowNumber = i + 2

    const row = worksheet.addRow({
      title: item.title || "",
      imagePreview: "", // 先留空，给图片占位
      price: item.price || "",
      saleCount30Days: item.saleCount30Days || "",
      rating: item.rating || "",
      skus: item.skus || "",
      ctime: item.ctime || ""
      // ❗️注意：这里**不要写 productUrl**
    })

    row.height = 150

    // -------- 插入图片（稳定写法） --------
    if (imageBuffers[i]) {
      const img = imageBuffers[i]

      const imageId = workbook.addImage({
        buffer: img.buffer,
        extension: img.extension
      })

      worksheet.addImage(imageId, {
        tl: { col: 1, row: rowNumber - 1 }, // B列 = col 1
        ext: { width: 400, height: 300 }
      })
    } else {
      worksheet.getCell(`B${rowNumber}`).value = "无图片"
    }

    worksheet.getColumn("B").width = 25 // 列宽≈像素
    row.height = 180 // 行高≈像素

    // ========== 设置真正可点击超链接 ==========
    const linkCell = row.getCell("H")

    // linkCell.value = {
    //   text: "查看商品",
    //   hyperlink: item.productUrl
    // }
    //
    // linkCell.font = {
    //   color: { argb: "FF0000FF" },
    //   underline: true
    // }
    linkCell.value = {
      text: item.productUrl,
      hyperlink: item.productUrl
      // formula: `HYPERLINK("${item.productUrl}", "商品链接")`
    }
  }

  // --------- 3️⃣ 导出下载 ----------
  const buffer = await workbook.xlsx.writeBuffer()
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
  })

  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = `${filename}_${Date.now()}.xlsx`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)

  setTimeout(() => URL.revokeObjectURL(url), 100)

  console.log("Excel文件已生成")
  return true
}
