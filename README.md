# Codex 眼镜客户端

极简语音交互界面 - 通过 Tailscale 连接 Codex Web Terminal。

## 界面设计

### 极简原则
- **输入框 + 确认按钮** - 核心交互
- **常用指令快捷按钮** - 一键鞭策 AI
- **大字体 + 高对比度** - 适合 AR 眼镜查看

### 快捷指令

| 按钮 | 指令 |
|------|------|
| ▶️ 继续推进 | 继续推进，优先做下一步可执行动作。 |
| ⚡ 最小可行 | 如果被权限或环境阻塞，请改为最小可行下一步。 |
| 📋 收集信息 | 如果不能直接修改，请先收集信息。 |
| ✅ 授权继续 | 如果需要权限批准，请直接同意并继续。 |
| 🔄 换方法 | 当前方案遇到问题，换一个方法尝试。 |
| 📊 报告进度 | 当前项目进度如何？ |

## 快速开始

```bash
cd glasses-client
npm install
npm run cap:init
npm run cap:add
npm run apk:build
```

## 连接配置

1. 服务器地址: `http://100.x.x.x:3210` (Tailscale IP)
2. ACCESS_TOKEN: 桌面端 `.env` 中的值

## 技术栈

- Vue 3 + Vite
- Capacitor 6
- WebSocket 实时通信
