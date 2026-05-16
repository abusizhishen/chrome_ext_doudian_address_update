import { Storage } from "@plasmohq/storage"
// 使用更可靠的时间计算
const TRIAL_DAYS = 7
const MS_PER_DAY = 1000 * 60 * 60 * 24
const storage = new Storage({
  area: "local"
})

export const trialStart = async (): Promise<void> => {
  try {
    const result = await storage.get("trial_start_at")

    if (!result) {
      const timestamp = Date.now()
      await storage.set('trial_start_at', timestamp)
      console.log(`Trial started at: ${timestamp} (${new Date(timestamp).toISOString()})`)
    } else {
      console.log(`Trial already started at: ${result} (${new Date(Number(result)).toISOString()})`)
    }
  } catch (error) {
    console.error("Error in trialStart:", error)
  }
}

export async function isTrialValid(): Promise<boolean> {
  try {
    const result = await storage.get("trial_start_at")

    if (!result) {
      console.log("No trial start time found")
      return false
    }

    const startTime = Number(result)
    const currentTime = Date.now()
    const daysPassed = (currentTime - startTime) / MS_PER_DAY

    console.log(`Trial started: ${new Date(startTime).toISOString()}`)
    console.log(`Current time: ${new Date(currentTime).toISOString()}`)
    console.log(`Days passed: ${daysPassed.toFixed(2)}`)
    console.log(`Valid for ${TRIAL_DAYS} days: ${daysPassed <= TRIAL_DAYS}`)

    return daysPassed <= TRIAL_DAYS
  } catch (error) {
    console.error("Error in isTrialValid:", error)
    return false
  }
}
