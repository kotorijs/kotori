import { type Context, type Message, Messages, type SessionMsg, Tsu, UserAccess } from 'kotori-bot'

export const lang = [__dirname, '../locales']

export const inject = ['file', 'server']

export const config = Tsu.Object({
  max: Tsu.Number().default(30).describe('The maximum length of the dick'),
  min: Tsu.Number().default(-30).describe('The minimum length of the dick'),
  maxThickness: Tsu.Number().default(10).describe('The maximum thickness of the dick'),
  minThickness: Tsu.Number().default(0.1).describe('The minimum thickness of the dick'),
  joke: Tsu.Number().default(10).describe('Send a joke when the length is less than value'),
  avgMinNum: Tsu.Number().default(5).describe('The minimum at avg rank'),
  probability: Tsu.Number().default(0.45).describe('不怀孕的概率 (0-1)'),
  cutProbability: Tsu.Number().default(0.4).describe('寸止失败的概率 (0-1)'),
  maxCount: Tsu.Number().default(4).describe('单个用户每日最大社次数'),
  maxCount2: Tsu.Number().default(2).describe('单个用户每日最大被社次数')
})

type Config = Tsu.infer<typeof config>
type TodayData = Record<string | number, [number, number]>
type StatData = Record<string, [number, number, number, number]>

interface CumData {
  [userId: string]: {
    given: number
    received: number
    lastTime: number
  }
}

type InteractionType = 'cum' | 'mofu'

interface InteractionData {
  disabledUsers: Record<string, boolean>
  blockedUsers: Record<string, string[]>
}

interface InteractionResult {
  message: Message
  stop: boolean
}

export function main(ctx: Context, config: Config) {
  const getNewLength = () => config.min + Math.floor(Math.random() * (config.max - config.min + 1))
  const getNewThickness = () =>
    Number((config.minThickness * 10 + (Math.random() * (config.maxThickness * 10 - config.minThickness * 10)) / 10).toFixed(2))
  const getTodayPath = () => `${new Date().getFullYear()}-${new Date().getMonth() + 1}-${new Date().getDay()}.json`
  const loadTodayData = () => ctx.file.load<TodayData>(getTodayPath(), 'json', {})
  const saveTodayData = (data: TodayData) => ctx.file.save(getTodayPath(), data)
  const loadStatData = (): StatData => ctx.file.load<StatData>('stat.json', 'json', {})
  const saveStatData = (data: StatData) => ctx.file.save('stat.json', data)

  const DATA_FILE = 'cum_you_data.json'
  const loadData = () => ctx.file.load<CumData>(DATA_FILE, 'json', {})
  const saveData = (data: CumData) => ctx.file.save(DATA_FILE, data)
  const MOFU_DATA_FILE = 'mofu_you_data.json'
  const loadMofuData = () => ctx.file.load<CumData>(MOFU_DATA_FILE, 'json', {})
  const saveMofuData = (data: CumData) => ctx.file.save(MOFU_DATA_FILE, data)
  const getTodayStart = () => new Date(new Date().setHours(0, 0, 0, 0)).getTime()
  const INTERACTION_DATA_FILE = 'interaction_data.json'
  const loadInteractionData = () => {
    const data = ctx.file.load<Partial<InteractionData>>(INTERACTION_DATA_FILE, 'json', {})
    return { disabledUsers: data.disabledUsers ?? {}, blockedUsers: data.blockedUsers ?? {} }
  }
  const saveInteractionData = (data: InteractionData) => ctx.file.save(INTERACTION_DATA_FILE, data)
  const getUserKey = (session: SessionMsg, userId: string): string => `${session.api.adapter.identity}${userId}`
  const getDailyRecord = (data: CumData, userId: string, todayStart: number): CumData[string] => {
    const record = data[userId] ?? { given: 0, received: 0, lastTime: 0 }
    if (record.lastTime < todayStart) {
      record.given = 0
      record.received = 0
      record.lastTime = Date.now()
    }
    data[userId] = record
    return record
  }
  const getDailyLength = (userId: string): [number, number] => {
    const data = loadTodayData()
    if (Array.isArray(data[userId])) return data[userId]
    const length: [number, number] = [getNewLength(), getNewThickness()]
    data[userId] = length
    saveTodayData(data)
    return length
  }
  const getEligibilityError = (type: InteractionType, senderId: string, targetId: string): string | undefined => {
    const [targetLength, targetThickness] = getDailyLength(targetId)
    const [senderLength, senderThickness] = getDailyLength(senderId)
    if (type === 'mofu')
      return targetLength < 0 && senderLength < 0 ? undefined : '磨豆腐需要双方今日的牛牛长度都为负数哦～先用 /dick 看看吧。'
    if (senderLength === 0) return '{1} 你没有武器啊！想什么了！'
    if (targetLength === 0) return '{0} 是平的啊！你干什么了！'
    if (targetLength < 0 && senderLength < 0) return '群友 {0} 和 {1} 都是可爱的女孩子噢( •̀ ω •́ )✧，可以试试磨豆腐！'
    if (targetLength > 0 && senderLength < 0) return '你在想什么？？{1} 你是可爱的女孩子啊( •̀ ω •́ )✧'
    if (targetLength > 0 && senderLength > 0) return '？？楠楠？？绝对不行！{1}'
    if (targetThickness < senderThickness) return '群友 {0} 的OO太小了，{1} 你的社保无法进入！'
    return undefined
  }
  const settleInteraction = async (
    session: SessionMsg,
    type: InteractionType,
    targetUserId: string,
    cut = false
  ): Promise<InteractionResult> => {
    const senderId = getUserKey(session, session.userId)
    const targetId = getUserKey(session, targetUserId)
    const params = [Messages.mention(targetUserId), Messages.mention(session.userId)]
    const interactionData = loadInteractionData()
    if (interactionData.disabledUsers[senderId]) return { message: '你已关闭互动，使用“开启互动”重新开启。', stop: true }
    if (interactionData.disabledUsers[targetId]) return { message: session.format('群友 {0} 已关闭互动。', params), stop: false }
    if (interactionData.blockedUsers[targetId]?.includes(senderId))
      return { message: session.format('群友 {0} 暂不接受来自你的互动。', params), stop: false }
    if (interactionData.blockedUsers[senderId]?.includes(targetId))
      return { message: session.format('你已屏蔽群友 {0}，无法对其发起互动。', params), stop: false }
    const records = type === 'cum' ? loadData() : loadMofuData()
    const todayStart = getTodayStart()
    const senderRecord = getDailyRecord(records, senderId, todayStart)
    const targetRecord = getDailyRecord(records, targetId, todayStart)
    if (senderRecord.given >= config.maxCount)
      return { message: session.format('{1} 今天的主动互动次数已用完啦，明天再来吧。', params), stop: true }
    if (targetRecord.received >= config.maxCount2)
      return { message: session.format('{0} 今天的被动互动次数已用完啦。', params), stop: false }
    const error = getEligibilityError(type, senderId, targetId)
    if (error) return { message: session.format(error, params), stop: false }
    const now = Date.now()
    if (type === 'mofu') {
      senderRecord.given += 1
      targetRecord.received += 1
      senderRecord.lastTime = now
      targetRecord.lastTime = now
      saveMofuData(records)
      return { message: session.format('{1} 和 {0} 一起磨出了嫩豆腐，配合默契！', params), stop: false }
    }
    const noPregnancy = Math.random() < config.probability
    const babyTypes = [
      '一只男娃',
      '一只女娃',
      '一对男娃双胞胎',
      '一对女娃双胞胎',
      '三胞胎！',
      '一个大胖小子',
      '一对龙凤双胞胎',
      '一只小巧小女儿',
      '一只异形！',
      '一对异形！',
      '一群异形！'
    ]
    const pickBaby = () => babyTypes[Math.floor(Math.random() * babyTypes.length)]
    const cutFailed = cut && Math.random() < config.cutProbability
    if (!cut || cutFailed) {
      senderRecord.given += 1
      targetRecord.received += 1
    }
    senderRecord.lastTime = now
    targetRecord.lastTime = now
    saveData(records)
    if (cut && !cutFailed) return { message: session.format('{1} 和 {0} 成功寸止！(好腰力！)', params), stop: false }
    if (noPregnancy) return { message: session.format('{1} 和 {0} 完成了社保互动，但没有怀孕……', params), stop: false }
    return { message: session.format(`{1} 和 {0} 完成了社保互动，群友诞下了 ${pickBaby()}`, params), stop: false }
  }

  ctx
    .command('dick - 获取今日牛牛长度')
    .shortcut('今日长度')
    .action((_, session) => {
      const id = `${session.api.adapter.identity}${session.userId}`
      const today = loadTodayData()
      const [todayLength, todayThickness] = Array.isArray(today[id]) ? today[id] : [getNewLength(), getNewThickness()]

      const params = [Messages.mention(session.userId), todayLength, todayThickness]
      if (todayLength <= 0) session.quick(['newnew.msg.today_length.info.2', params])
      else if (todayLength > 0 && todayLength <= config.joke) session.quick(['newnew.msg.today_length.info.1', params])
      else if (todayThickness > 7) session.quick(['newnew.msg.today_length.info.3', params])
      else if (todayThickness < 1) session.quick(['newnew.msg.today_length.info.4', params])
      else session.quick(['newnew.msg.today_length.info.0', params])

      if (Array.isArray(today[id])) return
      today[id] = [todayLength, todayThickness]
      saveTodayData(today)
      const stat = loadStatData()
      const person = stat[id]
      if (Array.isArray(person) /* && person.length === 4 */) {
        if (todayLength <= person[0]) person[0] = todayLength
        if (todayLength >= person[1]) person[1] = todayLength
        person[2] += 1
        person[3] += todayLength
      } else {
        stat[id] = [todayLength, todayLength, 1, todayLength]
      }
      saveStatData(stat)
    })

  ctx
    .command('mydick - 获取我的牛牛长度')
    .shortcut('我的长度')
    .action((_, session) => {
      const stat = loadStatData()
      const person = stat[`${session.api.adapter.identity}${session.userId}`]
      const params = [Messages.mention(session.userId)]
      if (!person || person.length <= 0) return session.format('newnew.msg.my_length.fail', params)
      return session.format('newnew.msg.my_length', [
        params[0],
        person[1],
        person[0],
        person[2],
        person[3],
        (person[3] / person[2]).toFixed(2)
      ])
    })

  ctx
    .command('avgdick - 查看牛牛长度平均排行')
    .shortcut('平均排行')
    .action((_, session) => {
      const stat = loadStatData()
      const statOrigin = loadStatData()
      if (Object.keys(stat).length <= 0) return 'newnew.msg.avg_ranking.fail'

      for (const key in stat) {
        const item = stat[key]
        item[3] /= item[2]
      }
      const entries = Object.entries(stat).filter((val) => val[0].startsWith(session.api.adapter.identity))
      entries.sort((a, b) => b[1][3] - a[1][3])

      let list = ''
      let num = 1
      for (const entry of entries) {
        if (num > 20) continue
        const nums = entry[1][2]
        if (nums < config.avgMinNum) continue
        list += session.format('newnew.msg.avg_ranking.list', [
          num,
          entry[0].slice(session.api.adapter.identity.length),
          entry[1][3].toFixed(2),
          nums,
          statOrigin[entry[0]][3]
        ])
        num += 1
      }
      return session.format('newnew.msg.avg_ranking', [list])
    })

  ctx
    .command('daydick - 查看牛牛长度今日排行')
    .shortcut('今日排行')
    .action((_, session) => {
      const today = loadTodayData()

      const entries = Object.entries(today)
        .filter((val) => val[0].startsWith(session.api.adapter.identity))
        .sort((a, b) => b[1][0] - a[1][0])
      if (entries.length <= 0) return 'newnew.msg.today_ranking.fail'

      let list = ''
      let num = 1
      for (const entry of entries) {
        if (num > 20) continue
        list += session.format('newnew.msg.today_ranking.list', [num, entry[0].slice(session.api.adapter.identity.length), entry[1][0]])
        num += 1
      }
      return session.format('newnew.msg.today_ranking', [list])
    })

  ctx
    .command('cum [...users:string] - 社保你的群友')
    .shortcut('社保')
    .option('C', 'cut:boolean 寸止模式')
    .action(async ({ args, options: { cut } }, session) => {
      const targets = [...new Set(args.map((userId) => /^<@!?([^>]+)>$/.exec(userId)?.[1] ?? userId))].filter(
        (userId) => userId && userId !== session.userId
      )
      if (targets.length > 0) {
        const results: Message[] = []
        for (const [index, targetId] of targets.entries()) {
          const result = await settleInteraction(session, 'cum', targetId, cut)
          results.push(result.message)
          if (result.stop) {
            const remaining = targets.length - index - 1
            if (remaining > 0) results.push(`剩余 ${remaining} 位群友未处理。`)
            break
          }
        }
        return Messages(...results.flatMap((message, index) => (index === 0 ? [message] : [Messages.text('\n'), message])))
      }
      const data = loadData()
      const senderId = getUserKey(session, session.userId)
      const senderRecord = getDailyRecord(data, senderId, getTodayStart())
      const targetId = session.userId
      const params = [Messages.mention(targetId), Messages.mention(session.userId)]
      if (senderRecord.given >= config.maxCount)
        return session.quick(['{1} 你今天已经 {0} 次了，身体要被掏空了哦！休息下吧。', [config.maxCount, params[1]]])
      const [senderLength] = getDailyLength(senderId)
      if (senderLength === 0) return session.quick(['{1} 你没有武器啊！想什么了！', params])
      if (targetId === session.userId) {
        const cutFailed = Math.random() < config.cutProbability
        if (senderLength > 0 && cut) session.quick([cutFailed ? '{1} 你没忍住！社保了！' : '{1} 你成功寸止了！', params])
        else if (senderLength > 0) session.quick(['{1} 起飞成功！状态良好！', params])
        else session.quick(['{1} 挖坑成功！感觉良好！', params])
        if (!cut || cutFailed) {
          senderRecord.given += 1
          senderRecord.lastTime = Date.now()
          data[senderId] = senderRecord
          saveData(data)
        }
        return
      }
    })

  ctx
    .command('mofu [user:string] - 与群友玩磨豆腐互动')
    .shortcut('磨豆腐')
    .action(async ({ args }, session) => {
      const targetId = args[0] ?? session.userId
      const params = [Messages.mention(targetId), Messages.mention(session.userId)]
      if (targetId === session.userId) return session.quick(['想和谁一起磨豆腐？请 @ 一位群友哦～', params])
      return (await settleInteraction(session, 'mofu', targetId)).message
    })

  ctx
    .command('interaction-block <user:string> - 屏蔽群友的互动')
    .shortcut('屏蔽互动')
    .action(({ args }, session) => {
      const userId = getUserKey(session, session.userId)
      const blockedId = getUserKey(session, args[0])
      if (userId === blockedId) return session.quick('请指定要屏蔽的群友。')
      const data = loadInteractionData()
      if (data.blockedUsers[userId]?.includes(blockedId)) return session.quick('你已经屏蔽了这位群友。')
      data.blockedUsers[userId] = [...(data.blockedUsers[userId] ?? []), blockedId]
      saveInteractionData(data)
      return session.quick('已屏蔽该群友的互动。')
    })

  ctx
    .command('interaction-unblock <user:string> - 取消屏蔽群友的互动')
    .shortcut('取消屏蔽互动')
    .action(({ args }, session) => {
      const userId = getUserKey(session, session.userId)
      const blockedId = getUserKey(session, args[0])
      const data = loadInteractionData()
      const blockedUsers = data.blockedUsers[userId] ?? []
      if (!blockedUsers.includes(blockedId)) return session.quick('你没有屏蔽这位群友。')
      data.blockedUsers[userId] = blockedUsers.filter((id) => id !== blockedId)
      saveInteractionData(data)
      return session.quick('已取消屏蔽。')
    })

  ctx
    .command('interaction-off - 关闭自己的互动')
    .shortcut('关闭互动')
    .action((_, session) => {
      const userId = getUserKey(session, session.userId)
      const data = loadInteractionData()
      data.disabledUsers[userId] = true
      saveInteractionData(data)
      return session.quick('已关闭互动，使用“开启互动”可以重新开启。')
    })

  ctx
    .command('interaction-on - 开启自己的互动')
    .shortcut('开启互动')
    .action((_, session) => {
      const data = loadInteractionData()
      delete data.disabledUsers[getUserKey(session, session.userId)]
      saveInteractionData(data)
      return session.quick('已开启互动。')
    })

  ctx
    .command('cum-check [user:string] - 查看社保统计')
    .shortcut('社保查询')
    .action(({ args }, session) => {
      const data = loadData()
      const targetId = args[0] ?? session.userId
      const fullId = `${session.api.adapter.identity}${targetId}`
      const record = data[fullId]
      const todayStart = getTodayStart()

      let given = 0
      let received = 0
      if (record && record.lastTime >= todayStart) {
        given = record.given
        received = record.received
      }

      return session.format(`群友 {0} 今日统计：\n主动社了：${given}/${config.maxCount} 次\n被动受孕：${received}/${config.maxCount2} 次`, [
        Messages.mention(targetId)
      ])
    })

  ctx
    .command('cum-reset [user:string] - 重置次数')
    .shortcut('社保重置')
    .access(UserAccess.MANGER)
    .action(({ args }, session) => {
      const data = loadData()
      const targetId = args[0] ?? session.userId
      const fullId = `${session.api.adapter.identity}${targetId}`

      data[fullId] = {
        given: 0,
        received: 0,
        lastTime: Date.now()
      }
      saveData(data)

      return session.format('已手动修正：群友 {0} 的被社次数已重置', [Messages.mention(targetId)])
    })
}
