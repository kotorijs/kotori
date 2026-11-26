# @kotori-bot/kotori-plugin-adapter-qq

Base on Tencent QQ Bot Official API.

## Config

```typescript
export const config = Tsu.Object({
  appid: Tsu.String().describe('Appid, get from https://q.qq.com/qqbot/'),
  secret: Tsu.String().describe("Bot's secret "),
  sandbox: Tsu.Boolean().default(false).describe('Enable sandbox environment'),
  retry: Tsu.Number().positive().default(10).describe('try reconnect times when disconnected (seconds)'),
  apiAddress: Tsu.String().optional().describe('Custom QQ Open Platform API base URL'),
  wsAddress: Tsu.String().optional().describe('Custom QQ Open Platform WebSocket URL')
})
```

## Supports

### Events

- on_message (group, private/C2C, DM, channel)
- on_group_increase
- on_group_decrease
- on_friend_increase
- on_friend_decrease

### Api

- sendPrivateMsg
- sendGroupMsg
- sendChannelMsg
- deleteMsg
- getSelfInfo
- getUserInfo
- getGroupInfo
- getChannelInfo

### Elements

- text
- image
- voice
- audio
- video
- file
- mention
- mentionAll
- reply

## Reference

- [Kotori Docs](https://kotori.js.org/)
- [QQ机器人文档](https://bot.q.qq.com/wiki/develop/api-v2/)
