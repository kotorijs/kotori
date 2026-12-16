import { type Context, MessageScope, Messages, type SessionMsg, Tsu, UserAccess } from 'kotori-bot'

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

interface InteractionInvitation {
  senderId: string
  targetId: string
  scope: string
  type: InteractionType
  cut: boolean
  expiresAt: number
}

interface InteractionData {
  invitations: Record<string, InteractionInvitation>
  cooldowns: Record<string, number>
  disabledUsers: Record<string, boolean>
  blockedUsers: Record<string, string[]>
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
  const INVITATION_TIMEOUT = 2 * 60 * 1000
  const INVITATION_COOLDOWN = 60 * 1000
  const loadInteractionData = () =>
    ctx.file.load<InteractionData>(INTERACTION_DATA_FILE, 'json', {
      invitations: {},
      cooldowns: {},
      disabledUsers: {},
      blockedUsers: {}
    })
  const saveInteractionData = (data: InteractionData) => ctx.file.save(INTERACTION_DATA_FILE, data)
  const getUserKey = (session: SessionMsg, userId: string): string => `${session.api.adapter.identity}${userId}`
  const getScopeKey = (session: SessionMsg): string | undefined =>
    session.type === MessageScope.GROUP
      ? JSON.stringify([session.api.adapter.identity, session.type, session.groupId])
      : session.type === MessageScope.CHANNEL
        ? JSON.stringify([session.api.adapter.identity, session.type, session.guildId, session.channelId])
        : undefined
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
  const startInvitation = async (session: SessionMsg, type: InteractionType, targetUserId: string, cut = false): Promise<void> => {
    const scope = getScopeKey(session)
    if (!scope) return session.quick('请在群聊或频道中发起互动邀请。')
    const senderId = getUserKey(session, session.userId)
    const targetId = getUserKey(session, targetUserId)
    const params = [Messages.mention(targetUserId), Messages.mention(session.userId)]
    const interactionData = loadInteractionData()
    const now = Date.now()
    for (const [key, invitation] of Object.entries(interactionData.invitations))
      if (invitation.expiresAt <= now) delete interactionData.invitations[key]
    for (const [key, cooldown] of Object.entries(interactionData.cooldowns)) if (cooldown <= now) delete interactionData.cooldowns[key]
    if (interactionData.disabledUsers[senderId]) return session.quick('你已关闭互动邀请，使用“开启互动”重新开启。')
    if (interactionData.disabledUsers[targetId]) return session.quick(['群友 {0} 已关闭互动邀请。', params])
    if (interactionData.blockedUsers[targetId]?.includes(senderId)) return session.quick(['群友 {0} 暂不接受你的互动邀请。', params])
    if (interactionData.blockedUsers[senderId]?.includes(targetId)) return session.quick(['你已屏蔽群友 {0}，无法向对方发出邀请。', params])
    const cooldownKey = JSON.stringify([scope, senderId])
    if (interactionData.cooldowns[cooldownKey] > now)
      return session.quick([`请稍等 {0} 秒后再发邀请。`, [Math.ceil((interactionData.cooldowns[cooldownKey] - now) / 1000)]])
    if (Object.values(interactionData.invitations).some((invitation) => invitation.scope === scope && invitation.senderId === senderId))
      return session.quick('你有一个待处理的邀请，请等对方回应后再发起。')
    const invitationKey = JSON.stringify([scope, targetId])
    if (interactionData.invitations[invitationKey]) return session.quick(['群友 {0} 有一个待处理的邀请。', params])
    const records = type === 'cum' ? loadData() : loadMofuData()
    if (getDailyRecord(records, senderId, getTodayStart()).given >= config.maxCount)
      return session.quick(['{1} 今天的主动互动次数已用完啦，明天再来吧。', params])
    if (getDailyRecord(records, targetId, getTodayStart()).received >= config.maxCount2)
      return session.quick(['{0} 今天的被动互动次数已用完啦。', params])
    const error = getEligibilityError(type, senderId, targetId)
    if (error) return session.quick([error, params])
    interactionData.invitations[invitationKey] = {
      senderId,
      targetId,
      scope,
      type,
      cut,
      expiresAt: now + INVITATION_TIMEOUT
    }
    interactionData.cooldowns[cooldownKey] = now + INVITATION_COOLDOWN
    saveInteractionData(interactionData)
    return session.quick([
      type === 'cum'
        ? '{1} 邀请 {0} 进行社保{2}。请在 2 分钟内使用“接受互动”或“拒绝互动”。'
        : '{1} 邀请 {0} 一起磨豆腐。请在 2 分钟内使用“接受互动”或“拒绝互动”。',
      type === 'cum' ? [...params, cut ? '（寸止模式）' : ''] : params
    ])
  }
  const settleInvitation = async (session: SessionMsg, invitation: InteractionInvitation): Promise<void> => {
    const data = invitation.type === 'cum' ? loadData() : loadMofuData()
    const todayStart = getTodayStart()
    const senderRecord = getDailyRecord(data, invitation.senderId, todayStart)
    const targetRecord = getDailyRecord(data, invitation.targetId, todayStart)
    const senderUserId = session.api.adapter.identity ? invitation.senderId.slice(session.api.adapter.identity.length) : invitation.senderId
    const targetUserId = session.api.adapter.identity ? invitation.targetId.slice(session.api.adapter.identity.length) : invitation.targetId
    const params = [Messages.mention(targetUserId), Messages.mention(senderUserId)]
    const now = Date.now()
    if (invitation.type === 'mofu') {
      senderRecord.given += 1
      targetRecord.received += 1
      senderRecord.lastTime = now
      targetRecord.lastTime = now
      saveMofuData(data)
      return session.quick(['{1} 和 {0} 一起磨出了嫩豆腐，配合默契！', params])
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
    const cutFailed = invitation.cut && Math.random() < config.cutProbability
    if (!invitation.cut || cutFailed) {
      senderRecord.given += 1
      targetRecord.received += 1
    }
    senderRecord.lastTime = now
    targetRecord.lastTime = now
    saveData(data)
    if (invitation.cut && !cutFailed) return session.quick(['{1} 和 {0} 成功寸止！(好腰力！)', params])
    if (noPregnancy) return session.quick(['{1} 和 {0} 完成了社保互动，但没有怀孕……', params])
    return session.quick([`{1} 和 {0} 完成了社保互动，群友诞下了 ${pickBaby()}`, params])
  }
  const respondToInvitation = async (session: SessionMsg, accept: boolean): Promise<void> => {
    const scope = getScopeKey(session)
    if (!scope) return session.quick('请在发起邀请的群聊或频道中回应。')
    const targetId = getUserKey(session, session.userId)
    const invitationKey = JSON.stringify([scope, targetId])
    const interactionData = loadInteractionData()
    const invitation = interactionData.invitations[invitationKey]
    if (!invitation) return session.quick('你没有待处理的互动邀请。')
    if (invitation.expiresAt <= Date.now()) {
      delete interactionData.invitations[invitationKey]
      saveInteractionData(interactionData)
      return session.quick('这条互动邀请已过期。')
    }
    if (!accept) {
      delete interactionData.invitations[invitationKey]
      saveInteractionData(interactionData)
      return session.quick(['你拒绝了群友 {0} 的互动邀请。', [invitation.senderId.slice(session.api.adapter.identity.length)]])
    }
    if (
      interactionData.disabledUsers[invitation.senderId] ||
      interactionData.disabledUsers[targetId] ||
      interactionData.blockedUsers[invitation.senderId]?.includes(targetId) ||
      interactionData.blockedUsers[targetId]?.includes(invitation.senderId)
    ) {
      delete interactionData.invitations[invitationKey]
      saveInteractionData(interactionData)
      return session.quick('互动设置已变更，这条邀请无法接受。')
    }
    const records = invitation.type === 'cum' ? loadData() : loadMofuData()
    if (
      getDailyRecord(records, invitation.senderId, getTodayStart()).given >= config.maxCount ||
      getDailyRecord(records, targetId, getTodayStart()).received >= config.maxCount2
    ) {
      delete interactionData.invitations[invitationKey]
      saveInteractionData(interactionData)
      return session.quick('今日互动次数已用完，这条邀请无法接受。')
    }
    const error = getEligibilityError(invitation.type, invitation.senderId, targetId)
    if (error) {
      delete interactionData.invitations[invitationKey]
      saveInteractionData(interactionData)
      return session.quick([
        error,
        [Messages.mention(session.userId), Messages.mention(invitation.senderId.slice(session.api.adapter.identity.length))]
      ])
    }
    delete interactionData.invitations[invitationKey]
    saveInteractionData(interactionData)
    return settleInvitation(session, invitation)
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
    .command('cum [user:string] - 社保你的群友')
    .shortcut('社保')
    .option('C', 'cut:boolean 寸止模式')
    .action(({ args, options: { cut } }, session) => {
      const data = loadData()
      const senderId = getUserKey(session, session.userId)
      const senderRecord = getDailyRecord(data, senderId, getTodayStart())
      const targetId = args[0] ?? session.userId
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
      return startInvitation(session, 'cum', targetId, cut)
    })

  ctx
    .command('mofu [user:string] - 与群友玩磨豆腐互动')
    .shortcut('磨豆腐')
    .action(({ args }, session) => {
      const targetId = args[0] ?? session.userId
      const params = [Messages.mention(targetId), Messages.mention(session.userId)]
      if (targetId === session.userId) return session.quick(['想和谁一起磨豆腐？请 @ 一位群友哦～', params])
      return startInvitation(session, 'mofu', targetId)
    })

  ctx
    .command('interaction-accept - 接受待处理的互动邀请')
    .shortcut('接受互动')
    .action((_, session) => respondToInvitation(session, true))

  ctx
    .command('interaction-reject - 拒绝待处理的互动邀请')
    .shortcut('拒绝互动')
    .action((_, session) => respondToInvitation(session, false))

  ctx
    .command('interaction-block <user:string> - 屏蔽群友的互动邀请')
    .shortcut('屏蔽互动')
    .action(({ args }, session) => {
      const userId = getUserKey(session, session.userId)
      const blockedId = getUserKey(session, args[0])
      if (userId === blockedId) return session.quick('请指定要屏蔽的群友。')
      const data = loadInteractionData()
      if (data.blockedUsers[userId]?.includes(blockedId)) return session.quick('你已经屏蔽了这位群友。')
      data.blockedUsers[userId] = [...(data.blockedUsers[userId] ?? []), blockedId]
      for (const [key, invitation] of Object.entries(data.invitations))
        if (invitation.targetId === userId && invitation.senderId === blockedId) delete data.invitations[key]
      saveInteractionData(data)
      return session.quick('已屏蔽该群友的互动邀请。')
    })

  ctx
    .command('interaction-unblock <user:string> - 取消屏蔽群友的互动邀请')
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
    .command('interaction-off - 关闭自己的互动邀请')
    .shortcut('关闭互动')
    .action((_, session) => {
      const userId = getUserKey(session, session.userId)
      const data = loadInteractionData()
      data.disabledUsers[userId] = true
      for (const [key, invitation] of Object.entries(data.invitations))
        if (invitation.senderId === userId || invitation.targetId === userId) delete data.invitations[key]
      saveInteractionData(data)
      return session.quick('已关闭互动邀请，使用“开启互动”可以重新开启。')
    })

  ctx
    .command('interaction-on - 开启自己的互动邀请')
    .shortcut('开启互动')
    .action((_, session) => {
      const data = loadInteractionData()
      delete data.disabledUsers[getUserKey(session, session.userId)]
      saveInteractionData(data)
      return session.quick('已开启互动邀请。')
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
