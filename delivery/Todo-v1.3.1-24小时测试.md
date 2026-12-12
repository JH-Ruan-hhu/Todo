# Todo v1.3.1 长时间测试（已按用户要求停止）

用户已明确要求不运行完整 24 小时，改做短时循环压力测试。两个长时测试副本及报告进程均已退出，临时保醒请求已释放。下列内容仅保留停止前的采样记录；`interrupted` 来自主动取消，不表示本次短时压力测试失败。最终结果见 [短时压力测试报告](Todo-v1.3.1-压力测试.md)。

更新时间：2026-12-11 14:24:27 +08:00

原计划时长：86400 秒，现已取消；不再有待完成的长时测试。

| 对象 | 状态 | 目标结束时间（北京时间） |
| --- | --- | --- |
| v1.3.0 基线 | interrupted | 12-12 14:12:29 |
| v1.3.1 优化版 | interrupted | 12-12 14:12:18 |

测试未全部通过或已中断，不能视为完成目标时长。

负载：各自使用 2000 条已完成、2000 条回收站及 20 条待办，含不同长度标题和一级子任务。每轮隐藏休眠 30 秒，再切换列表、浏览末尾、开关设置；定期修改测试子任务。所有数据与真实 Todo 隔离，测试副本不显示托盘图标、不会发送测试通知。

过程每约五分钟记录 DOM 数、监听器、JavaScript 堆、.NET 堆及进程组私有驻留/提交内存。长时循环不强制 GC；仅预检及最终保留对象检查单独采集 GC 后的数据。运行时、版本和 UTC 时间记录在原始状态中。系统睡眠、窗口提前关闭或进程退出会记为中断/失败，不能用墙上时钟凑足时长。

检查器临时请求保持系统唤醒，显示器仍可熄屏；没有更改电源计划。请求在检查器结束后释放，手动睡眠或关机仍会中断测试。

## soak-baseline

已记录 2 次采样；私有驻留内存范围 244.9～254.7 MiB。
首/末次 DOM 节点：50607 / 67404；监听器：19171 / 19221。
首/末次 JavaScript 已用堆：3.98 / 4.62 MiB；.NET 已用堆：15.64 / 19.87 MiB。

## soak-candidate

已记录 2 次采样；私有驻留内存范围 121.7～125 MiB。
首/末次 DOM 节点：1441 / 1038；监听器：330 / 305。
首/末次 JavaScript 已用堆：2.61 / 2.62 MiB；.NET 已用堆：22.44 / 17.58 MiB。

错误：`System.OperationCanceledException: Continuous test interrupted by cancellation.
   at ResourceChecks.Run(Double duration) in C:\Users\86262\Documents\ChatGPT\待办\checks\Resources\Program.cs:line 140
   at ResourceChecks.<>c__DisplayClass27_0.<<Main>b__1>d.MoveNext() in C:\Users\86262\Documents\ChatGPT\待办\checks\Resources\Program.cs:line 163`

错误：`System.OperationCanceledException: Continuous test interrupted by cancellation.
   at ResourceChecks.Run(Double duration) in C:\Users\86262\Documents\ChatGPT\待办\checks\Resources\Program.cs:line 140
   at ResourceChecks.<>c__DisplayClass27_0.<<Main>b__1>d.MoveNext() in C:\Users\86262\Documents\ChatGPT\待办\checks\Resources\Program.cs:line 163`

原始记录：`artifacts/resources-1.3.1/soak-baseline`、`soak-candidate`。内存随系统回收和用户前台负载变化，单次采样下降不能证明没有泄漏。
