# kotori-plugin-penis

查看今日牛牛的长度、粗度、排行与互动（社保/寸止）功能。

## Commands

- `/dick`（快捷指令：`今日长度`）- 获取今日牛牛长度与粗度
- `/mydick`（快捷指令：`我的长度`）- 查看个人历史最大/最深/累计/平均长度统计
- `/avgdick`（快捷指令：`平均排行`）- 查看牛牛平均长度排行
- `/daydick`（快捷指令：`今日排行`）- 查看牛牛今日长度排行
- `/cum [user]`（快捷指令：`社保`）- 邀请群友进行互动（支持 `-C` / `--cut` 寸止模式），对方接受后才会结算
- `/mofu [user]`（快捷指令：`磨豆腐`）- 邀请群友玩磨豆腐；双方今日的牛牛长度都需为负数，对方接受后才会结算
- `/interaction-accept`（快捷指令：`接受互动`）- 接受当前群聊或频道中的待处理邀请
- `/interaction-reject`（快捷指令：`拒绝互动`）- 拒绝当前群聊或频道中的待处理邀请
- `/interaction-block <user>` / `/interaction-unblock <user>`（快捷指令：`屏蔽互动` / `取消屏蔽互动`）- 屏蔽或恢复指定群友的邀请
- `/interaction-off` / `/interaction-on`（快捷指令：`关闭互动` / `开启互动`）- 暂停或恢复自己的互动邀请
- `/cum-check [user]`（快捷指令：`社保查询`）- 查看今日主动/被动次数统计
- `/cum-reset [user]`（快捷指令：`社保重置`）- 重置用户每日次数统计（需管理员权限 `UserAccess.MANGER`）

互动邀请两分钟后过期。同一群聊或频道中，每位用户每分钟最多发出一条邀请，且同一用户同时只能有一条待处理的发出邀请和一条待处理的收到邀请。每日次数只在邀请被接受后扣除。

## Config

```typescript
interface Config {
  max?: number; // 最大长度（默认：30）
  min?: number; // 最小长度（默认：-30）
  maxThickness?: number; // 最大粗度（默认：10）
  minThickness?: number; // 最小粗度（默认：0.1）
  joke?: number; // 长度小于等于该值时触发调侃文本（默认：10）
  avgMinNum?: number; // 参与平均长度排行所需最少次数（默认：5）
  probability?: number; // 不怀孕的概率，0-1（默认：0.45）
  cutProbability?: number; // 寸止失败的概率，0-1（默认：0.4）
  maxCount?: number; // 单个用户每日最大主动次数（默认：4）
  maxCount2?: number; // 单个用户每日最大被动次数（默认：2）
}
```

## Reference

- [Kotori Docs](https://kotori.js.org/)
