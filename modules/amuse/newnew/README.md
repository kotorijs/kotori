# kotori-plugin-penis

查看今日牛牛的长度、粗度、排行与互动（社保/寸止）功能。

## Commands

- `/dick`（快捷指令：`今日长度`）- 获取今日牛牛长度与粗度
- `/mydick`（快捷指令：`我的长度`）- 查看个人历史最大/最深/累计/平均长度统计
- `/avgdick`（快捷指令：`平均排行`）- 查看牛牛平均长度排行
- `/daydick`（快捷指令：`今日排行`）- 查看牛牛今日长度排行
- `/cum [user]`（快捷指令：`社保`）- 与群友进行互动（支持 `-C` / `--cut` 寸止模式）
- `/mofu [user]`（快捷指令：`磨豆腐`）- 与群友玩磨豆腐互动；双方今日的牛牛长度都需为负数，每日次数沿用 `maxCount` / `maxCount2` 限制，未指定群友时会提示 @ 对方
- `/cum-check [user]`（快捷指令：`社保查询`）- 查看今日主动/被动次数统计
- `/cum-reset [user]`（快捷指令：`社保重置`）- 重置用户每日次数统计（需管理员权限 `UserAccess.MANGER`）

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
