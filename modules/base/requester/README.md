# kotori-plugin-requester

Listen to bot events, messages, commands, and HTTP requests, logging them and optionally notifying the master.

**Version:** 1.2.0
**Author:** himeno
**License:** GPL-3.0

## Config

- `print` (`boolean`, default: `true`) - Whether to print the log
- `notify` (`boolean`, default: `true`) - Whether to send message to master
- `filterCmd` (`boolean`, default: `true`) - Filter notifications from `cmd` platform
- `onHttpRequest` (`boolean | string[]`, default: `['get', 'post', 'put', 'delete', 'patch']`) - Listen to HTTP requests (log only)
- `onRegexp` (`boolean`, default: `true`) - Listen to regexp triggers (log only)
- `onCommand` (`boolean`, default: `true`) - Listen to command executions (log only)
- `onBotGroupIncrease` (`boolean`, default: `true`) - Bot joined a group
- `onBotGroupDecrease` (`boolean`, default: `true`) - Bot left or was kicked from a group
- `onBotGroupAdmin` (`boolean`, default: `true`) - Bot group admin status changed
- `onBotGroupBan` (`boolean`, default: `true`) - Bot was muted/unmuted in a group
- `onBotGroupWholeBan` (`boolean`, default: `true`) - Group whole ban enabled/disabled
- `onBotGuildIncrease` (`boolean`, default: `true`) - Bot joined a guild
- `onBotGuildDecrease` (`boolean`, default: `true`) - Bot left a guild
- `onBotChannelIncrease` (`boolean`, default: `true`) - Channel added
- `onBotChannelDecrease` (`boolean`, default: `true`) - Channel removed
- `onFriendIncrease` (`boolean`, default: `true`) - Friend added
- `onFriendDecrease` (`boolean`, default: `true`) - Friend removed
- `onGroupRecall` (`boolean`, default: `true`) - Group message recalled
- `onPrivateRecall` (`boolean`, default: `true`) - Private message recalled
- `onChannelRecall` (`boolean`, default: `true`) - Channel message recalled
- `onGroupRequest` (`boolean`, default: `true`) - Group join/invite request
- `onPrivateRequest` (`boolean`, default: `true`) - Friend request
- `onGroupMsg` (`boolean`, default: `true`) - Group message mentioning bot
- `onPrivateMsg` (`boolean`, default: `true`) - Private message
- `onChannelMsg` (`boolean`, default: `true`) - Channel message

## Lang Support

- ja_JP
- en_US
- zh_TW
- zh_CN
