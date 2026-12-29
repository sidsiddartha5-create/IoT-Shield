// IoTShield Interactive Simulator (CICIoT2023)

(function () {
  const DATA = window.IOTSHIELD_DATA;
  const CHARTS = window.IoTShieldCharts;

  const ACTION_META = {};
  DATA.defenseActions.forEach((a) => { ACTION_META[a.key] = a; });

  const state = {
    activeSection: 'overview',
    autoDefense: true,
    safetyShield: true,
    paused: false,
    devices: DATA.devices.map((d) => ({ ...d })),
    reroutedNodes: {},
    spreadLinks: [], // { from, to, attackKey }
    spreadTimers: {},
    activeThreatCount: 0,
    mitigatedCount: 0,
    currentAnomaly: 0.08,
    currentPropRisk: 0.04,
    currentThroughput: 1480,
    telemetryHistory: Array.from({ length: 42 }, (_, i) => ({
      anomaly: 0.06 + Math.sin(i * 0.4) * 0.025 + Math.random() * 0.03,
      pps: 1420 + Math.random() * 90
    })),
    activeRules: DATA.baselineRules.map((r) => ({ ...r })),
    pendingApproval: null, // { node, attack, proposedActionKey }
    activeChain: [],
    currentTwinRows: DATA.defenseActions.map((a) => ({
      key: a.key,
      residual: a.key === 'noaction' ? 2 : 0,
      availability: 100,
      delay: a.key === 'noaction' ? '—' : '0.8s',
      overhead: a.key === 'noaction' ? 'None' : 'Low'
    })),
    selectedTwinAction: 'noaction',
    twinSubtitle: 'Pre-evaluates residual malicious traffic, service availability, delay, and overhead in simulation before deployment.',
    lastFusion: {
      subtitle: 'Awaiting suspicious behavioral, temporal, or graph evidence',
      uncertainty: 0.03,
      badge: 'POLICY',
      badgeType: 'healthy',
      actionText: 'Action E: No Action — nominal network baseline verified.',
      isDanger: false,
      bars: [
        { name: 'Behavioral Anomaly Score (SSL MLP)', value: 0.08 },
        { name: 'Temporal Transformer Score', value: 0.06 },
        { name: 'Heterogeneous GNN Risk', value: 0.05 },
        { name: 'Propagation Risk (R_v)', value: 0.04 }
      ]
    },
    logs: [
      {
        ts: timeNow(-180),
        severity: 'info',
        node: 'IoTShield Core (10.0.0.1)',
        vector: 'System Boot & CICIoT2023 Init',
        uncertainty: '0.02',
        action: 'SSL (128→64→32) + Transformer + GNN ready',
        latency: '11.8 ms'
      },
      {
        ts: timeNow(-95),
        severity: 'medium',
        node: 'Traffic Cam North (10.0.10.14)',
        vector: 'Reconnaissance Probe',
        uncertainty: '0.14',
        action: 'C: Access Restriction applied (verified)',
        latency: '11.2 ms'
      },
      {
        ts: timeNow(-40),
        severity: 'info',
        node: 'Traffic Cam North (10.0.10.14)',
        vector: 'Post-Defense Verification',
        uncertainty: '0.03',
        action: 'No residual attack traffic; availability 98%',
        latency: '5.4 s'
      }
    ],
    selectedNodeId: null,
    currentStage: 'preprocess',
    threatSeverityFilter: 'all',
    threatSearch: '',
    logSeverityFilter: 'all',
    logSearch: '',
    fleetFilter: 'all'
  };

  function timeNow(offsetSec = 0) {
    return new Date(Date.now() + offsetSec * 1000).toLocaleTimeString('en-GB', { hour12: false });
  }

  function showToast(title, body, type = 'info') {
    const container = document.getElementById('toastContainer');
    if (!container) return;
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.innerHTML = `<strong>${title}</strong><span>${body}</span>`;
    container.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transform = 'translateY(6px)';
      el.style.transition = 'all 0.25s ease';
      setTimeout(() => el.remove(), 260);
    }, 3800);
  }

  // Routing
  function switchSection(sectionId) {
    const valid = ['overview', 'console', 'architecture', 'threats', 'benchmarks', 'logs'];
    if (!valid.includes(sectionId)) sectionId = 'overview';
    state.activeSection = sectionId;

    document.querySelectorAll('.page-section').forEach((sec) => {
      sec.classList.toggle('active', sec.id === sectionId);
    });
    document.querySelectorAll('.nav-link').forEach((link) => {
      link.classList.toggle('active', link.dataset.section === sectionId);
    });

    const navLinks = document.getElementById('navLinks');
    const menuBtn = document.getElementById('mobileMenuBtn');
    if (navLinks) navLinks.classList.remove('open');
    if (menuBtn) menuBtn.setAttribute('aria-expanded', 'false');

    setTimeout(() => {
      if (sectionId === 'console') renderTelemetryChart();
      if (sectionId === 'benchmarks') renderBenchmarks();
    }, 40);

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function bindNavigation() {
    document.querySelectorAll('[data-section]').forEach((el) => {
      el.addEventListener('click', (e) => {
        e.preventDefault();
        switchSection(el.dataset.section);
      });
    });
    document.querySelectorAll('[data-goto]').forEach((el) => {
      el.addEventListener('click', () => switchSection(el.dataset.goto));
    });

    const menuBtn = document.getElementById('mobileMenuBtn');
    const navLinks = document.getElementById('navLinks');
    if (menuBtn && navLinks) {
      menuBtn.addEventListener('click', () => {
        const isOpen = navLinks.classList.toggle('open');
        menuBtn.setAttribute('aria-expanded', String(isOpen));
      });
    }
  }

  let heroRenderer = null;
  let consoleRenderer = null;

  function initTopologies() {
    const heroCanvas = document.getElementById('heroTopologyCanvas');
    if (heroCanvas) {
      heroRenderer = CHARTS.createTopologyRenderer(heroCanvas, {
        interactive: false,
        getState: () => state
      });
    }
    const consoleCanvas = document.getElementById('consoleTopologyCanvas');
    if (consoleCanvas) {
      consoleRenderer = CHARTS.createTopologyRenderer(consoleCanvas, {
        interactive: true,
        getState: () => state,
        tooltipEl: document.getElementById('nodeTooltip'),
        onSelectNode: (nodeId) => openNodeDrawer(nodeId)
      });
    }
  }

  function addLog(entry) {
    state.logs.unshift({ ts: timeNow(), ...entry });
    if (state.logs.length > 90) state.logs.pop();
    renderEventFeed();
    renderLogsTable();
  }

  function pickTargetDevice(attackDef) {
    const preferred = state.devices.filter(
      (d) => d.status === 'healthy' && attackDef.targetTypes.includes(d.type)
    );
    const fallback = state.devices.filter(
      (d) => d.status === 'healthy' && d.type !== 'gateway' && d.type !== 'twin'
    );
    const pool = preferred.length ? preferred : fallback;
    if (!pool.length) return null;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function executeDefenseAction(target, attack, actionKey, approvalNote = '') {
    const meta = ACTION_META[actionKey] || ACTION_META.isolation;
    state.selectedTwinAction = actionKey;
    delete state.reroutedNodes[target.id];
    if (actionKey !== 'noaction') clearNodeSpread(target.id);

    if (actionKey === 'isolation') {
      target.status = 'isolated';
      target.rxRate = Math.max(8, Math.round(target.rxRate * 0.06));
    } else if (actionKey === 'ratelimit') {
      target.status = 'throttled';
      target.rxRate = Math.max(40, Math.round(target.rxRate * 0.25));
    } else if (actionKey === 'access') {
      target.status = 'throttled';
      target.rxRate = Math.max(35, Math.round(target.rxRate * 0.35));
    } else if (actionKey === 'route') {
      target.status = 'throttled';
      state.reroutedNodes[target.id] = true;
      target.rxRate = Math.max(45, Math.round(target.rxRate * 0.55));
    } else {
      // No Action — continue monitoring
      target.status = 'attacked';
      showToast('Action E: No Action', `Continuing evidence collection on ${target.name}.`, 'info');
      addLog({
        severity: 'medium',
        node: `${target.name} (${target.ip})`,
        vector: `${attack.shortName} (Held)`,
        uncertainty: attack.uncertainty.toFixed(2),
        action: `E: No Action ${approvalNote}`,
        latency: `${attack.latencyMs.toFixed(1)} ms`
      });
      updateAllConsoleUI();
      return;
    }

    state.mitigatedCount += 1;
    state.currentAnomaly = Math.max(0.14, state.currentAnomaly - 0.52);
    state.currentPropRisk = Math.max(0.06, state.currentPropRisk - 0.48);

    const polId = `POL-${String(state.activeRules.length + 1).padStart(3, '0')}`;
    state.activeRules.unshift({
      id: polId,
      vector: attack.shortName,
      scope: `${target.ip} (${target.subnet})`,
      action: `${meta.code}: ${meta.name}`,
      ttl: 'Verified / Auto',
      origin: approvalNote ? 'Human + RL Shield' : 'RL Adaptive Policy'
    });
    if (state.activeRules.length > 16) state.activeRules.pop();

    state.lastFusion = {
      subtitle: `Mitigated ${attack.shortName} on ${target.name}`,
      uncertainty: attack.uncertainty,
      badge: 'VERIFIED',
      badgeType: 'adapted',
      actionText: `${meta.code}: ${meta.name} deployed [${polId}] ${approvalNote}`,
      isDanger: false,
      bars: [
        { name: 'Behavioral Anomaly Score (SSL MLP)', value: 0.22 },
        { name: 'Temporal Transformer Score', value: 0.19 },
        { name: 'Heterogeneous GNN Risk', value: 0.16 },
        { name: 'Residual Propagation Risk (R_v)', value: 0.08 }
      ]
    };

    if (heroRenderer) heroRenderer.addRipple(target.id, actionKey === 'isolation' ? '#6D28D9' : '#36B7A5');
    if (consoleRenderer) consoleRenderer.addRipple(target.id, actionKey === 'isolation' ? '#6D28D9' : '#36B7A5');

    addLog({
      severity: 'info',
      node: `${target.name} (${target.ip})`,
      vector: `Mitigated (${attack.shortName})`,
      uncertainty: attack.uncertainty.toFixed(2),
      action: `${meta.code}: ${meta.name} [${polId}] ${approvalNote}`,
      latency: `${attack.latencyMs.toFixed(1)} ms`
    });

    showToast(`Applied ${meta.code}: ${meta.name}`, `${target.name} contained; post-defense verification running.`, 'success');
    updateAllConsoleUI();
    renderPoliciesTable();

    // Post-Defense Verification & Recovery (5.4s simulated recovery)
    setTimeout(() => {
      if (target.status === 'healthy') return;
      const orig = DATA.devices.find((x) => x.id === target.id);
      target.status = 'healthy';
      target.trust = Math.min(97, Math.max(89, target.trust + 44));
      target.rxRate = orig ? orig.rxRate : 60;
      delete state.reroutedNodes[target.id];
      state.activeChain = [];
      addLog({
        severity: 'info',
        node: `${target.name} (${target.ip})`,
        vector: 'Post-Defense Verification',
        uncertainty: '0.03',
        action: 'Zero residual attack; service restored cleanly',
        latency: '5.4 s'
      });
      if (consoleRenderer) consoleRenderer.addRipple(target.id, '#36B7A5');
      updateAllConsoleUI();
    }, 5400);
  }

  function clearNodeSpread(nodeId) {
    if (state.spreadTimers[nodeId]) {
      clearTimeout(state.spreadTimers[nodeId]);
      delete state.spreadTimers[nodeId];
    }
    state.spreadLinks = state.spreadLinks.filter((l) => l.from !== nodeId && l.to !== nodeId);
  }

  function clearAllSpread() {
    Object.values(state.spreadTimers).forEach((t) => clearTimeout(t));
    state.spreadTimers = {};
    state.spreadLinks = [];
  }

  function scheduleLateralSpread(sourceNode, attack, hopDepth = 0) {
    if (hopDepth >= 2) return; // Cap chain to 3 nodes per wave
    const spreadable = ['mirai', 'spoofing', 'ddos', 'recon'];
    if (!spreadable.includes(attack.id)) return;
    if (state.spreadTimers[sourceNode.id]) clearTimeout(state.spreadTimers[sourceNode.id]);

    state.spreadTimers[sourceNode.id] = setTimeout(() => {
      delete state.spreadTimers[sourceNode.id];
      if (state.autoDefense || state.paused || sourceNode.status !== 'attacked') return;

      // Prefer healthy neighbor in the same VLAN; fallback to any healthy peripheral
      const sameVlan = state.devices.filter(
        (d) => d.status === 'healthy' && d.type !== 'gateway' && d.type !== 'twin' && d.subnet === sourceNode.subnet
      );
      const anyHealthy = state.devices.filter(
        (d) => d.status === 'healthy' && d.type !== 'gateway' && d.type !== 'twin'
      );
      const pool = sameVlan.length ? sameVlan : anyHealthy;
      if (!pool.length) return;

      const neighbor = pool[Math.floor(Math.random() * pool.length)];
      neighbor.status = 'attacked';
      neighbor.trust = Math.max(18, neighbor.trust - Math.floor(38 + Math.random() * 20));
      neighbor.rxRate += Math.round(attack.ppsSpike * 0.72);

      state.spreadLinks.push({ from: sourceNode.id, to: neighbor.id, attackKey: attack.id });
      state.currentAnomaly = Math.min(0.98, Math.max(state.currentAnomaly, attack.anomalyPeak));
      state.currentPropRisk = Math.min(0.96, Number((state.currentPropRisk + 0.08).toFixed(2)));

      if (!state.activeChain.includes('Lateral Spread')) {
        state.activeChain = [...state.activeChain, 'Lateral Spread'];
      }

      if (heroRenderer) heroRenderer.addRipple(neighbor.id, '#BE123C');
      if (consoleRenderer) consoleRenderer.addRipple(neighbor.id, '#BE123C');

      state.lastFusion = {
        subtitle: `Lateral Spread: ${sourceNode.name} → ${neighbor.name}`,
        uncertainty: attack.uncertainty,
        badge: 'SPREADING',
        badgeType: 'danger',
        actionText: 'Auto-Defense OFF — attack propagated to neighboring device! Re-enable Auto-Defense or isolate manually.',
        isDanger: true,
        bars: [
          { name: 'Behavioral Anomaly Score (SSL MLP)', value: Math.min(0.99, attack.behavioralScore + 0.03) },
          { name: 'Temporal Transformer Score', value: Math.min(0.99, attack.temporalScore + 0.02) },
          { name: 'Heterogeneous GNN Risk', value: Math.min(0.99, attack.gnnScore + 0.05) },
          { name: 'Propagation Risk (R_v)', value: state.currentPropRisk }
        ]
      };

      addLog({
        severity: 'critical',
        node: `${neighbor.name} (${neighbor.ip})`,
        vector: `Lateral Spread (${attack.shortName})`,
        uncertainty: attack.uncertainty.toFixed(2),
        action: `Propagated from ${sourceNode.name} (undefended)`,
        latency: 'Uncontained'
      });

      showToast('Lateral Spread Occurred', `${attack.shortName} spread from ${sourceNode.name} → ${neighbor.name}`, 'danger');
      updateAllConsoleUI();

      // Allow one more hop if still undefended
      scheduleLateralSpread(neighbor, attack, hopDepth + 1);
    }, 4200);
  }

  function injectAttack(attackKey) {
    const attack = DATA.attacks[attackKey];
    if (!attack) return;
    const target = pickTargetDevice(attack);
    if (!target) {
      showToast('All Nodes Active in Defense', 'Click Restore All to reset the simulated IoT mesh.', 'info');
      return;
    }

    target.status = 'attacked';
    target.trust = Math.max(14, target.trust - Math.floor(42 + Math.random() * 24));
    target.rxRate += attack.ppsSpike;

    state.currentAnomaly = attack.anomalyPeak;
    state.currentPropRisk = attack.propagationRisk;
    state.activeChain = attack.chain;
    state.currentTwinRows = attack.digitalTwin;
    state.selectedTwinAction = attack.recommendedAction;
    state.twinSubtitle = `Simulated outcomes for ${attack.name} on ${target.name} (${target.criticality} tier).`;

    const meta = ACTION_META[attack.recommendedAction];
    state.lastFusion = {
      subtitle: `${attack.name} on ${target.name} (${target.subnet})`,
      uncertainty: attack.uncertainty,
      badge: 'DETECTED',
      badgeType: 'danger',
      actionText: state.autoDefense
        ? `Counterfactual Twin selected ${meta.code}: ${meta.name}.`
        : 'Auto-Defense OFF — select manual action A–E.',
      isDanger: true,
      bars: [
        { name: 'Behavioral Anomaly Score (SSL MLP)', value: attack.behavioralScore },
        { name: 'Temporal Transformer Score', value: attack.temporalScore },
        { name: 'Heterogeneous GNN Risk', value: attack.gnnScore },
        { name: 'Propagation Risk (R_v)', value: attack.propagationRisk }
      ]
    };

    if (heroRenderer) heroRenderer.addRipple(target.id, '#BE123C');
    if (consoleRenderer) consoleRenderer.addRipple(target.id, '#BE123C');

    addLog({
      severity: attack.severity,
      node: `${target.name} (${target.ip})`,
      vector: `${attack.name}`,
      uncertainty: attack.uncertainty.toFixed(2),
      action: `Detected; Twin evaluating actions A–E`,
      latency: `${attack.latencyMs.toFixed(1)} ms`
    });

    showToast(`Detected: ${attack.shortName}`, `${target.name} · Uncertainty ${attack.uncertainty.toFixed(2)} · R_v ${attack.propagationRisk.toFixed(2)}`, 'danger');
    updateAllConsoleUI();

    if (!state.autoDefense) {
      state.lastFusion.actionText = 'Auto-Defense OFF — undefended threat may spread to neighbors in ~4s!';
      updateAllConsoleUI();
      scheduleLateralSpread(target, attack, 0);
      return;
    }

    // Check Safety Shield Human Approval Gate for critical Healthcare/OT nodes
    const needsApproval = state.safetyShield && target.criticality === 'critical' && attack.requiresApprovalIfCritical;

    setTimeout(() => {
      if (target.status !== 'attacked') return;
      if (needsApproval) {
        target.status = 'pending';
        state.pendingApproval = { node: target, attack, proposedActionKey: attack.recommendedAction };
        state.lastFusion.badge = 'APPROVAL';
        state.lastFusion.actionText = `Safety Shield paused ${meta.code}: ${meta.name} on critical node ${target.name}.`;
        showToast('Safety Shield Gate', `Human approval required for ${target.name} (${target.subnet}).`, 'info');
        addLog({
          severity: 'high',
          node: `${target.name} (${target.ip})`,
          vector: 'Safety Shield Escalation',
          uncertainty: attack.uncertainty.toFixed(2),
          action: `Awaiting approval for ${meta.code}: ${meta.name}`,
          latency: 'Paused'
        });
        updateAllConsoleUI();
      } else {
        executeDefenseAction(target, attack, attack.recommendedAction);
      }
    }, 1500);
  }

  function resolvePendingApproval(mode) {
    const req = state.pendingApproval;
    if (!req) return;
    state.pendingApproval = null;
    if (mode === 'approve') {
      executeDefenseAction(req.node, req.attack, req.proposedActionKey, '(Human Approved)');
    } else if (mode === 'downgrade') {
      executeDefenseAction(req.node, req.attack, 'ratelimit', '(Downgraded by Human)');
    } else {
      executeDefenseAction(req.node, req.attack, 'noaction', '(Rejected — Monitor Only)');
    }
    updateApprovalBanner();
  }

  function updateApprovalBanner() {
    const banner = document.getElementById('approvalBanner');
    if (!banner) return;
    if (!state.pendingApproval) {
      banner.hidden = true;
      return;
    }
    const { node, attack, proposedActionKey } = state.pendingApproval;
    const meta = ACTION_META[proposedActionKey];
    banner.hidden = false;
    document.getElementById('approvalTitle').textContent = `Critical Service Impact Check: ${node.name}`;
    document.getElementById('approvalDesc').textContent = `${attack.name} detected on ${node.subnet} (${node.ip}). Digital Twin proposes ${meta.code}: ${meta.name} (Prop. Risk R_v=${attack.propagationRisk.toFixed(2)}, Uncertainty=${attack.uncertainty.toFixed(2)}). Choose how to proceed:`;
  }

  // Telemetry loop
  function startTelemetryLoop() {
    setInterval(() => {
      if (state.paused) return;
      const active = state.devices.filter((d) => d.status === 'attacked' || d.status === 'pending').length;
      state.activeThreatCount = active;

      const targetA = active > 0 ? Math.min(0.96, 0.72 + active * 0.1 + Math.random() * 0.08) : 0.07 + Math.random() * 0.06;
      state.currentAnomaly = state.currentAnomaly * 0.58 + targetA * 0.42;
      if (active === 0) state.currentPropRisk = state.currentPropRisk * 0.7 + 0.04 * 0.3;

      const basePps = state.devices.reduce((s, d) => s + d.rxRate, 0);
      state.currentThroughput = Math.round(basePps + (Math.random() - 0.5) * 90);
      state.telemetryHistory.push({ anomaly: state.currentAnomaly, pps: state.currentThroughput });
      if (state.telemetryHistory.length > 42) state.telemetryHistory.shift();

      updateGlobalStatus();
      updateConsoleKPIs();
      if (state.activeSection === 'console') renderTelemetryChart();
    }, 1400);
  }

  // UI Updaters
  function updateGlobalStatus() {
    const active = state.devices.filter((d) => d.status === 'attacked').length;
    const pending = state.devices.filter((d) => d.status === 'pending').length;
    state.activeThreatCount = active + pending;

    const pill = document.getElementById('globalStatusPill');
    if (pill) {
      pill.classList.remove('alert', 'paused');
      const label = pill.querySelector('.status-label');
      if (state.paused) {
        pill.classList.add('paused');
        label.textContent = 'Stream Paused';
      } else if (pending > 0) {
        pill.classList.add('paused');
        label.textContent = 'Approval Needed';
      } else if (active > 0) {
        pill.classList.add('alert');
        label.textContent = `${active} Active Threat${active > 1 ? 's' : ''}`;
      } else {
        label.textContent = state.autoDefense ? 'Engine Active' : 'Manual Mode';
      }
    }

    const heroStatus = document.getElementById('heroTopologyStatus');
    if (heroStatus) {
      heroStatus.textContent = pending > 0
        ? 'Safety Shield · Awaiting Approval'
        : active > 0
          ? `Alert · ${active} Active Threat${active > 1 ? 's' : ''}`
          : 'Nominal · 0 Active Threats';
    }
  }

  function updateConsoleKPIs() {
    const active = state.devices.filter((d) => d.status === 'attacked' || d.status === 'pending').length;
    const healthy = state.devices.filter((d) => d.status === 'healthy').length;

    document.getElementById('kpiActiveThreats').textContent = active;
    document.getElementById('kpiThreatSub').textContent = active > 0 ? (state.pendingApproval ? 'Human approval paused' : 'Counterfactual twin running') : 'Network nominal';
    document.getElementById('kpiThroughput').innerHTML = `${(state.currentThroughput / 1000).toFixed(2)}k <small>pps</small>`;
    document.getElementById('kpiAnomalyScore').textContent = state.currentAnomaly.toFixed(2);
    document.getElementById('kpiPropRisk').textContent = state.currentPropRisk.toFixed(2);
    document.getElementById('kpiHealthySub').textContent = `${healthy} / ${state.devices.length} healthy`;
    document.getElementById('kpiMitigated').textContent = state.mitigatedCount;

    const badge = document.getElementById('chartAlertBadge');
    if (badge) {
      badge.textContent = state.currentAnomaly >= 0.65 ? 'ANOMALY SPIKE' : 'Baseline';
      badge.style.color = state.currentAnomaly >= 0.65 ? '#BE123C' : '#64748B';
    }
  }

  function renderTelemetryChart() {
    const canvas = document.getElementById('telemetryChartCanvas');
    if (canvas) CHARTS.drawTelemetryChart(canvas, state.telemetryHistory);
  }

  function renderFusionPanel() {
    const f = state.lastFusion;
    document.getElementById('explainSubtitle').textContent = f.subtitle;
    document.getElementById('explainConfidence').textContent = `Uncert: ${f.uncertainty.toFixed(2)}`;
    document.getElementById('fusionBars').innerHTML = f.bars.map((b) => {
      const pct = Math.round(b.value * 100);
      return `
        <div class="shap-row">
          <div class="shap-meta"><span>${b.name}</span><strong>${b.value.toFixed(2)}</strong></div>
          <div class="shap-track"><div class="shap-fill ${f.isDanger ? 'danger' : ''}" style="width:${pct}%"></div></div>
        </div>
      `;
    }).join('');
    document.getElementById('adaptiveActionBox').innerHTML =
      `<span class="action-badge ${f.badgeType}">${f.badge}</span><span>${f.actionText}</span>`;
  }

  function renderAttackChain() {
    const wrap = document.getElementById('attackChainSteps');
    if (!wrap) return;
    if (!state.activeChain.length) {
      wrap.innerHTML = '<span class="chain-pill nominal">No active multi-stage chain</span>';
      return;
    }
    wrap.innerHTML = state.activeChain
      .map((step, i) => `${i > 0 ? '<span class="chain-arrow">&rarr;</span>' : ''}<span class="chain-pill active">${step}</span>`)
      .join('');
  }

  function renderDigitalTwinTable() {
    const tbody = document.getElementById('twinTableBody');
    const sub = document.getElementById('twinSubtitle');
    const tag = document.getElementById('twinSelectedTag');
    if (!tbody) return;
    if (sub) sub.textContent = state.twinSubtitle;
    const sel = ACTION_META[state.selectedTwinAction] || ACTION_META.noaction;
    if (tag) tag.textContent = `Selected: ${sel.code} (${sel.name})`;

    tbody.innerHTML = state.currentTwinRows.map((row) => {
      const meta = ACTION_META[row.key];
      const isSelected = row.key === state.selectedTwinAction;
      return `
        <tr class="${isSelected ? 'twin-selected-row' : ''}">
          <td><strong>${meta.code}: ${meta.name}</strong></td>
          <td class="mono" style="color:${row.residual <= 12 ? '#1D8F7D' : row.residual >= 50 ? '#BE123C' : '#B45309'};font-weight:600">${row.residual}%</td>
          <td class="mono" style="color:${row.availability >= 90 ? '#1D8F7D' : '#B45309'};font-weight:600">${row.availability}%</td>
          <td class="mono">${row.delay}</td>
          <td>${row.overhead}</td>
          <td>${isSelected ? '<span class="status-badge badge-healthy">Optimal Pick</span>' : '<span class="status-badge badge-info">Evaluated</span>'}</td>
        </tr>
      `;
    }).join('');
  }

  function renderDeviceTable() {
    const tbody = document.getElementById('deviceTableBody');
    if (!tbody) return;
    const rows = state.devices.filter((d) => state.fleetFilter === 'all' || d.status === state.fleetFilter);
    tbody.innerHTML = rows.map((d) => {
      const trustColor = d.trust >= 80 ? '#36B7A5' : d.trust >= 50 ? '#B45309' : '#BE123C';
      const canToggle = d.type !== 'gateway' && d.type !== 'twin';
      const badgeCls = d.status === 'pending' ? 'badge-high' : d.status === 'throttled' ? 'badge-medium' : `badge-${d.status}`;
      return `
        <tr>
          <td>
            <span class="device-name" data-inspect="${d.id}">${d.name}</span>
            <span class="device-sub">${d.protocol} &middot; ${d.firmware}</span>
          </td>
          <td class="mono">${d.ip}<span class="device-sub">${d.subnet}</span></td>
          <td><span class="status-badge ${d.criticality === 'critical' ? 'badge-high' : 'badge-info'}">${d.criticality}</span></td>
          <td>
            <span class="trust-wrap">
              <span class="trust-bar"><span style="width:${d.trust}%;background:${trustColor}"></span></span>
              ${d.trust}%
            </span>
          </td>
          <td><span class="status-badge ${badgeCls}">${d.status}</span></td>
          <td>${canToggle ? `<button class="mini-action-btn" data-toggle-node="${d.id}" type="button">${d.status === 'healthy' ? 'Isolate' : 'Restore'}</button>` : '<span class="mono" style="color:#64748b;font-size:0.7rem">Core</span>'}</td>
        </tr>
      `;
    }).join('');

    tbody.querySelectorAll('[data-inspect]').forEach((el) => el.addEventListener('click', () => openNodeDrawer(el.dataset.inspect)));
    tbody.querySelectorAll('[data-toggle-node]').forEach((btn) => btn.addEventListener('click', () => toggleNodeIsolation(btn.dataset.toggleNode)));
  }

  function renderEventFeed() {
    const feed = document.getElementById('liveEventFeed');
    if (!feed) return;
    feed.innerHTML = state.logs.slice(0, 7).map((l) => {
      const cls = l.severity === 'critical' ? 'critical' : l.severity === 'high' ? 'high' : l.vector.includes('Mitigated') ? 'adapted' : '';
      return `
        <div class="event-item ${cls}">
          <div class="event-head"><strong>${l.vector}</strong><span class="event-time">${l.ts}</span></div>
          <div class="event-desc">${l.node} &mdash; ${l.action}</div>
        </div>
      `;
    }).join('');
  }

  function updateAllConsoleUI() {
    updateGlobalStatus();
    updateConsoleKPIs();
    updateApprovalBanner();
    renderFusionPanel();
    renderAttackChain();
    renderDigitalTwinTable();
    renderDeviceTable();
    renderEventFeed();
    if (state.selectedNodeId) renderDrawerContent(state.selectedNodeId);
  }

  function toggleNodeIsolation(nodeId) {
    const d = state.devices.find((item) => item.id === nodeId);
    if (!d || d.type === 'gateway' || d.type === 'twin') return;
    if (d.status === 'healthy') {
      d.status = 'isolated';
      d.rxRate = 8;
      clearNodeSpread(d.id);
      addLog({ severity: 'medium', node: `${d.name} (${d.ip})`, vector: 'Manual Isolation (Action A)', uncertainty: '—', action: 'Operator disconnected endpoint', latency: 'Manual' });
      showToast('Device Isolated', `${d.name} disconnected from mesh.`, 'info');
    } else {
      const orig = DATA.devices.find((x) => x.id === d.id);
      d.status = 'healthy';
      d.trust = Math.max(92, d.trust);
      d.rxRate = orig ? orig.rxRate : 60;
      delete state.reroutedNodes[d.id];
      clearNodeSpread(d.id);
      if (state.pendingApproval && state.pendingApproval.node.id === d.id) state.pendingApproval = null;
      addLog({ severity: 'info', node: `${d.name} (${d.ip})`, vector: 'Manual Restore', uncertainty: '—', action: 'Endpoint verified & re-admitted', latency: 'Manual' });
      showToast('Node Restored', `${d.name} returned to healthy state.`, 'success');
    }
    if (consoleRenderer) consoleRenderer.addRipple(d.id, d.status === 'isolated' ? '#6D28D9' : '#36B7A5');
    updateAllConsoleUI();
  }

  // Drawer
  function openNodeDrawer(nodeId) {
    state.selectedNodeId = nodeId;
    renderDrawerContent(nodeId);
    document.getElementById('drawerBackdrop').hidden = false;
    const drawer = document.getElementById('nodeDrawer');
    drawer.classList.add('open');
    drawer.setAttribute('aria-hidden', 'false');
  }

  function closeNodeDrawer() {
    state.selectedNodeId = null;
    document.getElementById('drawerBackdrop').hidden = true;
    const drawer = document.getElementById('nodeDrawer');
    drawer.classList.remove('open');
    drawer.setAttribute('aria-hidden', 'true');
  }

  function renderDrawerContent(nodeId) {
    const d = state.devices.find((x) => x.id === nodeId);
    if (!d) return;
    document.getElementById('drawerNodeName').textContent = d.name;
    const isCore = d.type === 'gateway' || d.type === 'twin';
    document.getElementById('drawerBody').innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;">
        <span class="status-badge badge-${d.status === 'pending' ? 'high' : d.status === 'throttled' ? 'medium' : d.status}">${d.status}</span>
        <span class="mono" style="font-size:0.78rem;color:#4A5970">${d.ip} &middot; ${d.criticality}</span>
      </div>
      <div class="drawer-kv-grid">
        <div class="spec-box"><span class="spec-key">Trust Score</span><span class="spec-val">${d.trust}%</span></div>
        <div class="spec-box"><span class="spec-key">Traffic Rate</span><span class="spec-val">${d.rxRate} pps</span></div>
        <div class="spec-box"><span class="spec-key">Subnet</span><span class="spec-val">${d.subnet}</span></div>
        <div class="spec-box"><span class="spec-key">Protocol</span><span class="spec-val">${d.protocol}</span></div>
        <div class="spec-box"><span class="spec-key">Firmware</span><span class="spec-val">${d.firmware}</span></div>
        <div class="spec-box"><span class="spec-key">Criticality</span><span class="spec-val">${d.criticality.toUpperCase()}</span></div>
      </div>
      <div class="spec-box">
        <span class="spec-key">Safety Shield Policy</span>
        <p style="margin:6px 0 0;font-size:0.82rem;color:#172033;">
          ${d.criticality === 'critical'
            ? 'Critical service endpoint: high-impact actions trigger the Human Approval Gate before enforcement.'
            : 'Standard IoT endpoint: eligible for autonomous risk-constrained RL mitigation after Digital Twin validation.'}
        </p>
      </div>
      ${!isCore ? `
        <div class="drawer-actions">
          <button class="btn ${d.status === 'healthy' ? 'btn-danger-outline' : 'btn-emerald-outline'} btn-sm" id="drawerToggleIsoBtn" type="button">
            ${d.status === 'healthy' ? 'A: Isolate Device' : 'Restore to Mesh'}
          </button>
          <button class="btn btn-outline btn-sm" id="drawerRateBtn" type="button">B: Rate Limit</button>
          <button class="btn btn-outline btn-sm" id="drawerRouteBtn" type="button">D: Route Mod</button>
        </div>
      ` : '<p class="panel-note">Core control / simulation infrastructure node.</p>'}
    `;

    const isoBtn = document.getElementById('drawerToggleIsoBtn');
    if (isoBtn) isoBtn.addEventListener('click', () => toggleNodeIsolation(d.id));
    const rateBtn = document.getElementById('drawerRateBtn');
    if (rateBtn) {
      rateBtn.addEventListener('click', () => {
        d.status = 'throttled';
        d.rxRate = Math.max(30, Math.round(d.rxRate * 0.3));
        addLog({ severity: 'info', node: `${d.name} (${d.ip})`, vector: 'Manual Action B', uncertainty: '—', action: 'B: Rate Limiting applied', latency: 'Manual' });
        showToast('Rate Limited', `Action B applied to ${d.name}.`, 'success');
        updateAllConsoleUI();
      });
    }
    const routeBtn = document.getElementById('drawerRouteBtn');
    if (routeBtn) {
      routeBtn.addEventListener('click', () => {
        d.status = 'throttled';
        state.reroutedNodes[d.id] = true;
        addLog({ severity: 'info', node: `${d.name} (${d.ip})`, vector: 'Manual Action D', uncertainty: '—', action: 'D: Route Modification applied', latency: 'Manual' });
        showToast('Route Modified', `Action D steered ${d.name} through inspected path.`, 'success');
        updateAllConsoleUI();
      });
    }
  }

  // Architecture (9 Stages)
  function renderArchitectureStage(stageKey) {
    state.currentStage = stageKey;
    const s = DATA.architectureStages[stageKey];
    if (!s) return;
    document.querySelectorAll('.pipeline-node').forEach((n) => {
      n.classList.toggle('active', n.dataset.stage === stageKey);
    });
    document.getElementById('stageBadge').textContent = s.badge;
    document.getElementById('stageTitle').textContent = s.title;
    document.getElementById('stageDesc').textContent = s.desc;
    document.getElementById('stageFormula').textContent = s.formula;
    document.getElementById('stageBullets').innerHTML = s.bullets.map((b) => `<li>${b}</li>`).join('');
    document.getElementById('stageSpecs').innerHTML = s.specs
      .map((sp) => `<div class="spec-box"><span class="spec-key">${sp.k}</span><span class="spec-val">${sp.v}</span></div>`)
      .join('');
  }

  // Threats & 5 Defense Actions
  function renderDefenseActionsStrip() {
    const strip = document.getElementById('defenseActionsStrip');
    if (!strip) return;
    strip.innerHTML = DATA.defenseActions.map((a) => `
      <div class="action-card card-glass">
        <span class="action-code mono">ACTION ${a.code}</span>
        <h4>${a.name}</h4>
        <p>${a.desc}</p>
      </div>
    `).join('');
  }

  function renderThreatCards() {
    const grid = document.getElementById('threatCardsGrid');
    if (!grid) return;
    const all = Object.values(DATA.attacks);
    const q = state.threatSearch.trim().toLowerCase();
    const filtered = all.filter((t) => {
      const sevMatch = state.threatSeverityFilter === 'all' || t.severity === state.threatSeverityFilter;
      const textMatch = !q || `${t.name} ${t.protocol} ${t.description} ${t.playbook}`.toLowerCase().includes(q);
      return sevMatch && textMatch;
    });
    grid.innerHTML = filtered.map((t) => `
      <article class="threat-card card-glass">
        <div class="threat-card-top">
          <span class="status-badge badge-${t.severity}">${t.severity}</span>
          <span class="mono" style="font-size:0.72rem;color:#64748B">${t.protocol}</span>
        </div>
        <h3>${t.name}</h3>
        <p>${t.description}</p>
        <div class="threat-playbook"><strong>RECOMMENDED ACTION</strong>${t.ruleAction} &mdash; ${t.playbook}</div>
        <div class="threat-card-foot">
          <span>R_v ${t.propagationRisk.toFixed(2)}</span>
          <span>Uncert ${t.uncertainty.toFixed(2)}</span>
        </div>
      </article>
    `).join('');
  }

  function renderPoliciesTable() {
    const tbody = document.getElementById('policyTableBody');
    const count = document.getElementById('activeRuleCount');
    if (!tbody) return;
    if (count) count.textContent = `${state.activeRules.length} active policies`;
    tbody.innerHTML = state.activeRules.map((r) => `
      <tr>
        <td class="mono" style="color:#0B1929;font-weight:700">${r.id}</td>
        <td><strong>${r.vector}</strong></td>
        <td class="mono">${r.scope}</td>
        <td><span class="status-badge ${r.origin.includes('RL') || r.origin.includes('Human') ? 'badge-medium' : 'badge-healthy'}">${r.action}</span></td>
        <td class="mono">${r.ttl}</td>
        <td>${r.origin}</td>
      </tr>
    `).join('');
  }

  // Evaluation Results (CICIoT2023)
  function renderBenchmarks() {
    const accCanvas = document.getElementById('accuracyChartCanvas');
    const fprCanvas = document.getElementById('fprChartCanvas');
    if (accCanvas) CHARTS.drawAccuracyChart(accCanvas, DATA.table1Models);
    if (fprCanvas) CHARTS.drawFprChart(fprCanvas, DATA.table1Models);

    const t1 = document.getElementById('table1Body');
    if (t1) {
      t1.innerHTML = DATA.table1Models.map((m, i) => {
        const isOurs = i === DATA.table1Models.length - 1;
        return `
          <tr class="${isOurs ? 'twin-selected-row' : ''}">
            <td><strong style="color:${isOurs ? '#0B1929' : '#172033'}">${m.name}</strong></td>
            <td class="mono">${m.acc.toFixed(2)}</td>
            <td class="mono">${m.precision.toFixed(2)}</td>
            <td class="mono">${m.recall.toFixed(2)}</td>
            <td class="mono" style="font-weight:${isOurs ? 700 : 500};color:${isOurs ? '#0B1929' : '#172033'}">${m.macroF1.toFixed(2)}</td>
            <td class="mono" style="color:${isOurs ? '#1D8F7D' : '#BE123C'};font-weight:${isOurs ? 700 : 500}">${m.fpr.toFixed(2)}</td>
          </tr>
        `;
      }).join('');
    }

    const t2 = document.getElementById('table2Body');
    if (t2) {
      t2.innerHTML = DATA.table2Metrics.map((r) => `
        <tr>
          <td><strong style="color:#172033">${r.metric}</strong></td>
          <td class="mono">${r.conv}</td>
          <td class="mono">${r.temporal}</td>
          <td class="mono" style="color:#1D8F7D;font-weight:700">${r.shield}</td>
          <td><span class="status-badge badge-info">${r.better}</span></td>
        </tr>
      `).join('');
    }
  }

  // Logs
  function renderLogsTable() {
    const tbody = document.getElementById('logsTableBody');
    const empty = document.getElementById('logsEmptyState');
    if (!tbody) return;
    const q = state.logSearch.trim().toLowerCase();
    const filtered = state.logs.filter((l) => {
      const sevMatch = state.logSeverityFilter === 'all' || l.severity === state.logSeverityFilter;
      const textMatch = !q || `${l.node} ${l.vector} ${l.action}`.toLowerCase().includes(q);
      return sevMatch && textMatch;
    });
    if (empty) empty.hidden = filtered.length > 0;
    tbody.innerHTML = filtered.map((l) => `
      <tr>
        <td class="mono">${l.ts}</td>
        <td><span class="status-badge badge-${l.severity}">${l.severity}</span></td>
        <td><strong style="color:#172033">${l.node}</strong></td>
        <td>${l.vector}</td>
        <td class="mono">${l.uncertainty}</td>
        <td>${l.action}</td>
        <td class="mono">${l.latency}</td>
      </tr>
    `).join('');
  }

  function downloadFile(filename, content, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  function bindControls() {
    document.getElementById('navSimulateBtn')?.addEventListener('click', () => {
      const keys = Object.keys(DATA.attacks);
      switchSection('console');
      setTimeout(() => injectAttack(keys[Math.floor(Math.random() * keys.length)]), 200);
    });

    document.getElementById('heroQuickAttackBtn')?.addEventListener('click', () => {
      const keys = Object.keys(DATA.attacks);
      injectAttack(keys[Math.floor(Math.random() * keys.length)]);
    });

    document.querySelectorAll('#attackButtons [data-attack]').forEach((btn) => {
      btn.addEventListener('click', () => injectAttack(btn.dataset.attack));
    });

    document.getElementById('approveActionBtn')?.addEventListener('click', () => resolvePendingApproval('approve'));
    document.getElementById('downgradeActionBtn')?.addEventListener('click', () => resolvePendingApproval('downgrade'));
    document.getElementById('rejectActionBtn')?.addEventListener('click', () => resolvePendingApproval('reject'));

    const safetyToggle = document.getElementById('safetyShieldToggle');
    const safetyState = document.getElementById('safetyShieldState');
    if (safetyToggle && safetyState) {
      safetyToggle.addEventListener('change', () => {
        state.safetyShield = safetyToggle.checked;
        safetyState.textContent = state.safetyShield ? 'ON' : 'OFF';
        safetyState.style.color = state.safetyShield ? '#1D8F7D' : '#B45309';
      });
    }

    const autoToggle = document.getElementById('autoDefenseToggle');
    const autoState = document.getElementById('autoDefenseState');
    if (autoToggle && autoState) {
      autoToggle.addEventListener('change', () => {
        state.autoDefense = autoToggle.checked;
        autoState.textContent = state.autoDefense ? 'ON' : 'OFF';
        autoState.style.color = state.autoDefense ? '#1D8F7D' : '#B45309';
        if (state.autoDefense) {
          clearAllSpread();
          // Automatically contain any currently attacked nodes left over from manual mode
          const activeNodes = state.devices.filter((d) => d.status === 'attacked');
          activeNodes.forEach((n, idx) => {
            setTimeout(() => {
              if (n.status !== 'attacked') return;
              const fallbackAttack = DATA.attacks.mirai;
              executeDefenseAction(n, fallbackAttack, 'isolation', '(Contained on Resume)');
            }, idx * 450);
          });
        }
        updateGlobalStatus();
      });
    }

    document.getElementById('pauseStreamBtn')?.addEventListener('click', () => {
      state.paused = !state.paused;
      document.getElementById('pauseBtnText').textContent = state.paused ? 'Resume' : 'Pause';
      document.getElementById('pauseBtnIcon').innerHTML = state.paused ? '&#9654;' : '&#10074;&#10074;';
      updateGlobalStatus();
    });

    document.getElementById('healAllBtn')?.addEventListener('click', () => {
      clearAllSpread();
      state.devices = DATA.devices.map((d) => ({ ...d }));
      state.reroutedNodes = {};
      state.pendingApproval = null;
      state.activeChain = [];
      state.currentAnomaly = 0.08;
      state.currentPropRisk = 0.04;
      updateAllConsoleUI();
      showToast('Mesh Restored', 'All 18 endpoints returned to nominal healthy state.', 'success');
    });

    document.getElementById('fleetFilterSelect')?.addEventListener('change', (e) => {
      state.fleetFilter = e.target.value;
      renderDeviceTable();
    });

    document.querySelectorAll('.pipeline-node').forEach((n) => {
      n.addEventListener('click', () => renderArchitectureStage(n.dataset.stage));
    });

    document.getElementById('threatSearchInput')?.addEventListener('input', (e) => {
      state.threatSearch = e.target.value;
      renderThreatCards();
    });

    document.querySelectorAll('#severityFilterChips .chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        document.querySelectorAll('#severityFilterChips .chip').forEach((c) => c.classList.remove('active'));
        chip.classList.add('active');
        state.threatSeverityFilter = chip.dataset.severity;
        renderThreatCards();
      });
    });

    document.getElementById('exportPoliciesBtn')?.addEventListener('click', () => {
      downloadFile('iotshield-policies.json', JSON.stringify(state.activeRules, null, 2), 'application/json');
      showToast('Policies Exported', 'Saved iotshield-policies.json', 'success');
    });

    document.getElementById('logSearchInput')?.addEventListener('input', (e) => {
      state.logSearch = e.target.value;
      renderLogsTable();
    });
    document.getElementById('logSeveritySelect')?.addEventListener('change', (e) => {
      state.logSeverityFilter = e.target.value;
      renderLogsTable();
    });

    document.getElementById('exportCsvBtn')?.addEventListener('click', () => {
      const header = 'Timestamp,Severity,Node,Event,Uncertainty,Action,Latency\n';
      const csv = header + state.logs.map((l) =>
        [l.ts, l.severity, l.node, l.vector, l.uncertainty, l.action, l.latency]
          .map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')
      ).join('\n');
      downloadFile('iotshield-incident-logs.csv', csv, 'text/csv');
      showToast('Logs Exported', 'Saved iotshield-incident-logs.csv', 'success');
    });

    document.getElementById('clearLogsBtn')?.addEventListener('click', () => {
      state.logs = state.logs.slice(-1);
      renderEventFeed();
      renderLogsTable();
      showToast('Logs Cleared', 'Reset simulated audit logs.');
    });

    document.getElementById('closeDrawerBtn')?.addEventListener('click', closeNodeDrawer);
    document.getElementById('drawerBackdrop')?.addEventListener('click', closeNodeDrawer);
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeNodeDrawer(); });

    window.addEventListener('resize', () => {
      if (state.activeSection === 'console') renderTelemetryChart();
      if (state.activeSection === 'benchmarks') renderBenchmarks();
    });
  }

  function init() {
    bindNavigation();
    bindControls();
    initTopologies();
    renderArchitectureStage('preprocess');
    renderDefenseActionsStrip();
    renderThreatCards();
    renderPoliciesTable();
    renderBenchmarks();
    renderLogsTable();
    updateAllConsoleUI();
    renderTelemetryChart();
    startTelemetryLoop();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
