/**
 * Dynamic component-instance electrical circuit graph solver.
 * Supports 22 industrial components, open-wire fault simulation,
 * CW/CCW motor direction, RCD leakage trip, fuse blow, KM/KA/KT relays,
 * limit switch, float switch, 3-position selector, and V / A / Ω multimeter.
 */
window.VoltSimulator = (() => {
  function nodeKey(compId, termId) {
    return `${compId}:${termId}`;
  }

  function addEdge(adj, a, b, meta) {
    if (!adj.has(a)) adj.set(a, []);
    if (!adj.has(b)) adj.set(b, []);
    adj.get(a).push({ to: b, meta });
    adj.get(b).push({ to: a, meta });
  }

  function bfsMulti(adj, seeds) {
    const visited = new Set(seeds);
    const queue = [...seeds];
    while (queue.length > 0) {
      const cur = queue.shift();
      for (const edge of adj.get(cur) || []) {
        if (!visited.has(edge.to)) {
          visited.add(edge.to);
          queue.push(edge.to);
        }
      }
    }
    return visited;
  }

  function findShortestPathMulti(adj, startNodes, targetSet) {
    const visited = new Set(startNodes);
    const parent = new Map();
    const queue = [...startNodes];
    while (queue.length > 0) {
      const cur = queue.shift();
      if (targetSet.has(cur)) {
        const wireIds = [];
        const breakerIds = [];
        const fuseIds = [];
        let step = cur;
        while (parent.has(step)) {
          const info = parent.get(step);
          if (info.meta) {
            if (info.meta.wireId) wireIds.push(info.meta.wireId);
            if (info.meta.breakerId) breakerIds.push(info.meta.breakerId);
            if (info.meta.fuseId) fuseIds.push(info.meta.fuseId);
          }
          step = info.prev;
        }
        return { wireIds, breakerIds, fuseIds };
      }
      for (const edge of adj.get(cur) || []) {
        if (!visited.has(edge.to)) {
          visited.add(edge.to);
          parent.set(edge.to, { prev: cur, meta: edge.meta });
          queue.push(edge.to);
        }
      }
    }
    return null;
  }

  function buildGraph(components, wires, relayStates, breakerOverride, fuseOverride) {
    const adj = new Map();

    for (const w of wires) {
      if (w.fault === "open") continue; // open-circuit faulty wire
      addEdge(adj, w.from, w.to, { wireId: w.id });
    }

    for (const comp of components) {
      if (comp.type === "MCB" || comp.type === "RCD") {
        const st =
          breakerOverride && breakerOverride[comp.id]
            ? breakerOverride[comp.id]
            : comp.state.status;
        if (st === "ON") {
          addEdge(adj, nodeKey(comp.id, "L_IN"), nodeKey(comp.id, "L_OUT"), {
            breakerId: comp.id
          });
          addEdge(adj, nodeKey(comp.id, "N_IN"), nodeKey(comp.id, "N_OUT"), {
            breakerId: comp.id
          });
        }
      } else if (comp.type === "FUSE") {
        const isBlown = fuseOverride && fuseOverride.has(comp.id) ? true : comp.state.blown;
        if (!isBlown) {
          addEdge(adj, nodeKey(comp.id, "IN"), nodeKey(comp.id, "OUT"), {
            fuseId: comp.id
          });
        }
      } else if (comp.type === "SW1") {
        if (comp.state.on) {
          addEdge(adj, nodeKey(comp.id, "IN"), nodeKey(comp.id, "OUT"), { internal: true });
        }
      } else if (comp.type === "SW2") {
        const pos = comp.state.pos === "L2" ? "L2" : "L1";
        addEdge(adj, nodeKey(comp.id, "COM"), nodeKey(comp.id, pos), { internal: true });
      } else if (comp.type === "SEL3") {
        if (comp.state.pos === "M") {
          addEdge(adj, nodeKey(comp.id, "COM"), nodeKey(comp.id, "M"), { internal: true });
        } else if (comp.state.pos === "A") {
          addEdge(adj, nodeKey(comp.id, "COM"), nodeKey(comp.id, "A"), { internal: true });
        }
      } else if (comp.type === "SB_NC") {
        if (!comp.state.pressed) {
          addEdge(adj, nodeKey(comp.id, "11"), nodeKey(comp.id, "12"), { internal: true });
        }
      } else if (comp.type === "SB_NO") {
        if (comp.state.pressed) {
          addEdge(adj, nodeKey(comp.id, "13"), nodeKey(comp.id, "14"), { internal: true });
        }
      } else if (comp.type === "ESTOP") {
        if (!comp.state.latched) {
          addEdge(adj, nodeKey(comp.id, "11"), nodeKey(comp.id, "12"), { internal: true });
        }
      } else if (comp.type === "SQ") {
        if (!comp.state.triggered) {
          addEdge(adj, nodeKey(comp.id, "11"), nodeKey(comp.id, "12"), { internal: true });
        } else {
          addEdge(adj, nodeKey(comp.id, "13"), nodeKey(comp.id, "14"), { internal: true });
        }
      } else if (comp.type === "FLOAT") {
        const target = comp.state.high ? "HI" : "LO";
        addEdge(adj, nodeKey(comp.id, "COM"), nodeKey(comp.id, target), { internal: true });
      } else if (comp.type === "FR") {
        if (!comp.state.tripped) {
          addEdge(adj, nodeKey(comp.id, "95"), nodeKey(comp.id, "96"), { internal: true });
        } else {
          addEdge(adj, nodeKey(comp.id, "97"), nodeKey(comp.id, "98"), { internal: true });
        }
      } else if (comp.type === "KM") {
        const active = !!relayStates[comp.id] || !!comp.state.manualPressed;
        if (active) {
          addEdge(adj, nodeKey(comp.id, "1"), nodeKey(comp.id, "2"), { internal: true });
          addEdge(adj, nodeKey(comp.id, "13"), nodeKey(comp.id, "14"), { internal: true });
        } else {
          addEdge(adj, nodeKey(comp.id, "21"), nodeKey(comp.id, "22"), { internal: true });
        }
      } else if (comp.type === "KA") {
        if (relayStates[comp.id]) {
          addEdge(adj, nodeKey(comp.id, "5"), nodeKey(comp.id, "9"), { internal: true });
        } else {
          addEdge(adj, nodeKey(comp.id, "1"), nodeKey(comp.id, "9"), { internal: true });
        }
      } else if (comp.type === "KT") {
        if (comp.state.timedOut) {
          addEdge(adj, nodeKey(comp.id, "67"), nodeKey(comp.id, "68"), { internal: true });
        } else {
          addEdge(adj, nodeKey(comp.id, "55"), nodeKey(comp.id, "56"), { internal: true });
        }
      }
    }

    return adj;
  }

  function isPoweredAcross(liveSet, neutralSet, a, b) {
    return (liveSet.has(a) && neutralSet.has(b)) || (liveSet.has(b) && neutralSet.has(a));
  }

  function evaluateCircuit(components, wires) {
    const lSeeds = [];
    const nSeeds = [];
    const peSeeds = [];
    const relayStates = {};
    const ktCoilStates = {};

    for (const c of components) {
      if (c.type === "PWR") {
        lSeeds.push(nodeKey(c.id, "L"));
        nSeeds.push(nodeKey(c.id, "N"));
        peSeeds.push(nodeKey(c.id, "PE"));
      } else if (c.type === "KM" || c.type === "KA") {
        relayStates[c.id] = !!c.state.energized;
      } else if (c.type === "KT") {
        ktCoilStates[c.id] = false;
      }
    }

    const nSeedSet = new Set(nSeeds);
    const hasRelay = Object.keys(relayStates).length > 0;
    let adj = new Map();
    let liveSet = new Set();
    let neutralSet = new Set();
    let peSet = new Set();
    let shortCircuit = false;
    let unprotectedShort = false;
    let shortFaultWires = [];
    const trippedBreakerIds = new Set();
    const blownFuseIds = new Set();

    const maxPasses = hasRelay ? 8 : 1;
    for (let pass = 0; pass < maxPasses; pass++) {
      adj = buildGraph(components, wires, relayStates, null, null);
      liveSet = bfsMulti(adj, lSeeds);
      neutralSet = bfsMulti(adj, nSeeds);
      peSet = bfsMulti(adj, peSeeds);

      const hitN = nSeeds.some((n) => liveSet.has(n));
      if (hitN) {
        shortCircuit = true;
        const path = findShortestPathMulti(adj, lSeeds, nSeedSet);
        if (path) {
          shortFaultWires = path.wireIds;
          if (path.fuseIds.length > 0) {
            for (const fid of path.fuseIds) blownFuseIds.add(fid);
          } else if (path.breakerIds.length > 0) {
            for (const id of path.breakerIds) trippedBreakerIds.add(id);
          } else {
            unprotectedShort = true;
          }
        } else {
          unprotectedShort = true;
        }
        for (const k of Object.keys(relayStates)) relayStates[k] = false;
        break;
      }

      if (!hasRelay) break;

      let changed = false;
      for (const c of components) {
        if (c.type === "KM" || c.type === "KA") {
          const next = isPoweredAcross(liveSet, neutralSet, nodeKey(c.id, "A1"), nodeKey(c.id, "A2"));
          if (next !== relayStates[c.id]) {
            relayStates[c.id] = next;
            changed = true;
          }
        }
      }
      if (!changed) break;
    }

    if (shortCircuit && (trippedBreakerIds.size > 0 || blownFuseIds.size > 0)) {
      const override = {};
      for (const id of trippedBreakerIds) override[id] = "TRIPPED";
      adj = buildGraph(components, wires, relayStates, override, blownFuseIds);
      liveSet = bfsMulti(adj, lSeeds);
      neutralSet = bfsMulti(adj, nSeeds);
      peSet = bfsMulti(adj, peSeeds);
    }

    if (!shortCircuit) {
      for (const c of components) {
        if (c.type === "KT") {
          ktCoilStates[c.id] = isPoweredAcross(liveSet, neutralSet, nodeKey(c.id, "A1"), nodeKey(c.id, "A2"));
        }
      }
    }

    const kmStates = {};
    const kaStates = {};
    for (const c of components) {
      if (c.type === "KM") kmStates[c.id] = !!relayStates[c.id];
      else if (c.type === "KA") kaStates[c.id] = !!relayStates[c.id];
    }

    const loads = {};
    const motorDirs = {}; // "FWD" | "REV" | "CONFLICT" | "STOP"
    let totalWatts = 0;

    for (const c of components) {
      if (c.type === "LAMP") {
        const on = isPoweredAcross(liveSet, neutralSet, nodeKey(c.id, "X1"), nodeKey(c.id, "X2"));
        loads[c.id] = on;
        if (on) totalWatts += 40;
      } else if (c.type === "HL_G" || c.type === "HL_R") {
        const on = isPoweredAcross(liveSet, neutralSet, nodeKey(c.id, "X1"), nodeKey(c.id, "X2"));
        loads[c.id] = on;
        if (on) totalWatts += 5;
      } else if (c.type === "BUZZER") {
        const on = isPoweredAcross(liveSet, neutralSet, nodeKey(c.id, "X1"), nodeKey(c.id, "X2"));
        loads[c.id] = on;
        if (on) totalWatts += 10;
      } else if (c.type === "HEATER") {
        const on = isPoweredAcross(liveSet, neutralSet, nodeKey(c.id, "X1"), nodeKey(c.id, "X2"));
        loads[c.id] = on;
        if (on) totalWatts += 1000;
      } else if (c.type === "MOTOR") {
        const fwd = isPoweredAcross(liveSet, neutralSet, nodeKey(c.id, "F"), nodeKey(c.id, "N"));
        const rev = isPoweredAcross(liveSet, neutralSet, nodeKey(c.id, "R"), nodeKey(c.id, "N"));
        loads[`${c.id}_PE`] = peSet.has(nodeKey(c.id, "PE"));
        if (fwd && rev) {
          loads[c.id] = false;
          motorDirs[c.id] = "CONFLICT";
        } else if (fwd) {
          loads[c.id] = true;
          motorDirs[c.id] = "FWD";
          totalWatts += 750;
        } else if (rev) {
          loads[c.id] = true;
          motorDirs[c.id] = "REV";
          totalWatts += 750;
        } else {
          loads[c.id] = false;
          motorDirs[c.id] = "STOP";
        }
      }
    }

    for (const on of Object.values(kmStates)) if (on) totalWatts += 5;
    for (const on of Object.values(kaStates)) if (on) totalWatts += 3;
    for (const on of Object.values(ktCoilStates)) if (on) totalWatts += 4;

    const energizedWireIds = new Set();
    for (const w of wires) {
      if (w.fault === "open") continue;
      if (liveSet.has(w.from) && liveSet.has(w.to)) {
        energizedWireIds.add(w.id);
      }
    }

    const anyBreakerOn = components.some(
      (c) => (c.type === "MCB" || c.type === "RCD") && c.state.status === "ON" && !trippedBreakerIds.has(c.id)
    );

    const liveWhenOffIds = [];
    if (anyBreakerOn && !unprotectedShort) {
      for (const c of components) {
        if ((c.type === "LAMP" || c.type === "HL_G" || c.type === "HL_R") && !loads[c.id]) {
          if (liveSet.has(nodeKey(c.id, "X1")) || liveSet.has(nodeKey(c.id, "X2"))) {
            liveWhenOffIds.push(c.id);
          }
        }
      }
    }

    const hasPwr = lSeeds.length > 0;
    const voltage = hasPwr && anyBreakerOn ? 220.0 : 0.0;
    const totalAmps = totalWatts > 0 ? totalWatts / 220.0 : 0.0;
    const eqOhms = totalWatts > 0 ? (220.0 * 220.0) / totalWatts : Infinity;

    return {
      adj,
      liveSet,
      neutralSet,
      peSet,
      kmStates,
      kaStates,
      ktCoilStates,
      loads,
      motorDirs,
      liveWhenOffIds,
      totalWatts,
      voltage,
      totalAmps,
      eqOhms,
      energizedWireIds,
      shortCircuit,
      unprotectedShort,
      shortFaultWires,
      blownFuseIds: Array.from(blownFuseIds),
      trippedMcbIds: Array.from(trippedBreakerIds),
      anyMcbOn: anyBreakerOn
    };
  }

  function formatOhms(ohms) {
    if (!isFinite(ohms)) return "OL";
    if (ohms >= 1000) return `${(ohms / 1000).toFixed(2)} kΩ`;
    return `${ohms.toFixed(1)} Ω`;
  }

  function measureMultimeter(components, sim, { mode, redProbe, blackProbe }) {
    if (!redProbe || !blackProbe) {
      return {
        reading: mode === "VAC" ? "0.0 V" : "OL",
        hint: !redProbe ? "点选红表笔端子" : "点选黑表笔端子",
        warn: false,
        beep: false
      };
    }

    if (mode === "VAC") {
      if (!sim.anyMcbOn) {
        const isUpL = redProbe.endsWith(":L") || blackProbe.endsWith(":L");
        const isUpN = redProbe.endsWith(":N") || blackProbe.endsWith(":N");
        if (isUpL && isUpN) {
          return { reading: "220.0 V", hint: "进线交流电压 220V", warn: false, beep: false };
        }
        return { reading: "0.0 V", hint: "下级处于断电状态", warn: false, beep: false };
      }
      const spanLN =
        (sim.liveSet.has(redProbe) && sim.neutralSet.has(blackProbe)) ||
        (sim.liveSet.has(blackProbe) && sim.neutralSet.has(redProbe));
      if (spanLN) {
        return { reading: "220.0 V", hint: "正常 220V AC 电位差", warn: false, beep: false };
      }
      if (sim.liveSet.has(redProbe) && sim.liveSet.has(blackProbe)) {
        return { reading: "0.0 V", hint: "同火线等电位", warn: false, beep: false };
      }
      if (sim.neutralSet.has(redProbe) && sim.neutralSet.has(blackProbe)) {
        return { reading: "0.0 V", hint: "同零线等电位", warn: false, beep: false };
      }
      return { reading: "0.0 V", hint: "无电位差（前级断路）", warn: false, beep: false };
    }

    if (sim.anyMcbOn && (sim.liveSet.has(redProbe) || sim.liveSet.has(blackProbe))) {
      return {
        reading: "ERR!",
        hint: "⚠️ 带电禁测电阻！请断空开",
        warn: true,
        beep: false
      };
    }

    if (redProbe === blackProbe) {
      return { reading: "0.1 Ω", hint: "同端子直通（蜂鸣）", warn: false, beep: true };
    }

    const compA = bfsMulti(sim.adj, [redProbe]);
    if (compA.has(blackProbe)) {
      return { reading: "0.2 Ω", hint: "🔊 线路导通良好", warn: false, beep: true };
    }

    const compB = bfsMulti(sim.adj, [blackProbe]);
    const componentOhms = [];
    for (const c of components) {
      if (c.type === "MOTOR") {
        componentOhms.push([`${c.id}:F`, `${c.id}:N`, 64.5, "电机正转绕组阻值"]);
        componentOhms.push([`${c.id}:R`, `${c.id}:N`, 64.5, "电机反转绕组阻值"]);
      } else if (c.type === "KM") componentOhms.push([`${c.id}:A1`, `${c.id}:A2`, 360.0, "接触器线圈阻值"]);
      else if (c.type === "KA") componentOhms.push([`${c.id}:A1`, `${c.id}:A2`, 520.0, "中间继电器线圈"]);
      else if (c.type === "KT") componentOhms.push([`${c.id}:A1`, `${c.id}:A2`, 420.0, "时间继电器线圈"]);
      else if (c.type === "LAMP") componentOhms.push([`${c.id}:X1`, `${c.id}:X2`, 1210.0, "照明灯等效阻值"]);
      else if (c.type === "HL_G" || c.type === "HL_R") componentOhms.push([`${c.id}:X1`, `${c.id}:X2`, 9680.0, "指示灯等效阻值"]);
      else if (c.type === "BUZZER") componentOhms.push([`${c.id}:X1`, `${c.id}:X2`, 4840.0, "蜂鸣器线圈阻值"]);
      else if (c.type === "HEATER") componentOhms.push([`${c.id}:X1`, `${c.id}:X2`, 48.4, "电加热管阻值"]);
    }

    for (const [p1, p2, ohms, desc] of componentOhms) {
      if ((compA.has(p1) && compB.has(p2)) || (compA.has(p2) && compB.has(p1))) {
        return { reading: formatOhms(ohms), hint: desc, warn: false, beep: false };
      }
    }

    return { reading: "OL", hint: "断路 / 导线或触点断开", warn: false, beep: false };
  }

  return {
    evaluateCircuit,
    measureMultimeter,
    formatOhms,
    nodeKey
  };
})();
