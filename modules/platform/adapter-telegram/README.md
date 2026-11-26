# @kotori-bot/adapter-telegram

Supports for telegram. Create own bot: [@BotFather](https://t.me/BotFather). And if you are in China, you can set proxy to connect telegram api.

## Config

```typescript
export const config = Tsu.Object({
  token: Tsu.String().describe("Bot's token"),
  proxy: Tsu.String().optional().describe('Proxy address (http, https or socks5)'),
  apiRoot: Tsu.String().optional().describe('Custom Telegram API Server (e.g. local bot api server)')
})
```

## Supports

### Events

- on_message (private, group, supergroup, channel)
- on_group_increase
- on_group_decrease

### Api

- sendPrivateMsg
- sendGroupMsg
- sendChannelMsg
- deleteMsg
- getSelfInfo
- getUserInfo
- getGroupInfo
- getGroupMemberCount
- getGroupAdminList
- kickGroupMember
- unbanGroupMember
- setGroupTitle
- pinMessage
- unpinMessage

### Elements

- text
- mention
- mentionAll
- image
- voice
- audio
- video
- file
- location
- reply

## TODO

Support more standard api...

## Reference

- [Kotori Docs](https://kotori.js.org/)
- [Telegram APIs](https://core.telegram.org/api)
