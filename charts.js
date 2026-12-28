// IoTShield High-DPI Canvas Visualizations (Topology, Temporal Stream, Evaluation Charts)

window.IoTShieldCharts = (function () {
  function fitCanvas(canvas) {
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetW = Math.round(rect.width * dpr);
    const targetH = Math.round(rect.height * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, w: rect.width, h: rect.height };
  }

  function safeRoundRect(ctx, x, y, w, h, r) {
    if (typeof ctx.roundRect === 'function') {
      ctx.roundRect(x, y, w, h, r);
      return;
    }
    const rad = Array.isArray(r) ? r[0] : r;
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h);
    ctx.lineTo(x, y + h);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
  }

  function statusColor(status, type) {
    if (type === 'gateway') return '#22d3ee';
    if (type === 'twin') return '#06b6d4';
    if (status === 'attacked') return '#f43f5e';
    if (status === 'pending') return '#f59e0b';
    if (status === 'isolated') return '#a855f7';
    if (status === 'throttled') return '#22d3ee';
    return '#10b981';
  }

  function typeGlyph(type) {
    switch (type) {
      case 'gateway': return 'AI';
      case 'twin': return 'DT';
      case 'camera': return 'CAM';
      case 'medical': return 'MED';
      case 'plc': return 'PLC';
      case 'hub': return 'HUB';
      case 'lock': return 'LCK';
      default: return 'IOT';
    }
  }

  function computeNodePositions(devices, w, h) {
    const cx = w * 0.5;
    const cy = h * 0.5;
    const outerR = Math.min(w, h) * 0.39;
    const innerR = Math.min(w, h) * 0.21;

    const peripherals = devices.filter((d) => d.type !== 'gateway' && d.type !== 'twin');
    const pos = {};

    pos['gw-core'] = { x: cx, y: cy };
    pos['dt-sim'] = { x: cx, y: cy - innerR * 0.92 };

    peripherals.forEach((d, i) => {
      const angle = (i / peripherals.length) * Math.PI * 2 - Math.PI * 0.42;
      const ring = i % 2 === 0 ? outerR : outerR * 0.72;
      const rx = ring * (w > h * 1.25 ? 1.22 : 1.02);
      const ry = ring * 0.94;
      pos[d.id] = {
        x: cx + Math.cos(angle) * rx,
        y: cy + Math.sin(angle) * ry
      };
    });

    return pos;
  }

  function createTopologyRenderer(canvas, options = {}) {
    const interactive = Boolean(options.interactive);
    const getState = options.getState;
    const onSelectNode = options.onSelectNode;
    const tooltipEl = options.tooltipEl || null;

    let hoveredId = null;
    let lastPositions = {};
    let packets = [];
    let ripples = [];
    let rafId = null;
    let lastTs = 0;

    function spawnPacket(state) {
      const peripherals = state.devices.filter((d) => d.type !== 'gateway' && d.type !== 'twin');
      if (!peripherals.length) return;
      const src = peripherals[Math.floor(Math.random() * peripherals.length)];
      if (src.status === 'isolated') return;

      const isAttack = src.status === 'attacked' || src.status === 'pending';
      const rerouted = state.reroutedNodes && state.reroutedNodes[src.id];
      const targetId = rerouted ? 'dt-sim' : 'gw-core';

      packets.push({
        from: Math.random() > 0.35 || isAttack ? src.id : targetId,
        to: Math.random() > 0.35 || isAttack ? targetId : src.id,
        t: 0,
        speed: isAttack ? 0.021 : 0.0085 + Math.random() * 0.004,
        color: src.status === 'attacked' ? '#f43f5e' : src.status === 'pending' ? '#f59e0b' : rerouted ? '#22d3ee' : '#10b981',
        radius: isAttack ? 3.5 : 2.3
      });
    }

    function addRipple(nodeId, color) {
      ripples.push({ nodeId, r: 8, maxR: 54, alpha: 0.9, color });
    }

    function draw(ts) {
      const fit = fitCanvas(canvas);
      if (fit) {
        const { ctx, w, h } = fit;
        const state = getState();
        const dt = Math.min(32, ts - (lastTs || ts));
        lastTs = ts;

        ctx.clearRect(0, 0, w, h);

        const cx = w * 0.5;
        const cy = h * 0.5;
        const baseR = Math.min(w, h) * 0.19;
        [1, 1.55, 2.0].forEach((mult, idx) => {
          ctx.beginPath();
          ctx.arc(cx, cy, baseR * mult, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(34, 211, 238, ${0.09 - idx * 0.022})`;
          ctx.lineWidth = 1;
          ctx.setLineDash([4, 6]);
          ctx.stroke();
        });
        ctx.setLineDash([]);

        const sweepAngle = (ts * 0.00055) % (Math.PI * 2);
        const sweepGrad = ctx.createRadialGradient(cx, cy, 4, cx, cy, baseR * 2.05);
        sweepGrad.addColorStop(0, 'rgba(6, 182, 212, 0.14)');
        sweepGrad.addColorStop(1, 'rgba(6, 182, 212, 0)');
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, baseR * 2.05, sweepAngle, sweepAngle + 0.55);
        ctx.closePath();
        ctx.fillStyle = sweepGrad;
        ctx.fill();

        const pos = computeNodePositions(state.devices, w, h);
        lastPositions = pos;

        // Edges
        state.devices.forEach((d) => {
          if (d.id === 'gw-core') return;
          const p1 = pos[d.id];
          const p2 = pos['gw-core'];
          if (!p1 || !p2) return;

          ctx.beginPath();
          ctx.moveTo(p1.x, p1.y);
          ctx.lineTo(p2.x, p2.y);

          if (d.status === 'isolated') {
            ctx.strokeStyle = 'rgba(168, 85, 247, 0.38)';
            ctx.setLineDash([4, 5]);
            ctx.lineWidth = 1.4;
          } else if (d.status === 'attacked') {
            ctx.strokeStyle = 'rgba(244, 63, 94, 0.7)';
            ctx.lineWidth = 2.1;
          } else if (d.status === 'pending') {
            ctx.strokeStyle = 'rgba(245, 158, 11, 0.65)';
            ctx.setLineDash([5, 4]);
            ctx.lineWidth = 1.9;
          } else if (d.type === 'twin') {
            ctx.strokeStyle = 'rgba(34, 211, 238, 0.45)';
            ctx.setLineDash([3, 4]);
            ctx.lineWidth = 1.3;
          } else {
            ctx.strokeStyle = 'rgba(148, 163, 184, 0.18)';
            ctx.lineWidth = 1;
          }
          ctx.stroke();
          ctx.setLineDash([]);

          if (state.reroutedNodes && state.reroutedNodes[d.id] && pos['dt-sim']) {
            ctx.beginPath();
            ctx.moveTo(p1.x, p1.y);
            ctx.lineTo(pos['dt-sim'].x, pos['dt-sim'].y);
            ctx.strokeStyle = 'rgba(34, 211, 238, 0.75)';
            ctx.setLineDash([5, 4]);
            ctx.lineWidth = 1.8;
            ctx.stroke();
            ctx.setLineDash([]);
          }
        });

        // Packets
        if (!state.paused) {
          if (packets.length < 28 && Math.random() < (state.activeThreatCount > 0 ? 0.55 : 0.25)) {
            spawnPacket(state);
          }
          for (let i = packets.length - 1; i >= 0; i--) {
            const pkt = packets[i];
            pkt.t += pkt.speed * (dt / 16.67);
            if (pkt.t >= 1) {
              packets.splice(i, 1);
              continue;
            }
            const a = pos[pkt.from];
            const b = pos[pkt.to];
            if (!a || !b) continue;
            const px = a.x + (b.x - a.x) * pkt.t;
            const py = a.y + (b.y - a.y) * pkt.t;
            ctx.beginPath();
            ctx.arc(px, py, pkt.radius, 0, Math.PI * 2);
            ctx.fillStyle = pkt.color;
            ctx.shadowColor = pkt.color;
            ctx.shadowBlur = 9;
            ctx.fill();
            ctx.shadowBlur = 0;
          }
        }

        // Ripples
        for (let i = ripples.length - 1; i >= 0; i--) {
          const rp = ripples[i];
          const p = pos[rp.nodeId];
          rp.r += 0.9 * (dt / 16.67);
          rp.alpha -= 0.018 * (dt / 16.67);
          if (rp.alpha <= 0 || !p) {
            ripples.splice(i, 1);
            continue;
          }
          ctx.beginPath();
          ctx.arc(p.x, p.y, rp.r, 0, Math.PI * 2);
          ctx.strokeStyle = rp.color;
          ctx.globalAlpha = Math.max(0, rp.alpha);
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.globalAlpha = 1;
        }

        // Nodes
        state.devices.forEach((d) => {
          const p = pos[d.id];
          if (!p) return;
          const color = statusColor(d.status, d.type);
          const isCore = d.type === 'gateway';
          const isTwin = d.type === 'twin';
          const isHovered = d.id === hoveredId;
          const radius = isCore ? 23 : isTwin ? 15 : isHovered ? 15 : 12.5;

          if (d.status === 'attacked' || d.status === 'pending' || isCore) {
            const pulse = 1 + Math.sin(ts * (d.status === 'attacked' ? 0.012 : 0.004)) * 0.24;
            ctx.beginPath();
            ctx.arc(p.x, p.y, radius * 1.48 * pulse, 0, Math.PI * 2);
            ctx.fillStyle = d.status === 'attacked'
              ? 'rgba(244, 63, 94, 0.16)'
              : d.status === 'pending'
                ? 'rgba(245, 158, 11, 0.16)'
                : 'rgba(6, 182, 212, 0.12)';
            ctx.fill();
          }

          if (d.status === 'isolated') {
            ctx.beginPath();
            ctx.arc(p.x, p.y, radius + 6, 0, Math.PI * 2);
            ctx.strokeStyle = 'rgba(168, 85, 247, 0.8)';
            ctx.lineWidth = 1.6;
            ctx.setLineDash([4, 3]);
            ctx.stroke();
            ctx.setLineDash([]);
          }

          ctx.beginPath();
          ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
          ctx.fillStyle = isCore ? '#0a1f33' : '#0b1426';
          ctx.fill();
          ctx.lineWidth = isHovered ? 2.8 : isCore ? 2.6 : 1.9;
          ctx.strokeStyle = color;
          ctx.shadowColor = color;
          ctx.shadowBlur = isHovered || d.status === 'attacked' ? 14 : 6;
          ctx.stroke();
          ctx.shadowBlur = 0;

          ctx.fillStyle = '#f1f5f9';
          ctx.font = `600 ${isCore ? 10 : 7.5}px "JetBrains Mono", monospace`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(typeGlyph(d.type), p.x, p.y + 0.5);

          if (interactive || isCore || isTwin || d.status !== 'healthy') {
            ctx.fillStyle = d.status === 'attacked' ? '#fda4af' : d.status === 'pending' ? '#fcd34d' : 'rgba(226, 232, 240, 0.85)';
            ctx.font = `${isCore ? 600 : 500} ${isCore ? 10.5 : 9.2}px "Inter", sans-serif`;
            ctx.fillText(isCore ? 'IoTShield Core' : d.name, p.x, p.y + radius + 11);
          }
        });
      }

      rafId = requestAnimationFrame(draw);
    }

    function findNodeAt(clientX, clientY) {
      const rect = canvas.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;
      const state = getState();
      for (let i = state.devices.length - 1; i >= 0; i--) {
        const d = state.devices[i];
        const p = lastPositions[d.id];
        if (!p) continue;
        const r = d.type === 'gateway' ? 28 : 19;
        if (Math.hypot(x - p.x, y - p.y) <= r) return { d, x, y };
      }
      return null;
    }

    if (interactive) {
      canvas.style.cursor = 'pointer';
      canvas.addEventListener('mousemove', (e) => {
        const hit = findNodeAt(e.clientX, e.clientY);
        hoveredId = hit ? hit.d.id : null;
        if (tooltipEl) {
          if (hit) {
            const { d, x, y } = hit;
            tooltipEl.hidden = false;
            tooltipEl.style.left = Math.min(canvas.clientWidth - 175, Math.max(8, x + 14)) + 'px';
            tooltipEl.style.top = Math.min(canvas.clientHeight - 85, Math.max(8, y - 14)) + 'px';
            tooltipEl.innerHTML = `<strong>${d.name}</strong> (${d.criticality})<br><span style="color:#94a3b8">${d.ip} &middot; ${d.protocol}</span><br>Trust: <span style="color:${d.trust > 70 ? '#34d399' : '#fda4af'}">${d.trust}%</span> &middot; <span style="text-transform:uppercase">${d.status}</span>`;
          } else {
            tooltipEl.hidden = true;
          }
        }
      });
      canvas.addEventListener('mouseleave', () => {
        hoveredId = null;
        if (tooltipEl) tooltipEl.hidden = true;
      });
      canvas.addEventListener('click', (e) => {
        const hit = findNodeAt(e.clientX, e.clientY);
        if (hit && onSelectNode) onSelectNode(hit.d.id);
      });
    }

    rafId = requestAnimationFrame(draw);

    return {
      addRipple,
      destroy() {
        if (rafId) cancelAnimationFrame(rafId);
      }
    };
  }

  // Real-time Temporal Anomaly Score Chart
  function drawTelemetryChart(canvas, history) {
    const fit = fitCanvas(canvas);
    if (!fit || !history.length) return;
    const { ctx, w, h } = fit;
    ctx.clearRect(0, 0, w, h);

    const pad = { top: 14, right: 12, bottom: 22, left: 36 };
    const cw = w - pad.left - pad.right;
    const ch = h - pad.top - pad.bottom;

    [0, 0.25, 0.5, 0.65, 0.75, 1.0].forEach((val) => {
      const y = pad.top + ch * (1 - val);
      ctx.beginPath();
      ctx.moveTo(pad.left, y);
      ctx.lineTo(w - pad.right, y);
      if (val === 0.65) {
        ctx.strokeStyle = 'rgba(244, 63, 94, 0.55)';
        ctx.setLineDash([4, 4]);
      } else {
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.1)';
        ctx.setLineDash([]);
      }
      ctx.lineWidth = 1;
      ctx.stroke();

      if (val !== 0.25 && val !== 0.75) {
        ctx.fillStyle = val === 0.65 ? '#fda4af' : '#64748b';
        ctx.font = '500 9.5px "JetBrains Mono", monospace';
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillText(val.toFixed(2), pad.left - 6, y);
      }
    });
    ctx.setLineDash([]);

    const stepX = history.length > 1 ? cw / (history.length - 1) : cw;
    const latest = history[history.length - 1];
    const isAlert = latest.anomaly >= 0.65;
    const grad = ctx.createLinearGradient(0, pad.top, 0, pad.top + ch);
    grad.addColorStop(0, isAlert ? 'rgba(244, 63, 94, 0.38)' : 'rgba(6, 182, 212, 0.34)');
    grad.addColorStop(1, 'rgba(6, 182, 212, 0.0)');

    ctx.beginPath();
    history.forEach((pt, idx) => {
      const x = pad.left + idx * stepX;
      const y = pad.top + ch * (1 - Math.min(1, Math.max(0, pt.anomaly)));
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.lineTo(pad.left + (history.length - 1) * stepX, pad.top + ch);
    ctx.lineTo(pad.left, pad.top + ch);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.beginPath();
    history.forEach((pt, idx) => {
      const x = pad.left + idx * stepX;
      const y = pad.top + ch * (1 - Math.min(1, Math.max(0, pt.anomaly)));
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.strokeStyle = isAlert ? '#f43f5e' : '#22d3ee';
    ctx.lineWidth = 2.1;
    ctx.stroke();

    ctx.fillStyle = '#64748b';
    ctx.font = '500 9.5px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText('-60s', pad.left, h - 6);
    ctx.textAlign = 'center';
    ctx.fillText('Anomaly Score (threshold 0.65)', pad.left + cw / 2, h - 6);
    ctx.textAlign = 'right';
    ctx.fillText('Live', w - pad.right, h - 6);
  }

  // Accuracy & Macro-F1 Grouped Bar Chart
  function drawAccuracyChart(canvas, models) {
    const fit = fitCanvas(canvas);
    if (!fit) return;
    const { ctx, w, h } = fit;
    ctx.clearRect(0, 0, w, h);

    const pad = { top: 34, right: 14, bottom: 48, left: 44 };
    const cw = w - pad.left - pad.right;
    const ch = h - pad.top - pad.bottom;

    // Legend
    ctx.font = '600 10px "Inter", sans-serif';
    ctx.fillStyle = '#22d3ee';
    ctx.fillRect(pad.left, 10, 10, 10);
    ctx.fillStyle = '#cbd5e1';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('Accuracy (%)', pad.left + 15, 15);
    ctx.fillStyle = '#10b981';
    ctx.fillRect(pad.left + 98, 10, 10, 10);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText('Macro-F1 (%)', pad.left + 113, 15);

    [92, 94, 96, 98, 100].forEach((val) => {
      const y = pad.top + ch * (1 - (val - 92) / 8);
      ctx.beginPath();
      ctx.moveTo(pad.left, y);
      ctx.lineTo(w - pad.right, y);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.1)';
      ctx.stroke();
      ctx.fillStyle = '#64748b';
      ctx.font = '500 10px "JetBrains Mono", monospace';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(val + '%', pad.left - 8, y);
    });

    const slot = cw / models.length;
    models.forEach((m, i) => {
      const xc = pad.left + slot * i + slot / 2;
      const bw = Math.min(24, slot * 0.28);
      const isOurs = i === models.length - 1;

      const drawPairBar = (val, offset, col) => {
        const frac = Math.max(0.05, (val - 92) / 8);
        const bh = ch * frac;
        const x = xc + offset;
        const y = pad.top + ch - bh;
        ctx.beginPath();
        safeRoundRect(ctx, x, y, bw, bh, [4, 4, 0, 0]);
        ctx.fillStyle = col;
        ctx.fill();

        ctx.fillStyle = isOurs ? '#f1f5f9' : '#94a3b8';
        ctx.font = '600 9px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillText(val.toFixed(2), x + bw / 2, y - 3);
      };

      drawPairBar(m.acc, -bw - 2, isOurs ? '#22d3ee' : 'rgba(6, 182, 212, 0.45)');
      drawPairBar(m.macroF1, 2, isOurs ? '#10b981' : 'rgba(16, 185, 129, 0.42)');

      ctx.fillStyle = isOurs ? '#34d399' : '#94a3b8';
      ctx.font = `${isOurs ? 700 : 500} 10px "Inter", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      const shortName = m.name.replace('Proposed ', '');
      ctx.fillText(shortName, xc, pad.top + ch + 12);
    });
  }

  // False-Positive Rate Horizontal Bar Chart
  function drawFprChart(canvas, models) {
    const fit = fitCanvas(canvas);
    if (!fit) return;
    const { ctx, w, h } = fit;
    ctx.clearRect(0, 0, w, h);

    const pad = { top: 20, right: 56, bottom: 18, left: 118 };
    const cw = w - pad.left - pad.right;
    const ch = h - pad.top - pad.bottom;
    const maxVal = 3.2;
    const rowH = ch / models.length;

    models.forEach((m, i) => {
      const yc = pad.top + rowH * i + rowH / 2;
      const bh = Math.min(26, rowH * 0.52);
      const bw = Math.max(8, (m.fpr / maxVal) * cw);
      const isOurs = i === models.length - 1;

      ctx.beginPath();
      safeRoundRect(ctx, pad.left, yc - bh / 2, cw, bh, 6);
      ctx.fillStyle = 'rgba(148, 163, 184, 0.08)';
      ctx.fill();

      ctx.beginPath();
      safeRoundRect(ctx, pad.left, yc - bh / 2, bw, bh, 6);
      ctx.fillStyle = isOurs ? '#10b981' : '#f43f5e';
      ctx.globalAlpha = isOurs ? 1 : 0.72;
      ctx.fill();
      ctx.globalAlpha = 1;

      ctx.fillStyle = isOurs ? '#f1f5f9' : '#94a3b8';
      ctx.font = `${isOurs ? 700 : 500} 10.5px "Inter", sans-serif`;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(m.name.replace('Proposed ', ''), pad.left - 10, yc);

      ctx.fillStyle = isOurs ? '#34d399' : '#fda4af';
      ctx.font = '600 10.5px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillText(m.fpr.toFixed(2) + '%', pad.left + bw + 8, yc);
    });
  }

  return {
    createTopologyRenderer,
    drawTelemetryChart,
    drawAccuracyChart,
    drawFprChart
  };
})();
