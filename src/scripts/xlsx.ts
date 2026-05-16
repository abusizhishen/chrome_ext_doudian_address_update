import * as XLSX from "xlsx"

export function exportToCSV(
  filename: string,
  data: any[],
  columnWidth = [
    { wch: 30 }, // orderId列宽度
    { wch: 10 }, // expressId列宽度
    { wch: 25 } // expressName列宽度
  ],
  sheetName: string = ""
) {
  // 你的数据

  const worksheet = XLSX.utils.json_to_sheet(data)

  worksheet["!cols"] = [
    { wch: 30 }, // orderId列宽度
    { wch: 10 }, // expressId列宽度
    { wch: 25 } // expressName列宽度
  ]

  worksheet["!cols"] = columnWidth
  // 创建工作簿
  const workbook = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName || "数据") // 工作表名称

  // 导出文件
  XLSX.writeFile(workbook, `${filename}.xlsx`)

  console.log("已导出")
}

export const handleUploadedExcel = (file: File, setData) => {
  const reader = new FileReader()
  reader.onload = (e) => {
    const ab = e.target.result
    const workbook = XLSX.read(ab, { type: "array" })
    const wsname = workbook.SheetNames[0]
    const ws = workbook.Sheets[wsname]
    const json = XLSX.utils.sheet_to_json(ws)
    setData(json as any[])
    console.log("Excel内容：", json)
  }
  reader.readAsArrayBuffer(file)
}