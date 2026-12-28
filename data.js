// IoTShield Domain Data & Evaluation Metrics (CICIoT2023)

window.IOTSHIELD_DATA = {

  devices: [
    { id: 'gw-core', name: 'IoTShield Core', type: 'gateway', subnet: 'Core / Control', ip: '10.0.0.1', protocol: 'gRPC/TLS', trust: 100, status: 'healthy', criticality: 'core', rxRate: 1420, firmware: 'v2.4.1', cpu: 6.8, mem: 38 },
    { id: 'dt-sim', name: 'Digital Twin', type: 'twin', subnet: 'Sim / Mininet', ip: '10.0.9.9', protocol: 'OpenFlow', trust: 100, status: 'healthy', criticality: 'core', rxRate: 60, firmware: 'Sim-v1.2', cpu: 9.4, mem: 42 },

    // Smart City / Cameras
    { id: 'cam-01', name: 'Traffic Cam North', type: 'camera', subnet: 'VLAN-10 City', ip: '10.0.10.14', protocol: 'RTSP', trust: 97, status: 'healthy', criticality: 'standard', rxRate: 340, firmware: 'v4.2.0', cpu: 24, mem: 52 },
    { id: 'cam-02', name: 'Gate Cam East', type: 'camera', subnet: 'VLAN-10 City', ip: '10.0.10.22', protocol: 'RTSP', trust: 95, status: 'healthy', criticality: 'standard', rxRate: 310, firmware: 'v4.1.9', cpu: 22, mem: 49 },
    { id: 'cam-03', name: 'Plaza Dome Cam', type: 'camera', subnet: 'VLAN-10 City', ip: '10.0.10.35', protocol: 'RTSP', trust: 96, status: 'healthy', criticality: 'standard', rxRate: 295, firmware: 'v4.2.0', cpu: 21, mem: 48 },
    { id: 'sig-01', name: 'Signal Controller A', type: 'plc', subnet: 'VLAN-10 City', ip: '10.0.10.50', protocol: 'CoAP', trust: 98, status: 'healthy', criticality: 'critical', rxRate: 82, firmware: 'v3.0.4', cpu: 11, mem: 29 },

    // Healthcare (Critical services — triggers Human Approval Gate when high-impact action proposed)
    { id: 'med-01', name: 'Infusion Pump #4', type: 'medical', subnet: 'VLAN-20 MedIoT', ip: '10.0.20.11', protocol: 'TLS/HL7', trust: 99, status: 'healthy', criticality: 'critical', rxRate: 54, firmware: 'v5.1.2', cpu: 8, mem: 24 },
    { id: 'med-02', name: 'ICU Vitals Monitor', type: 'medical', subnet: 'VLAN-20 MedIoT', ip: '10.0.20.18', protocol: 'MQTT/TLS', trust: 99, status: 'healthy', criticality: 'critical', rxRate: 120, firmware: 'v5.1.0', cpu: 12, mem: 31 },
    { id: 'med-03', name: 'Smart Bed Sensor', type: 'sensor', subnet: 'VLAN-20 MedIoT', ip: '10.0.20.27', protocol: 'BLE Mesh', trust: 98, status: 'healthy', criticality: 'standard', rxRate: 28, firmware: 'v2.3.1', cpu: 4, mem: 16 },
    { id: 'med-04', name: 'Cold-Chain Probe', type: 'sensor', subnet: 'VLAN-20 MedIoT', ip: '10.0.20.41', protocol: 'LoRaWAN', trust: 97, status: 'healthy', criticality: 'standard', rxRate: 19, firmware: 'v1.9.4', cpu: 3, mem: 14 },

    // Industrial OT
    { id: 'plc-01', name: 'Turbine PLC-01', type: 'plc', subnet: 'VLAN-30 OT', ip: '10.0.30.12', protocol: 'Modbus TCP', trust: 98, status: 'healthy', criticality: 'critical', rxRate: 110, firmware: 'v6.4.0', cpu: 15, mem: 33 },
    { id: 'plc-02', name: 'Cooling Valve PLC', type: 'plc', subnet: 'VLAN-30 OT', ip: '10.0.30.19', protocol: 'OPC UA', trust: 97, status: 'healthy', criticality: 'critical', rxRate: 94, firmware: 'v6.3.2', cpu: 13, mem: 30 },
    { id: 'ind-01', name: 'Vibration Sensor 7', type: 'sensor', subnet: 'VLAN-30 OT', ip: '10.0.30.28', protocol: 'MQTT', trust: 96, status: 'healthy', criticality: 'standard', rxRate: 64, firmware: 'v2.8.0', cpu: 6, mem: 19 },
    { id: 'ind-02', name: 'Power Meter Edge', type: 'sensor', subnet: 'VLAN-30 OT', ip: '10.0.30.44', protocol: 'Modbus TCP', trust: 97, status: 'healthy', criticality: 'standard', rxRate: 48, firmware: 'v3.1.1', cpu: 7, mem: 22 },

    // Smart Home / Building
    { id: 'bldg-01', name: 'HVAC Zone Hub', type: 'hub', subnet: 'VLAN-40 Bldg', ip: '10.0.40.10', protocol: 'MQTT', trust: 95, status: 'healthy', criticality: 'standard', rxRate: 76, firmware: 'v3.5.0', cpu: 14, mem: 34 },
    { id: 'bldg-02', name: 'Smart Lock Lobby', type: 'lock', subnet: 'VLAN-40 Bldg', ip: '10.0.40.15', protocol: 'Zigbee', trust: 96, status: 'healthy', criticality: 'standard', rxRate: 22, firmware: 'v2.1.7', cpu: 5, mem: 18 },
    { id: 'bldg-03', name: 'Badge Reader West', type: 'lock', subnet: 'VLAN-40 Bldg', ip: '10.0.40.23', protocol: 'HTTP/2', trust: 94, status: 'healthy', criticality: 'standard', rxRate: 38, firmware: 'v2.2.0', cpu: 9, mem: 25 },
    { id: 'bldg-04', name: 'Env Air Quality', type: 'sensor', subnet: 'VLAN-40 Bldg', ip: '10.0.40.39', protocol: 'CoAP', trust: 97, status: 'healthy', criticality: 'standard', rxRate: 31, firmware: 'v1.7.3', cpu: 4, mem: 15 }
  ],

  // 5 Discrete Adaptive Defense Actions
  defenseActions: [
    { key: 'isolation', code: 'A', name: 'Device Isolation', desc: 'Disconnects suspect endpoint from subnet to halt lateral propagation immediately.' },
    { key: 'ratelimit', code: 'B', name: 'Rate Limiting', desc: 'Throttles outbound/inbound packet rate while preserving baseline service availability.' },
    { key: 'access', code: 'C', name: 'Access Restriction', desc: 'Applies selective protocol/port ACL rules to block malicious flows without full disconnect.' },
    { key: 'route', code: 'D', name: 'Route Modification', desc: 'Re-routes traffic along a clean inspected path away from congested or compromised links.' },
    { key: 'noaction', code: 'E', name: 'No Action', desc: 'Holds intervention and gathers additional temporal/graph evidence when uncertainty is high.' }
  ],

  // 7 Major CICIoT2023 Attack Categories
  attacks: {
    ddos: {
      id: 'ddos',
      name: 'DDoS Volumetric Flood',
      shortName: 'DDoS',
      severity: 'critical',
      protocol: 'TCP SYN / UDP / ICMP',
      targetTypes: ['camera', 'hub'],
      confidence: 98.9,
      uncertainty: 0.04,
      anomalyPeak: 0.94,
      behavioralScore: 0.92,
      temporalScore: 0.95,
      gnnScore: 0.89,
      propagationRisk: 0.84,
      ppsSpike: 4650,
      latencyMs: 11.6,
      recommendedAction: 'isolation',
      requiresApprovalIfCritical: true,
      chain: ['External Bot C2', 'Port Sweep', 'SYN/UDP Flood Burst', 'Gateway Saturation'],
      description: 'Coordinated multi-source SYN/UDP/ICMP floods overwhelm gateway buffers and degrade downstream IoT telemetry availability.',
      playbook: 'Counterfactual Twin evaluates Isolation vs. Rate Limiting → Applies Device Isolation on compromised flood source while protecting clean VLANs.',
      ruleAction: 'A: Device Isolation',
      digitalTwin: [
        { key: 'isolation', residual: 4, availability: 92, delay: '1.2s', overhead: 'Low' },
        { key: 'ratelimit', residual: 28, availability: 96, delay: '0.8s', overhead: 'Low' },
        { key: 'access', residual: 34, availability: 94, delay: '1.1s', overhead: 'Med' },
        { key: 'route', residual: 56, availability: 85, delay: '2.4s', overhead: 'High' },
        { key: 'noaction', residual: 94, availability: 41, delay: '—', overhead: 'None' }
      ]
    },
    dos: {
      id: 'dos',
      name: 'Single-Source DoS Attack',
      shortName: 'DoS',
      severity: 'high',
      protocol: 'TCP / HTTP / UDP',
      targetTypes: ['camera', 'medical', 'plc', 'hub'],
      confidence: 98.1,
      uncertainty: 0.07,
      anomalyPeak: 0.86,
      behavioralScore: 0.83,
      temporalScore: 0.89,
      gnnScore: 0.72,
      propagationRisk: 0.58,
      ppsSpike: 2480,
      latencyMs: 11.9,
      recommendedAction: 'ratelimit',
      requiresApprovalIfCritical: false,
      chain: ['Sustained Connection Spike', 'Queue Pressure', 'Service Slowdown'],
      description: 'A single misbehaving or hijacked IoT device exhausts local bandwidth or broker connections through repeated high-rate requests.',
      playbook: 'Rate Limiting cuts excess traffic while keeping critical healthcare/industrial telemetry online with minimal disruption.',
      ruleAction: 'B: Rate Limiting',
      digitalTwin: [
        { key: 'isolation', residual: 3, availability: 78, delay: '1.1s', overhead: 'Low' },
        { key: 'ratelimit', residual: 9, availability: 97, delay: '0.7s', overhead: 'Low' },
        { key: 'access', residual: 18, availability: 94, delay: '1.0s', overhead: 'Med' },
        { key: 'route', residual: 44, availability: 88, delay: '2.1s', overhead: 'Med' },
        { key: 'noaction', residual: 82, availability: 58, delay: '—', overhead: 'None' }
      ]
    },
    recon: {
      id: 'recon',
      name: 'Reconnaissance & Port Scan',
      shortName: 'Recon',
      severity: 'medium',
      protocol: 'TCP / ICMP / ARP',
      targetTypes: ['sensor', 'camera', 'lock'],
      confidence: 96.8,
      uncertainty: 0.14,
      anomalyPeak: 0.72,
      behavioralScore: 0.68,
      temporalScore: 0.75,
      gnnScore: 0.81,
      propagationRisk: 0.49,
      ppsSpike: 820,
      latencyMs: 11.2,
      recommendedAction: 'access',
      requiresApprovalIfCritical: false,
      chain: ['Host Discovery', 'Port Enumeration', 'Vulnerability Probe'],
      description: 'Systematic scanning across subnets to discover open ports, firmware versions, and weak industrial/MQTT endpoints.',
      playbook: 'GNN flags elevated neighbor-degree fan-out → Access Restriction blocks east-west scan ports before exploitation begins.',
      ruleAction: 'C: Access Restriction',
      digitalTwin: [
        { key: 'isolation', residual: 2, availability: 81, delay: '1.2s', overhead: 'Low' },
        { key: 'ratelimit', residual: 31, availability: 96, delay: '0.7s', overhead: 'Low' },
        { key: 'access', residual: 7, availability: 98, delay: '0.9s', overhead: 'Low' },
        { key: 'route', residual: 38, availability: 91, delay: '2.0s', overhead: 'Med' },
        { key: 'noaction', residual: 64, availability: 99, delay: '—', overhead: 'None' }
      ]
    },
    web: {
      id: 'web',
      name: 'Web-Based Exploit (XSS/SQLi/Cmd)',
      shortName: 'Web-based',
      severity: 'high',
      protocol: 'HTTP / HTTPS',
      targetTypes: ['hub', 'lock', 'camera'],
      confidence: 97.6,
      uncertainty: 0.09,
      anomalyPeak: 0.82,
      behavioralScore: 0.79,
      temporalScore: 0.84,
      gnnScore: 0.69,
      propagationRisk: 0.54,
      ppsSpike: 960,
      latencyMs: 12.1,
      recommendedAction: 'access',
      requiresApprovalIfCritical: true,
      chain: ['Malformed Request', 'Admin API Probe', 'Command Injection Attempt'],
      description: 'Injection and hijacking attempts targeting embedded HTTP configuration panels and REST APIs on IoT hubs and cameras.',
      playbook: 'Restrict access to management ports, verify residual traffic post-mitigation, and trigger rollback if legitimate API calls drop.',
      ruleAction: 'C: Access Restriction',
      digitalTwin: [
        { key: 'isolation', residual: 3, availability: 79, delay: '1.3s', overhead: 'Low' },
        { key: 'ratelimit', residual: 42, availability: 93, delay: '0.8s', overhead: 'Low' },
        { key: 'access', residual: 8, availability: 97, delay: '0.9s', overhead: 'Low' },
        { key: 'route', residual: 29, availability: 92, delay: '1.9s', overhead: 'Med' },
        { key: 'noaction', residual: 79, availability: 74, delay: '—', overhead: 'None' }
      ]
    },
    bruteforce: {
      id: 'bruteforce',
      name: 'Dictionary Brute Force Auth',
      shortName: 'Brute Force',
      severity: 'high',
      protocol: 'SSH / Telnet / RTSP',
      targetTypes: ['lock', 'camera', 'hub'],
      confidence: 98.4,
      uncertainty: 0.06,
      anomalyPeak: 0.80,
      behavioralScore: 0.76,
      temporalScore: 0.88,
      gnnScore: 0.67,
      propagationRisk: 0.51,
      ppsSpike: 1180,
      latencyMs: 11.4,
      recommendedAction: 'ratelimit',
      requiresApprovalIfCritical: false,
      chain: ['Repeated Auth Failures', 'Default Credential Sweep', 'Unauthorized Session Risk'],
      description: 'Temporal Transformer detects sequences of rapid failed logins attempting default vendor credentials across SSH, Telnet, and RTSP.',
      playbook: 'Apply adaptive Rate Limiting and targeted Access Restriction on authentication ports; escalate to isolation if compromise persists.',
      ruleAction: 'B: Rate Limiting',
      digitalTwin: [
        { key: 'isolation', residual: 2, availability: 80, delay: '1.2s', overhead: 'Low' },
        { key: 'ratelimit', residual: 10, availability: 97, delay: '0.8s', overhead: 'Low' },
        { key: 'access', residual: 11, availability: 96, delay: '0.9s', overhead: 'Low' },
        { key: 'route', residual: 48, availability: 90, delay: '2.2s', overhead: 'Med' },
        { key: 'noaction', residual: 76, availability: 82, delay: '—', overhead: 'None' }
      ]
    },
    spoofing: {
      id: 'spoofing',
      name: 'ARP / DNS Spoofing & MitM',
      shortName: 'Spoofing',
      severity: 'high',
      protocol: 'ARP / DNS / MQTT',
      targetTypes: ['plc', 'medical', 'sensor'],
      confidence: 97.9,
      uncertainty: 0.11,
      anomalyPeak: 0.85,
      behavioralScore: 0.77,
      temporalScore: 0.81,
      gnnScore: 0.91,
      propagationRisk: 0.78,
      ppsSpike: 1380,
      latencyMs: 12.2,
      recommendedAction: 'route',
      requiresApprovalIfCritical: true,
      chain: ['Forged ARP Reply', 'Traffic Interception', 'Telemetry Manipulation Risk'],
      description: 'Adversary poisons ARP caches or DNS entries to intercept traffic between critical sensors, PLCs, and gateways.',
      playbook: 'Route Modification steers device traffic over an authenticated alternate path; critical healthcare/OT nodes prompt human approval if high-impact.',
      ruleAction: 'D: Route Modification',
      digitalTwin: [
        { key: 'isolation', residual: 3, availability: 74, delay: '1.4s', overhead: 'Low' },
        { key: 'ratelimit', residual: 55, availability: 91, delay: '0.8s', overhead: 'Low' },
        { key: 'access', residual: 26, availability: 93, delay: '1.1s', overhead: 'Med' },
        { key: 'route', residual: 8, availability: 97, delay: '1.5s', overhead: 'Med' },
        { key: 'noaction', residual: 88, availability: 69, delay: '—', overhead: 'None' }
      ]
    },
    mirai: {
      id: 'mirai',
      name: 'Mirai-Related Botnet Attack',
      shortName: 'Mirai Botnet',
      severity: 'critical',
      protocol: 'GRE / UDP / Telnet',
      targetTypes: ['camera', 'hub', 'plc'],
      confidence: 99.1,
      uncertainty: 0.03,
      anomalyPeak: 0.96,
      behavioralScore: 0.94,
      temporalScore: 0.96,
      gnnScore: 0.95,
      propagationRisk: 0.91,
      ppsSpike: 4920,
      latencyMs: 11.7,
      recommendedAction: 'isolation',
      requiresApprovalIfCritical: true,
      chain: ['Telnet Recon', 'Botnet Infection', 'Lateral Propagation', 'Mirai GRE/UDP Flood'],
      description: 'Self-propagating Mirai botnet variant infects constrained IoT nodes, builds lateral communication links, and launches GRE/UDP floods.',
      playbook: 'High propagation risk R_v triggers immediate Device Isolation (or human approval on critical OT/medical services), verified post-defense.',
      ruleAction: 'A: Device Isolation',
      digitalTwin: [
        { key: 'isolation', residual: 2, availability: 91, delay: '1.1s', overhead: 'Low' },
        { key: 'ratelimit', residual: 36, availability: 94, delay: '0.8s', overhead: 'Low' },
        { key: 'access', residual: 29, availability: 92, delay: '1.0s', overhead: 'Med' },
        { key: 'route', residual: 61, availability: 83, delay: '2.3s', overhead: 'High' },
        { key: 'noaction', residual: 97, availability: 32, delay: '—', overhead: 'None' }
      ]
    }
  },

  // 9-Stage Architecture Pipeline
  architectureStages: {
    preprocess: {
      badge: 'STAGE A · DATA PREPROCESSING',
      title: 'CICIoT2023 Preprocessing & Feature Preparation',
      desc: 'Cleans invalid and duplicate flow records, handles missing values, encodes categorical descriptors, selects 40 validated features from 46 raw fields, and applies training-only z-score normalization with chronological/device-aware splitting to prevent data leakage.',
      formula: 'z_j = (x_j - μ_j) / (σ_j + ε)',
      bullets: [
        'Removes duplicate and near-duplicate records across train, validation, and test partitions.',
        'Computes mean μ_j and standard deviation σ_j strictly on the training partition.',
        'Documents 40 retained features from the 46 raw CICIoT2023 flow descriptors.'
      ],
      specs: [
        { k: 'Dataset', v: 'CICIoT2023' },
        { k: 'Raw → Selected', v: '46 → 40 Features' },
        { k: 'Split Strategy', v: 'Device / Time-Aware' },
        { k: 'Normalization', v: 'Z-Score (Train-Only)' }
      ]
    },
    ssl: {
      badge: 'STAGE B · SELF-SUPERVISED ENCODER',
      title: 'Self-Supervised Behavioral Representation Learning',
      desc: 'An MLP encoder learns label-free traffic representations using masked-feature reconstruction or contrastive learning prior to supervised training—improving generalization to unseen and zero-day attacks.',
      formula: 'h = f_θ(x)   →   32-D Behavioral Embedding',
      bullets: [
        'Three consecutive fully-connected layers: 128 → 64 → 32 neurons with ReLU and dropout (0.2).',
        'Masked-feature reconstruction recovers withheld input features from surrounding context.',
        'Produces both a 32-D embedding and a baseline deviation anomaly score a.'
      ],
      specs: [
        { k: 'Encoder Layers', v: '128 → 64 → 32' },
        { k: 'Activation / Reg', v: 'ReLU + Dropout 0.2' },
        { k: 'Embedding Dim', v: '32-D Vector' },
        { k: 'Objective', v: 'Masked / Contrastive' }
      ]
    },
    transformer: {
      badge: 'STAGE C · TEMPORAL INTELLIGENCE',
      title: 'Temporal Attack Intelligence (Transformer)',
      desc: 'Groups 32-D behavioral embeddings into 16-observation sliding windows, projects them into 64-D space with positional encoding, and applies multi-head self-attention to uncover sequential bursts, repeated probes, and slow-burning attacks.',
      formula: 'Attention(Q, K, V) = softmax((Q · Kᵀ) / √d_k) · V',
      bullets: [
        'Two Transformer encoder blocks with 4 attention heads each (16-D subspace per head).',
        'Residual connections, LayerNorm, and feed-forward layers ensure stable training.',
        'Outputs class probabilities plus a separate anomaly score for unknown-attack detection.'
      ],
      specs: [
        { k: 'Window Length', v: '16 Observations' },
        { k: 'Model Dim (d_model)', v: '64-D (32 → 64)' },
        { k: 'Encoder Blocks', v: '2 Blocks × 4 Heads' },
        { k: 'Head Subspace', v: 'd_k = 16' }
      ]
    },
    gnn: {
      badge: 'STAGE D · GRAPH INTELLIGENCE',
      title: 'Device-Relationship Intelligence (Heterogeneous GNN)',
      desc: 'Models the IoT network as a device-interaction graph where nodes carry traffic, protocol, behavioral, and threat attributes and edges represent observed communications. Captures lateral movement and suspicious neighborhoods.',
      formula: 'h_v^(l+1) = ReLU(W_l [h_v^(l) || AGG{h_u^(l) : u ∈ N(v)}] + b_l)',
      bullets: [
        'Projects 32-D behavioral node features into a 64-D hidden representation space.',
        'Two message-passing layers aggregate neighboring device evidence via mean pooling.',
        'Outputs candidate relational risk signals for temporal and counterfactual verification.'
      ],
      specs: [
        { k: 'Graph Type', v: 'Heterogeneous GNN' },
        { k: 'Message Layers', v: '2 Layers × 64-D' },
        { k: 'Aggregation', v: 'Mean Pooling' },
        { k: 'Output', v: '64-D Graph Vector' }
      ]
    },
    fusion: {
      badge: 'STAGE E · UNCERTAINTY-AWARE FUSION',
      title: 'Uncertainty-Aware Threat Fusion',
      desc: 'Combines the temporal embedding, graph risk embedding, and behavioral anomaly score into a unified threat assessment, paired with an uncertainty estimator (ensemble disagreement or MC dropout) so uncertain alerts gather more evidence before drastic action.',
      formula: 'p = softmax(W_f [z_t || z_g || a] + b_f)',
      bullets: [
        'Fuses temporal (64-D), graph (64-D), anomaly score, and risk context (130-D concatenation).',
        'Classification head uses fully connected layers (64 → 32 → K classes) with calibrated softmax.',
        'Multiplies threat score by uncertainty to route into Immediate Defense, Evidence Collection, or Human Review.'
      ],
      specs: [
        { k: 'Fusion Head', v: '64 → 32 → K FC' },
        { k: 'Uncertainty', v: 'Ensemble / MC Dropout' },
        { k: 'Routing', v: 'Act / Hold / Review' },
        { k: 'Macro-F1', v: '98.22%' }
      ]
    },
    chain: {
      badge: 'STAGE F · ATTACK-CHAIN & RISK',
      title: 'Attack-Chain Reconstruction & Propagation Risk',
      desc: 'Builds a time-ordered temporal attack graph from correlated alerts and device links, pinpointing likely multi-stage attack chains and computing each neighboring device’s propagation risk and potential blast radius.',
      formula: 'R_v = 1 − ∏_{u ∈ N(v)} (1 − p_uv · r_u)',
      bullets: [
        'Temporal memory correlates new alerts against prior event sequences per device.',
        'Achieves 91.2% attack-chain reconstruction F1.',
        'Prioritizes high-blast-radius endpoints for counterfactual mitigation evaluation.'
      ],
      specs: [
        { k: 'Graph Output', v: 'Temporal Attack Graph' },
        { k: 'Chain F1-Score', v: '91.2%' },
        { k: 'Blast Radius', v: 'Graph Reachability' },
        { k: 'Risk Model', v: 'Neighbor Product' }
      ]
    },
    twin: {
      badge: 'STAGE G · COUNTERFACTUAL TWIN',
      title: 'Counterfactual Defense Digital Twin',
      desc: 'Before executing an intervention on a live IoT network, IoTShield simulates all 5 candidate actions in a controlled environment (such as Mininet) to compare residual malicious traffic, service availability, delay, and resource overhead.',
      formula: 'a* = argmax_{a ∈ {A..E}} [ ThreatReduction(a) − λ · Disruption(a) ]',
      bullets: [
        'Evaluates residual malicious traffic and service availability prior to real enforcement.',
        'Bridges the gap because static datasets like CICIoT2023 do not capture live intervention outcomes.',
        'Supplies quantitative evidence to the Safety Shield and RL policy module.'
      ],
      specs: [
        { k: 'Simulator', v: 'Mininet / Controlled' },
        { k: 'Candidate Actions', v: '5 (A–E)' },
        { k: 'Metrics', v: 'Risk, Avail, Delay' },
        { k: 'Service Disrupt.', v: '3.2%' }
      ]
    },
    rl: {
      badge: 'STAGE H · RISK-CONSTRAINED RL',
      title: 'Risk-Constrained Autonomous Defense & Safety Shield',
      desc: 'A reinforcement learning policy selects among 5 discrete defense actions (128 → 64 → 5), rewarded for limiting spread and penalized for over-isolation. A safety shield enforces hard constraints and routes high-impact critical-device actions for human approval.',
      formula: 'Actions = { Isolation, Rate Limit, Access Restrict, Route Mod, No Action }',
      bullets: [
        'Policy input spans 5 contextual dimensions: security gain, security, availability, latency, residual risk.',
        'High-impact actions on critical healthcare/OT nodes pause for Human Approval Gate.',
        'Outperforms fixed thresholds and rule-based baselines in simulation.'
      ],
      specs: [
        { k: 'Policy Net', v: 'Dense 128 → 64 → 5' },
        { k: 'Safety Layer', v: 'Constraint Pretest' },
        { k: 'Human-in-Loop', v: 'Critical Services' },
        { k: 'Mitigation Rate', v: '93.1%' }
      ]
    },
    continual: {
      badge: 'STAGE I · VERIFICATION & LEARNING',
      title: 'Post-Defense Verification, Recovery & Continual Learning',
      desc: 'Monitors residual malicious traffic, device responsiveness, and service levels after every action. Triggers rollback/recovery on disruption, detects concept drift, and updates versioned models only after verified feedback and regression testing.',
      formula: 'Verify → Disrupt? → Rollback / Recover   |   Drift → Verified Retrain',
      bullets: [
        'Tracks post-mitigation availability and automatically recovers in 5.4 s average.',
        'Prevents poisoned updates by requiring verified incidents and regression testing before rollout.',
        'Maintains versioned model and policy checkpoints for instant rollback.'
      ],
      specs: [
        { k: 'Recovery Time', v: '5.4 s' },
        { k: 'Drift Monitor', v: 'Continuous Dist.' },
        { k: 'Model Safety', v: 'Versioned Rollback' },
        { k: 'Feedback Gate', v: 'Verified Incidents' }
      ]
    }
  },

  baselineRules: [
    { id: 'POL-001', vector: 'Critical MedIoT Guard', scope: 'VLAN-20 MedIoT', action: 'Safety Shield: Require Approval', ttl: 'Persistent', origin: 'Safety Policy' },
    { id: 'POL-002', vector: 'OT Micro-Segment', scope: 'VLAN-40 → VLAN-30', action: 'C: Access Restriction', ttl: 'Persistent', origin: 'Baseline Policy' },
    { id: 'POL-003', vector: 'Default Telnet Guard', scope: 'All Subnets :23', action: 'C: Access Restriction', ttl: 'Persistent', origin: 'Baseline Policy' },
    { id: 'POL-004', vector: 'Burst Egress Cap', scope: 'All IoT Nodes', action: 'B: Rate Limiting', ttl: 'Persistent', origin: 'Baseline Policy' }
  ],

  // Classification Evaluation Results (CICIoT2023)
  table1Models: [
    { name: 'Random Forest', acc: 96.42, precision: 95.81, recall: 94.76, macroF1: 95.27, fpr: 2.84 },
    { name: 'CNN', acc: 97.16, precision: 96.54, recall: 95.82, macroF1: 96.18, fpr: 2.31 },
    { name: 'LSTM', acc: 97.48, precision: 96.93, recall: 96.21, macroF1: 96.57, fpr: 2.05 },
    { name: 'CNN–LSTM', acc: 98.12, precision: 97.64, recall: 97.21, macroF1: 97.42, fpr: 1.62 },
    { name: 'Proposed IoTShield', acc: 98.76, precision: 98.31, recall: 98.14, macroF1: 98.22, fpr: 1.08 }
  ],

  // Advanced Defense Capability Results
  table2Metrics: [
    { metric: 'Detection latency (ms)', conv: '18.6', temporal: '14.2', shield: '11.8', better: 'Lower is better' },
    { metric: 'Unknown-attack detection (%)', conv: '61.4', temporal: '70.8', shield: '84.6', better: 'Higher is better' },
    { metric: 'Attack-chain reconstruction F1 (%)', conv: 'N/A', temporal: 'N/A', shield: '91.2', better: 'Higher is better' },
    { metric: 'Mitigation success (%)', conv: '72.5', temporal: '80.3', shield: '93.1', better: 'Higher is better' },
    { metric: 'Service disruption (%)', conv: '8.4', temporal: '6.7', shield: '3.2', better: 'Lower is better' },
    { metric: 'Recovery time (s)', conv: '12.6', temporal: '9.8', shield: '5.4', better: 'Lower is better' }
  ]
};
