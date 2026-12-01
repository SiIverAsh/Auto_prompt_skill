# 提示词质量评分

## 8 个维度（每项 1–5 分）

| 维度 | 5 分 | 3 分 | 1 分 |
|---|---|---|---|
| 目标 | 一句话说清完成后可观察的结果 | 有目标，但混着动作或多个目标 | 只有模糊动词（"优化""完善"） |
| 上下文 | 执行者无需追问即可开工，关键事实注明来源 | 缺少部分关键信息 | 几乎没有背景 |
| 具体 | 要求编号、单一、可执行，用数字、范围、格式代替形容词 | 部分要求笼统 | 大量模糊词 |
| 约束 | 必须 / 不要、非目标、必须保持不变的部分都写明 | 只有正面要求 | 没有边界 |
| 可验收 | 至少 2 条可检查的验收项，包含命令或可观察的结果 | 有验收项，但难以客观判断 | 没有验收标准 |
| 输出 | 交付物的形式、结构、长度、位置明确 | 部分明确 | 未说明 |
| 一致 | 无矛盾、术语统一、不依赖对话上下文 | 有小的不一致 | 自相矛盾，或依赖执行者看不到的对话 |
| 适配 | 符合执行者的能力（能否访问工作区、可用工具、语法、语言、长度） | 基本可用，但执行者需要自行调整 | 执行者无法直接使用 |

通过线：每项都不低于 4 分。

## 检查清单

交付前逐项核对。`ERROR` 必须修复，`WARN` 酌情处理。

| 代码 | 级别 | 检查内容 |
|---|---|---|
| E001 | ERROR | 内容为空 |
| E002 | ERROR | 残留占位符：`<…>`（含中文、省略号或 `<your-...>` / `<insert ...>`）、`{{…}}`、`【待补充】`、`[待定]`、`[TBD]`、TBD |
| E003 | ERROR | 结构化提示词缺少「目标 / Goal」或「验收标准 / Acceptance Criteria」一节 |
| E004 | ERROR | 代码块围栏没有闭合 |
| E005 | ERROR | 「验收标准 / Acceptance Criteria」一节没有任何条目 |
| E006 | ERROR | 包含密码、令牌、私钥、连接串等敏感值（改写成获取方式，如环境变量名） |
| W101 | WARN | 模糊词：中文如“一些、适当、尽量、尽可能、等等、更好、合理、优化一下”；英文如 `some`, `appropriate`, `try to`, `as much as possible`, `better`, `clean`, `properly`, `optimize`, `etc.`, `as needed` |
| W102 | WARN | 依赖对话上下文的说法：“如上所述”“刚才说的” / `as mentioned above`, `as discussed`, `like before`, `the previous approach` |
| W103 | WARN | 验收标准只有 1 条 |
| W104 | WARN | 空章节 |
| W105 | WARN | 夸张人设：“世界顶级专家” / `world-class`, `10x engineer`, `best-in-class expert` |
| W106 | WARN | 过短（结构化中文少于 80 字 / 英文少于 40 词）或过长（超过 12000 字符） |
| W107 | WARN | 疑似占位符：TODO、FIXME、???、xxx、path/to/ |

检查模糊词时，跳过代码块、行内代码和引号里的内容（通常是用户原话或字面值）。图像、视频等非结构化提示词不检查 E003、E005、W103。

## 中英章节标题对照

输出英文提示词时，统一使用下列标准章节标题，保持结构与检查项一致：

| 中文 | English | 中文 | English |
|---|---|---|---|
| 目标 | `Goal` | 非目标 | `Non-Goals` |
| 背景 / 背景与现状 / 背景与宿主环境 | `Context` | 约束 | `Constraints` |
| 需求 / 要求 / 方案要求 | `Requirements` | 输出 / 输出规范 / 输出格式 | `Output` / `Output Format` |
| 边界情况 | `Edge Cases` | 验收标准 | `Acceptance Criteria` |
| 执行方式 | `Execution` | 自主决策范围 | `Autonomy` |
| 假设 | `Assumptions` | 范围 | `Scope` |
| 不变量 | `Invariants` | 现象 / 线索 | `Symptoms` / `Clues` |
| 现状与基线 | `Baseline & Bottlenecks` | 备选方案对比 | `Options & Trade-offs` |
| 测试用例矩阵 | `Test Matrix` | Mock 与隔离边界 | `Mocking & Isolation` |
| 页面结构与信息主次 | `Layout & Hierarchy` | 交互与状态流转 | `Interactions & States` |
| 编排架构 | `Architecture & Orchestration` | 工具与权限边界 | `Tools & Permissions` |
| 上下文与记忆策略 | `Context & Memory` | 停止条件与安全护栏 | `Stop Conditions & Guardrails` |
| 数据源与字段契约 | `Data Contract` | 断点续跑与增量落盘 | `Checkpointing & Incremental Output` |
| 稳定性与数据安全 | `Safety & Deduplication` | 可观测性指标 | `Observability Metrics` |
| 角色与边界 | `Role & Boundaries` | 输入与上下文 | `Context & Trust Boundary` |
| 工作流程与工具规则 | `Workflow & Tools` | 异常与拒答策略 | `Fallbacks & Refusals` |
| 字段 Schema 与分类口径 | `Schema & Classification Rules` | 置信度与复核分流 | `Confidence & Review Routing` |
| 审查重点（按优先级） | `Review Focus` | 可调参数 / 示例 | `Tunable Parameters` / `Examples` |

## 常见反模式与修正

| 反模式 | 例子 | 修正 |
|---|---|---|
| 模糊动词 | "优化一下性能" / "Optimize performance" | "把首页 LCP 从 4 秒降到 2.5 秒以内（Lighthouse 移动端）" / "Reduce mobile LCP from 4.0s to <= 2.5s in Lighthouse" |
| 模糊量词 | "加一些测试" / "Add some tests" | "为 `parseDate` 增加 5 个用例：空字符串、非法格式、时区、闰年、边界日期" / "Add 5 unit tests for `parseDate`: empty input, invalid format, timezone, leap year, boundary date" |
| 隐含上下文 | "按之前说的做" / "Do it as discussed" | 把"之前说的"内容写进背景 |
| 多个目标混杂 | 修 Bug、重构、加功能写在一起 | 拆成多份提示词，或写明顺序和优先级 |
| 没有边界 | 只列出要做的事 | 补充非目标和必须保持不变的部分 |
| 验收不可测 | "代码要优雅" / "Write clean code" | "`npm test` 通过；新函数不超过 40 行；没有新增 lint 警告" / "`npm test` passes; new functions <= 40 lines; zero new lint warnings" |
| 人设堆砌 | "你是世界顶级的全栈专家……" / "You are a world-class expert..." | 一句话说明职责，加上具体约束 |
| 自相矛盾 | 要求"不改接口"，又要求"重命名公开方法" | 确认优先级，删除冲突项 |
