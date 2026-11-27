/**
 * Curriculum of 10 progressive Electrician Training Labs + Free Sandbox.
 */
window.VoltPresets = (() => {
  const RAIL_REAR = -1.7;
  const RAIL_FRONT = 1.85;

  const LABS = [
    {
      key: "lamp-single",
      code: "LAB 01",
      category: "home",
      diff: "入门 · ★☆☆",
      badgeClass: "b-sky",
      title: "家庭单控照明回路",
      desc: "掌握“火线进开关、零线直接进灯具”的国标安全布线规范与通断检验。",
      tags: ["2P空开", "单控 S1", "照明灯", "40 W"],
      toast: "LAB 01 · 合上 2P空开 后拨动前方单控 S1 点亮照明灯",
      components: [
        { type: "PWR", id: "PWR", x: -3.9, z: RAIL_REAR },
        { type: "MCB", id: "MCB", x: -1.8, z: RAIL_REAR },
        { type: "LAMP", id: "LAMP", x: 1.4, z: RAIL_REAR },
        { type: "SW1", id: "S1", x: -0.2, z: RAIL_FRONT }
      ],
      wires: [
        ["PWR:L", "MCB:L_IN", "live"],
        ["PWR:N", "MCB:N_IN", "neutral"],
        ["MCB:L_OUT", "S1:IN", "live"],
        ["S1:OUT", "LAMP:X1", "ctrl"],
        ["MCB:N_OUT", "LAMP:X2", "neutral"]
      ]
    },
    {
      key: "dual-switch",
      code: "LAB 02",
      category: "home",
      diff: "经典逻辑 · ★★☆",
      badgeClass: "b-sky",
      title: "楼梯双控照明电路",
      desc: "用两只单刀双掷开关 S2-A / S2-B 搭接 L1/L2 双桥线，楼上楼下任意开关均能翻转灯具。",
      tags: ["双控 S2×2", "L1/L2 桥线", "照明灯", "40 W"],
      toast: "LAB 02 · 合上空开后拨动任意一只双控开关，均可控制灯亮灭",
      components: [
        { type: "PWR", id: "PWR", x: -4.0, z: RAIL_REAR },
        { type: "MCB", id: "MCB", x: -1.9, z: RAIL_REAR },
        { type: "LAMP", id: "LAMP", x: 1.8, z: RAIL_REAR },
        { type: "SW2", id: "S2_A", x: -1.65, z: RAIL_FRONT, init: { pos: "L1" } },
        { type: "SW2", id: "S2_B", x: 1.35, z: RAIL_FRONT, init: { pos: "L2" } }
      ],
      wires: [
        ["PWR:L", "MCB:L_IN", "live"],
        ["PWR:N", "MCB:N_IN", "neutral"],
        ["MCB:L_OUT", "S2_A:COM", "live"],
        ["S2_A:L1", "S2_B:L1", "ctrl"],
        ["S2_A:L2", "S2_B:L2", "ctrl"],
        ["S2_B:COM", "LAMP:X1", "ctrl"],
        ["MCB:N_OUT", "LAMP:X2", "neutral"]
      ]
    },
    {
      key: "rcd-heater",
      code: "LAB 03",
      category: "home",
      diff: "用电安全 · ★★☆",
      badgeClass: "b-sky",
      title: "漏保与大功率加热安全",
      desc: "采用漏电保护器 RCD + 熔断器 FU 驱动 1000W 电加热管；可按漏保 TEST 钮或熔断器测试保护断电。",
      tags: ["漏保 RCD", "熔断器 FU", "加热管 1kW", "4.57 A"],
      toast: "LAB 03 · 合上漏保 RCD 并开启 S1 加热；点击 RCD 黄色测试钮可触发漏电脱扣",
      components: [
        { type: "PWR", id: "PWR", x: -4.3, z: RAIL_REAR },
        { type: "RCD", id: "RCD", x: -2.4, z: RAIL_REAR },
        { type: "FUSE", id: "FU", x: -0.5, z: RAIL_REAR },
        { type: "HL_G", id: "HL", x: 1.25, z: RAIL_REAR },
        { type: "HEATER", id: "EH", x: 3.35, z: RAIL_REAR },
        { type: "SW1", id: "S1", x: -0.3, z: RAIL_FRONT }
      ],
      wires: [
        ["PWR:L", "RCD:L_IN", "live"],
        ["PWR:N", "RCD:N_IN", "neutral"],
        ["RCD:L_OUT", "FU:IN", "live"],
        ["FU:OUT", "S1:IN", "ctrl"],
        ["S1:OUT", "EH:X1", "ctrl"],
        ["RCD:N_OUT", "EH:X2", "neutral"],
        ["S1:OUT", "HL:X1", "ctrl"],
        ["RCD:N_OUT", "HL:X2", "neutral"]
      ]
    },
    {
      key: "motor-selflock",
      code: "LAB 04",
      category: "motor",
      diff: "考证核心 · ★★☆",
      badgeClass: "b-lime",
      title: "电机启保停自锁控制",
      desc: "低压电工考证必考电路：按下启动 SB2（或手按接触器 KM 顶部）实现 13-14 自锁运转，按 SB1 停机。",
      tags: ["接触器 KM", "自锁 13-14", "绿运行灯", "760 W"],
      toast: "LAB 04 · 合上空开后按绿色 SB2（或直接按接触器 KM 顶部）测试自锁运转",
      components: [
        { type: "PWR", id: "PWR", x: -4.15, z: RAIL_REAR },
        { type: "MCB", id: "MCB", x: -2.2, z: RAIL_REAR },
        { type: "KM", id: "KM", x: 0.25, z: RAIL_REAR },
        { type: "HL_G", id: "HL", x: 2.35, z: RAIL_REAR },
        { type: "MOTOR", id: "MOTOR", x: 4.15, z: RAIL_REAR },
        { type: "SB_NC", id: "SB1", x: -1.45, z: RAIL_FRONT },
        { type: "SB_NO", id: "SB2", x: 1.15, z: RAIL_FRONT }
      ],
      wires: [
        ["PWR:L", "MCB:L_IN", "live"],
        ["PWR:N", "MCB:N_IN", "neutral"],
        ["PWR:PE", "MOTOR:PE", "pe"],
        ["MCB:L_OUT", "SB1:11", "live"],
        ["SB1:12", "SB2:13", "ctrl"],
        ["SB2:14", "KM:A1", "ctrl"],
        ["SB1:12", "KM:13", "ctrl"],
        ["KM:14", "KM:A1", "ctrl"],
        ["MCB:N_OUT", "KM:A2", "neutral"],
        ["MCB:L_OUT", "KM:1", "live"],
        ["KM:2", "MOTOR:F", "live"],
        ["MCB:N_OUT", "MOTOR:N", "neutral"],
        ["KM:2", "HL:X1", "ctrl"],
        ["MCB:N_OUT", "HL:X2", "neutral"]
      ]
    },
    {
      key: "two-place-ctrl",
      code: "LAB 05",
      category: "motor",
      diff: "车间实用 · ★★☆",
      badgeClass: "b-lime",
      title: "两地启停联控电机",
      desc: "车间甲/乙两处工位各装一套启停按钮：两地停止按钮串联、两地启动按钮并联，任意工位均可启停。",
      tags: ["双停串联", "双启并联", "接触器 KM", "电机"],
      toast: "LAB 05 · 任意按下甲/乙绿色启动均可开机，任意按下红色停止即可停机",
      components: [
        { type: "PWR", id: "PWR", x: -4.2, z: RAIL_REAR },
        { type: "MCB", id: "MCB", x: -2.2, z: RAIL_REAR },
        { type: "KM", id: "KM", x: 0.25, z: RAIL_REAR },
        { type: "HL_G", id: "HL", x: 2.35, z: RAIL_REAR },
        { type: "MOTOR", id: "MOTOR", x: 4.15, z: RAIL_REAR },
        { type: "SB_NC", id: "SB1_A", x: -3.2, z: RAIL_FRONT },
        { type: "SB_NC", id: "SB1_B", x: -1.35, z: RAIL_FRONT },
        { type: "SB_NO", id: "SB2_A", x: 0.6, z: RAIL_FRONT },
        { type: "SB_NO", id: "SB2_B", x: 2.45, z: RAIL_FRONT }
      ],
      wires: [
        ["PWR:L", "MCB:L_IN", "live"],
        ["PWR:N", "MCB:N_IN", "neutral"],
        ["PWR:PE", "MOTOR:PE", "pe"],
        ["MCB:L_OUT", "SB1_A:11", "live"],
        ["SB1_A:12", "SB1_B:11", "ctrl"],
        ["SB1_B:12", "SB2_A:13", "ctrl"],
        ["SB1_B:12", "SB2_B:13", "ctrl"],
        ["SB1_B:12", "KM:13", "ctrl"],
        ["SB2_A:14", "KM:A1", "ctrl"],
        ["SB2_B:14", "KM:A1", "ctrl"],
        ["KM:14", "KM:A1", "ctrl"],
        ["MCB:N_OUT", "KM:A2", "neutral"],
        ["MCB:L_OUT", "KM:1", "live"],
        ["KM:2", "MOTOR:F", "live"],
        ["MCB:N_OUT", "MOTOR:N", "neutral"],
        ["KM:2", "HL:X1", "ctrl"],
        ["MCB:N_OUT", "HL:X2", "neutral"]
      ]
    },
    {
      key: "motor-fwd-rev",
      code: "LAB 06",
      category: "motor",
      diff: "考证压轴 · ★★★",
      badgeClass: "b-lime",
      title: "电机正反转电气互锁",
      desc: "利用 KM1(21-22) 与 KM2(21-22) 常闭触点交叉互锁，防止正反转接触器同时吸合造成电源冲突！",
      tags: ["KM1 正转", "KM2 反转", "常闭互锁 21-22", "正反转电机"],
      toast: "LAB 06 · 合闸后先按 正转 启动，再按 反转 会被互锁保护；需先按 停止 再换向",
      components: [
        { type: "PWR", id: "PWR", x: -4.65, z: RAIL_REAR },
        { type: "MCB", id: "MCB", x: -3.0, z: RAIL_REAR },
        { type: "KM", id: "KM1", x: -0.8, z: RAIL_REAR },
        { type: "KM", id: "KM2", x: 1.7, z: RAIL_REAR },
        { type: "MOTOR", id: "MOTOR", x: 4.1, z: RAIL_REAR },
        { type: "SB_NC", id: "SB_STOP", x: -2.4, z: RAIL_FRONT },
        { type: "SB_NO", id: "SB_FWD", x: 0.0, z: RAIL_FRONT },
        { type: "SB_NO", id: "SB_REV", x: 2.4, z: RAIL_FRONT }
      ],
      wires: [
        ["PWR:L", "MCB:L_IN", "live"],
        ["PWR:N", "MCB:N_IN", "neutral"],
        ["PWR:PE", "MOTOR:PE", "pe"],
        ["MCB:L_OUT", "SB_STOP:11", "live"],
        // Forward branch interlocked by KM2:21-22
        ["SB_STOP:12", "SB_FWD:13", "ctrl"],
        ["SB_STOP:12", "KM1:13", "ctrl"],
        ["SB_FWD:14", "KM2:21", "ctrl"],
        ["KM1:14", "KM2:21", "ctrl"],
        ["KM2:22", "KM1:A1", "ctrl"],
        ["MCB:N_OUT", "KM1:A2", "neutral"],
        // Reverse branch interlocked by KM1:21-22
        ["SB_STOP:12", "SB_REV:13", "ctrl"],
        ["SB_STOP:12", "KM2:13", "ctrl"],
        ["SB_REV:14", "KM1:21", "ctrl"],
        ["KM2:14", "KM1:21", "ctrl"],
        ["KM1:22", "KM2:A1", "ctrl"],
        ["MCB:N_OUT", "KM2:A2", "neutral"],
        // Motor F / R / N
        ["MCB:L_OUT", "KM1:1", "live"],
        ["KM1:2", "MOTOR:F", "live"],
        ["MCB:L_OUT", "KM2:1", "live"],
        ["KM2:2", "MOTOR:R", "ctrl"],
        ["MCB:N_OUT", "MOTOR:N", "neutral"]
      ]
    },
    {
      key: "delay-overload",
      code: "LAB 07",
      category: "auto",
      diff: "工业进阶 · ★★★",
      badgeClass: "b-coral",
      title: "延时启动与过载声光报警",
      desc: "延时继电器 KT 通电计时 3s 自动起动电机；点击热继电器 FR 模拟过载脱扣，立即停机并鸣响蜂鸣器。",
      tags: ["延时 KT", "热继 FR", "蜂鸣器", "急停"],
      toast: "LAB 07 · 合上空开与 S1 等待 3秒延时起动；点击 FR 红色测试钮可触发过载报警",
      components: [
        { type: "PWR", id: "PWR", x: -4.55, z: RAIL_REAR },
        { type: "MCB", id: "MCB", x: -2.8, z: RAIL_REAR },
        { type: "KT", id: "KT", x: -1.0, z: RAIL_REAR },
        { type: "FR", id: "FR", x: 0.75, z: RAIL_REAR },
        { type: "BUZZER", id: "BZ", x: 2.35, z: RAIL_REAR },
        { type: "MOTOR", id: "MOTOR", x: 4.05, z: RAIL_REAR },
        { type: "ESTOP", id: "ESTOP", x: -1.75, z: RAIL_FRONT },
        { type: "SW1", id: "S1", x: 0.85, z: RAIL_FRONT }
      ],
      wires: [
        ["PWR:L", "MCB:L_IN", "live"],
        ["PWR:N", "MCB:N_IN", "neutral"],
        ["PWR:PE", "MOTOR:PE", "pe"],
        ["MCB:L_OUT", "ESTOP:11", "live"],
        ["ESTOP:12", "S1:IN", "ctrl"],
        ["S1:OUT", "FR:95", "ctrl"],
        ["FR:96", "KT:A1", "ctrl"],
        ["MCB:N_OUT", "KT:A2", "neutral"],
        ["FR:96", "KT:67", "live"],
        ["KT:68", "MOTOR:F", "live"],
        ["MCB:N_OUT", "MOTOR:N", "neutral"],
        ["MCB:L_OUT", "FR:97", "live"],
        ["FR:98", "BZ:X1", "ctrl"],
        ["MCB:N_OUT", "BZ:X2", "neutral"]
      ]
    },
    {
      key: "limit-stop",
      code: "LAB 08",
      category: "auto",
      diff: "行程保护 · ★★★",
      badgeClass: "b-coral",
      title: "行程限位自动停机与到位指示",
      desc: "电机正转驱动工作台触碰限位开关 SQ 后，SQ(11-12) 断开自锁回路停机，同时 SQ(13-14) 点亮红色到位灯。",
      tags: ["限位 SQ", "接触器 KM", "红到位灯", "自锁停机"],
      toast: "LAB 08 · 启动电机后，点击导轨上的「行程限位 SQ」模拟工装到位自动停机",
      components: [
        { type: "PWR", id: "PWR", x: -4.6, z: RAIL_REAR },
        { type: "MCB", id: "MCB", x: -2.9, z: RAIL_REAR },
        { type: "KM", id: "KM", x: -0.75, z: RAIL_REAR },
        { type: "SQ", id: "SQ", x: 1.2, z: RAIL_REAR },
        { type: "HL_R", id: "HLR", x: 2.6, z: RAIL_REAR },
        { type: "MOTOR", id: "MOTOR", x: 4.2, z: RAIL_REAR },
        { type: "SB_NC", id: "SB1", x: -1.45, z: RAIL_FRONT },
        { type: "SB_NO", id: "SB2", x: 1.15, z: RAIL_FRONT }
      ],
      wires: [
        ["PWR:L", "MCB:L_IN", "live"],
        ["PWR:N", "MCB:N_IN", "neutral"],
        ["PWR:PE", "MOTOR:PE", "pe"],
        ["MCB:L_OUT", "SB1:11", "live"],
        ["SB1:12", "SQ:11", "ctrl"],
        ["SQ:12", "SB2:13", "ctrl"],
        ["SQ:12", "KM:13", "ctrl"],
        ["SB2:14", "KM:A1", "ctrl"],
        ["KM:14", "KM:A1", "ctrl"],
        ["MCB:N_OUT", "KM:A2", "neutral"],
        ["MCB:L_OUT", "KM:1", "live"],
        ["KM:2", "MOTOR:F", "live"],
        ["MCB:N_OUT", "MOTOR:N", "neutral"],
        ["MCB:L_OUT", "SQ:13", "live"],
        ["SQ:14", "HLR:X1", "ctrl"],
        ["MCB:N_OUT", "HLR:X2", "neutral"]
      ]
    },
    {
      key: "water-tank",
      code: "LAB 09",
      category: "auto",
      diff: "综合控制 · ★★★",
      badgeClass: "b-coral",
      title: "水塔液位手/自动抽水控制",
      desc: "用三档旋钮切换【手动 / 停止 / 自动】：自动模式下缺水时浮球闭合驱动中继 KA 抽水，水满自动断开停泵。",
      tags: ["三档旋钮", "浮球开关", "中继 KA", "水泵电机"],
      toast: "LAB 09 · 合闸后点击三档旋钮切至「自动」抽水，再点浮球开关切换「满水停泵」",
      components: [
        { type: "PWR", id: "PWR", x: -4.45, z: RAIL_REAR },
        { type: "MCB", id: "MCB", x: -2.65, z: RAIL_REAR },
        { type: "KA", id: "KA", x: -0.75, z: RAIL_REAR },
        { type: "FLOAT", id: "FL", x: 1.05, z: RAIL_REAR },
        { type: "HL_G", id: "HL", x: 2.6, z: RAIL_REAR },
        { type: "MOTOR", id: "MOTOR", x: 4.2, z: RAIL_REAR },
        { type: "SEL3", id: "SEL", x: -0.2, z: RAIL_FRONT }
      ],
      wires: [
        ["PWR:L", "MCB:L_IN", "live"],
        ["PWR:N", "MCB:N_IN", "neutral"],
        ["PWR:PE", "MOTOR:PE", "pe"],
        ["MCB:L_OUT", "SEL:COM", "live"],
        ["SEL:M", "KA:A1", "ctrl"],
        ["SEL:A", "FL:COM", "ctrl"],
        ["FL:LO", "KA:A1", "ctrl"],
        ["MCB:N_OUT", "KA:A2", "neutral"],
        ["MCB:L_OUT", "KA:5", "live"],
        ["KA:9", "MOTOR:F", "live"],
        ["MCB:N_OUT", "MOTOR:N", "neutral"],
        ["KA:9", "HL:X1", "ctrl"],
        ["MCB:N_OUT", "HL:X2", "neutral"]
      ]
    },
    {
      key: "fault-open-wire",
      code: "LAB 10",
      category: "fault",
      diff: "排故实战 · ★★★",
      badgeClass: "b-amber",
      title: "万用表排故：控制线内部断芯",
      desc: "本台已接好自锁回路但按下 SB2 电机不动！请用右侧万用表测表查出断芯导线，剪掉并重接使其恢复运行。",
      tags: ["万用表排故", "隐蔽断芯", "剪线修复", "自锁恢复"],
      toast: "LAB 10 · 合闸后按 SB2 无反应！切左侧「测表」排查 220V 断点并用「剪线」重接",
      components: [
        { type: "PWR", id: "PWR", x: -4.15, z: RAIL_REAR },
        { type: "MCB", id: "MCB", x: -2.2, z: RAIL_REAR },
        { type: "KM", id: "KM", x: 0.25, z: RAIL_REAR },
        { type: "HL_G", id: "HL", x: 2.35, z: RAIL_REAR },
        { type: "MOTOR", id: "MOTOR", x: 4.15, z: RAIL_REAR },
        { type: "SB_NC", id: "SB1", x: -1.45, z: RAIL_FRONT },
        { type: "SB_NO", id: "SB2", x: 1.15, z: RAIL_FRONT }
      ],
      wires: [
        ["PWR:L", "MCB:L_IN", "live"],
        ["PWR:N", "MCB:N_IN", "neutral"],
        ["PWR:PE", "MOTOR:PE", "pe"],
        ["MCB:L_OUT", "SB1:11", "live"],
        ["SB1:12", "SB2:13", "ctrl", "open"], // hidden broken core fault!
        ["SB2:14", "KM:A1", "ctrl"],
        ["SB1:12", "KM:13", "ctrl"],
        ["KM:14", "KM:A1", "ctrl"],
        ["MCB:N_OUT", "KM:A2", "neutral"],
        ["MCB:L_OUT", "KM:1", "live"],
        ["KM:2", "MOTOR:F", "live"],
        ["MCB:N_OUT", "MOTOR:N", "neutral"],
        ["KM:2", "HL:X1", "ctrl"],
        ["MCB:N_OUT", "HL:X2", "neutral"]
      ]
    },
    {
      key: "empty",
      code: "SANDBOX",
      category: "sandbox",
      diff: "自由创作 · 22 种器件",
      badgeClass: "b-ink",
      title: "空白自由搭接实验台",
      desc: "清空全部器件与导线，从底部 4 大器件库自由添置 22 种工业元器件，搭建任意控制电路或实测万用表。",
      tags: ["22 种器件", "自由接线", "万用表实测", "短路保护"],
      toast: "自由实验台 · 从底部 4 类器件标签页自由添加 22 种器件搭接电路",
      components: [],
      wires: []
    }
  ];

  return { LABS };
})();
