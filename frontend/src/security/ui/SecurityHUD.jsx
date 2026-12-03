
import React, { useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  Antenna,
  ArrowDown,
  ArrowUp,
  AudioLines,
  Binary,
  Boxes,
  CheckCircle2,
  CircleDot,
  Cpu,
  Crosshair,
  Database,
  Fingerprint,
  Gauge,
  Globe,
  HardDrive,
  Lock,
  Network,
  Radio,
  Radar,
  Scan,
  ScanFace,
  Server,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Signal,
  Terminal,
  Timer,
  Wifi,
  Zap,
} from "lucide-react";

// ================================================
// CONFIGURATION
// ================================================

const HUD_CONFIG = {
  updateInterval: 900,
  threatMin: 72,
  threatMax: 99,
  packetMin: 1200,
  packetMax: 9800,
  latencyMin: 8,
  latencyMax: 120,
};

const randomNumber = (min, max) => {
  return Math.floor(
    Math.random() * (max - min + 1)
  ) + min;
};

const randomHex = (length = 8) => {
  return Array.from(
    { length },
    () => Math.floor(Math.random() * 16).toString(16)
  ).join("").toUpperCase();
};

// ================================================
// REUSABLE PANEL
// ================================================

const HUDPanel = ({
  children,
  className = "",
  title,
  icon: Icon,
  status,
}) => {
  return (
    <section
      className={`
        relative overflow-hidden
        border border-red-500/20
        bg-[#080b12]/75
        backdrop-blur-xl
        shadow-[0_0_30px_rgba(255,0,35,0.06)]
        ${className}
      `}
    >
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-red-500/60 to-transparent" />

      {title && (
        <div className="flex items-center justify-between border-b border-white/[0.07] px-3 py-2">
          <div className="flex items-center gap-2">
            {Icon && (
              <Icon
                size={13}
                className="text-red-400"
              />
            )}

            <span className="text-[9px] font-bold tracking-[0.2em] text-gray-300">
              {title}
            </span>
          </div>

          {status && (
            <span className="flex items-center gap-1.5 text-[8px] tracking-widest text-red-400">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-red-500" />
              {status}
            </span>
          )}
        </div>
      )}

      <div className="p-3">
        {children}
      </div>
    </section>
  );
};

// ================================================
// LIVE CLOCK
// ================================================

const LiveClock = () => {
  const [time, setTime] = useState(
    () => new Date()
  );

  useEffect(() => {
    const interval = window.setInterval(() => {
      setTime(new Date());
    }, 1000);

    return () => {
      window.clearInterval(interval);
    };
  }, []);

  return (
    <div className="font-mono text-[10px] tracking-wider text-red-300">
      {time.toLocaleTimeString("en-GB", {
        hour12: false,
      })}
    </div>
  );
};

// ================================================
// SYSTEM ID
// ================================================

const SystemIdentity = () => {
  const systemId = useMemo(
    () => randomHex(12),
    []
  );

  return (
    <div className="flex items-center gap-2">
      <Fingerprint
        size={14}
        className="text-red-400"
      />

      <div>
        <p className="text-[7px] tracking-[0.2em] text-gray-600">
          SYSTEM IDENTIFIER
        </p>

        <p className="font-mono text-[9px] tracking-wider text-gray-300">
          {systemId}
        </p>
      </div>
    </div>
  );
};

// ================================================
// THREAT METER
// ================================================

const ThreatMeter = () => {
  const [threat, setThreat] = useState(91);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setThreat((current) => {
        const next =
          current + randomNumber(-3, 3);

        return Math.max(
          HUD_CONFIG.threatMin,
          Math.min(HUD_CONFIG.threatMax, next)
        );
      });
    }, 1300);

    return () => {
      window.clearInterval(interval);
    };
  }, []);

  return (
    <HUDPanel
      title="THREAT LEVEL"
      icon={ShieldAlert}
      status="CRITICAL"
    >
      <div className="flex items-end justify-between">
        <div>
          <div className="font-mono text-3xl font-black tracking-tighter text-red-500">
            {threat}
            <span className="text-sm text-red-400">
              %
            </span>
          </div>

          <p className="mt-1 text-[8px] tracking-[0.16em] text-gray-500">
            VISUAL SIMULATION
          </p>
        </div>

        <AlertTriangle
          size={25}
          className="mb-1 animate-pulse text-red-500"
        />
      </div>

      <div className="mt-3 h-1.5 overflow-hidden bg-white/10">
        <div
          className="h-full bg-gradient-to-r from-orange-500 to-red-500 transition-all duration-700"
          style={{ width: `${threat}%` }}
        />
      </div>

      <div className="mt-2 flex justify-between text-[8px] text-gray-600">
        <span>0 — LOW</span>
        <span>100 — MAXIMUM</span>
      </div>
    </HUDPanel>
  );
};

// ================================================
// RADAR DISPLAY
// ================================================

const RadarDisplay = () => {
  const [targets, setTargets] = useState([
    { x: 22, y: 28 },
    { x: 72, y: 34 },
    { x: 43, y: 75 },
    { x: 82, y: 78 },
  ]);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setTargets((previous) =>
        previous.map(() => ({
          x: randomNumber(12, 88),
          y: randomNumber(12, 88),
        }))
      );
    }, 2400);

    return () => {
      window.clearInterval(interval);
    };
  }, []);

  return (
    <HUDPanel
      title="ACTIVE RADAR"
      icon={Radar}
      status="SCANNING"
    >
      <div className="relative mx-auto aspect-square w-full max-w-[210px] overflow-hidden rounded-full border border-red-500/30 bg-[#090e18]">
        <div className="absolute inset-[12%] rounded-full border border-red-500/20" />

        <div className="absolute inset-[25%] rounded-full border border-red-500/20" />

        <div className="absolute inset-[38%] rounded-full border border-red-500/20" />

        <div className="absolute inset-0 rounded-full border border-red-500/20" />

        <div className="absolute left-1/2 top-0 h-full w-px -translate-x-1/2 bg-red-500/20" />

        <div className="absolute left-0 top-1/2 h-px w-full -translate-y-1/2 bg-red-500/20" />

        <div className="absolute left-1/2 top-1/2 h-[70%] w-[70%] origin-top-left -translate-x-0 -translate-y-0 rounded-full bg-gradient-to-br from-red-500/30 to-transparent animate-[spin_4s_linear_infinite]" />

        {targets.map((target, index) => (
          <span
            key={index}
            className="absolute h-1.5 w-1.5 animate-pulse rounded-full bg-red-400 shadow-[0_0_12px_3px_rgba(255,0,40,0.6)]"
            style={{
              left: `${target.x}%`,
              top: `${target.y}%`,
            }}
          />
        ))}

        <div className="absolute left-1/2 top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-red-500 shadow-[0_0_15px_5px_rgba(255,0,40,0.7)]" />
      </div>

      <div className="mt-3 flex justify-between font-mono text-[8px] text-gray-500">
        <span>RANGE: 12.8 KM</span>
        <span>TARGETS: {targets.length}</span>
      </div>
    </HUDPanel>
  );
};

// ================================================
// NETWORK TELEMETRY
// ================================================

const NetworkTelemetry = () => {
  const [data, setData] = useState({
    packets: 4820,
    latency: 34,
    bandwidth: 76,
  });

  useEffect(() => {
    const interval = window.setInterval(() => {
      setData({
        packets: randomNumber(
          HUD_CONFIG.packetMin,
          HUD_CONFIG.packetMax
        ),
        latency: randomNumber(
          HUD_CONFIG.latencyMin,
          HUD_CONFIG.latencyMax
        ),
        bandwidth: randomNumber(40, 99),
      });
    }, HUD_CONFIG.updateInterval);

    return () => {
      window.clearInterval(interval);
    };
  }, []);

  const metrics = [
    {
      label: "PACKETS / SEC",
      value: data.packets.toLocaleString(),
      icon: Boxes,
    },
    {
      label: "LATENCY",
      value: `${data.latency} ms`,
      icon: Timer,
    },
    {
      label: "BANDWIDTH",
      value: `${data.bandwidth}%`,
      icon: Gauge,
    },
  ];

  return (
    <HUDPanel
      title="NETWORK TELEMETRY"
      icon={Network}
      status="SIMULATED"
    >
      <div className="space-y-3">
        {metrics.map((metric) => {
          const Icon = metric.icon;

          return (
            <div
              key={metric.label}
              className="flex items-center justify-between"
            >
              <div className="flex items-center gap-2">
                <Icon
                  size={12}
                  className="text-red-400"
                />

                <span className="text-[8px] tracking-wider text-gray-500">
                  {metric.label}
                </span>
              </div>

              <span className="font-mono text-[11px] text-gray-200">
                {metric.value}
              </span>
            </div>
          );
        })}
      </div>
    </HUDPanel>
  );
};

// ================================================
// SYSTEM STATUS
// ================================================

const SystemStatus = () => {
  const systems = [
    {
      name: "FIREWALL",
      status: "ACTIVE",
      icon: ShieldCheck,
    },
    {
      name: "ENCRYPTION",
      status: "ACTIVE",
      icon: Lock,
    },
    {
      name: "DATABASE",
      status: "LOCKED",
      icon: Database,
    },
    {
      name: "NETWORK",
      status: "MONITORING",
      icon: Wifi,
    },
    {
      name: "AUTHENTICATION",
      status: "RESTRICTED",
      icon: Fingerprint,
    },
    {
      name: "CORE SYSTEM",
      status: "ONLINE",
      icon: Cpu,
    },
  ];

  return (
    <HUDPanel
      title="SYSTEM STATUS"
      icon={Activity}
      status="MONITORING"
    >
      <div className="space-y-2">
        {systems.map((system) => {
          const Icon = system.icon;

          return (
            <div
              key={system.name}
              className="flex items-center justify-between border-b border-white/[0.04] pb-2 last:border-0 last:pb-0"
            >
              <div className="flex items-center gap-2">
                <Icon
                  size={11}
                  className="text-gray-500"
                />

                <span className="text-[8px] tracking-wider text-gray-400">
                  {system.name}
                </span>
              </div>

              <span className="flex items-center gap-1.5 text-[7px] font-bold tracking-widest text-emerald-400">
                <span className="h-1 w-1 rounded-full bg-emerald-400" />
                {system.status}
              </span>
            </div>
          );
        })}
      </div>
    </HUDPanel>
  );
};

// ================================================
// TERMINAL OUTPUT
// ================================================

const TerminalOutput = () => {
  const messages = [
    "Initializing security protocols...",
    "Visual threat simulation active.",
    "Firewall monitoring enabled.",
    "Access restriction visualized.",
    "Encryption status: ACTIVE.",
    "Security perimeter established.",
    "System telemetry refreshed.",
    "Unauthorized route blocked.",
    "Monitoring security indicators.",
    "Access control remains restricted.",
  ];

  const [logs, setLogs] = useState([
    messages[0],
    messages[1],
    messages[2],
  ]);

  useEffect(() => {
    let index = 3;

    const interval = window.setInterval(() => {
      const message = messages[
        index % messages.length
      ];

      setLogs((previous) => [
        ...previous.slice(-5),
        message,
      ]);

      index += 1;
    }, 1600);

    return () => {
      window.clearInterval(interval);
    };
  }, []);

  return (
    <HUDPanel
      title="SECURITY TERMINAL"
      icon={Terminal}
      status="LIVE"
    >
      <div className="min-h-[125px] space-y-2 font-mono">
        {logs.map((log, index) => (
          <div
            key={`${index}-${log}`}
            className="flex items-start gap-2 text-[8px] leading-relaxed"
          >
            <span className="shrink-0 text-red-500">
              {">"}
            </span>

            <span className="text-gray-400">
              {log}
            </span>
          </div>
        ))}

        <div className="flex items-center gap-1 text-[9px] text-red-400">
          <span>_</span>
          <span className="h-2 w-1 animate-pulse bg-red-500" />
        </div>
      </div>
    </HUDPanel>
  );
};

// ================================================
// ENCRYPTION DISPLAY
// ================================================

const EncryptionDisplay = () => {
  const [hash, setHash] = useState(
    () => randomHex(32)
  );

  useEffect(() => {
    const interval = window.setInterval(() => {
      setHash(randomHex(32));
    }, 1800);

    return () => {
      window.clearInterval(interval);
    };
  }, []);

  return (
    <HUDPanel
      title="ENCRYPTION MATRIX"
      icon={Binary}
      status="AES-256"
    >
      <p className="break-all font-mono text-[8px] leading-5 tracking-wider text-red-300/80">
        {hash}
      </p>

      <div className="mt-3 flex items-center justify-between border-t border-white/[0.06] pt-2">
        <span className="text-[8px] text-gray-500">
          HASH ROTATION
        </span>

        <span className="flex items-center gap-1 text-[8px] text-emerald-400">
          <CheckCircle2 size={10} />
          ACTIVE
        </span>
      </div>
    </HUDPanel>
  );
};

// ================================================
// SIGNAL STRENGTH
// ================================================

const SignalStrength = () => {
  const [strength, setStrength] = useState(87);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setStrength(randomNumber(70, 100));
    }, 1100);

    return () => {
      window.clearInterval(interval);
    };
  }, []);

  return (
    <HUDPanel
      title="SIGNAL ANALYSIS"
      icon={Signal}
    >
      <div className="flex items-end justify-between">
        <div>
          <p className="font-mono text-2xl font-bold text-blue-300">
            {strength}%
          </p>

          <p className="mt-1 text-[8px] tracking-widest text-gray-500">
            SIGNAL STRENGTH
          </p>
        </div>

        <div className="flex h-9 items-end gap-1">
          {[3, 5, 7, 9, 12, 15].map(
            (height, index) => (
              <span
                key={index}
                className={`w-1.5 transition-all duration-300 ${
                  strength > index * 15
                    ? "bg-blue-400"
                    : "bg-white/10"
                }`}
                style={{ height: `${height * 2}px` }}
              />
            )
          )}
        </div>
      </div>
    </HUDPanel>
  );
};

// ================================================
// COORDINATES DISPLAY
// ================================================

const CoordinatesDisplay = () => {
  const [coordinates, setCoordinates] = useState({
    x: "00.000",
    y: "00.000",
    z: "00.000",
  });

  useEffect(() => {
    const interval = window.setInterval(() => {
      setCoordinates({
        x: randomNumber(-999, 999).toFixed(0),
        y: randomNumber(-999, 999).toFixed(0),
        z: randomNumber(-999, 999).toFixed(0),
      });
    }, 1400);

    return () => {
      window.clearInterval(interval);
    };
  }, []);

  return (
    <HUDPanel
      title="SYSTEM COORDINATES"
      icon={Crosshair}
    >
      <div className="grid grid-cols-3 gap-2">
        {Object.entries(coordinates).map(
          ([axis, value]) => (
            <div
              key={axis}
              className="border border-white/[0.06] bg-white/[0.02] p-2"
            >
              <p className="text-[8px] text-gray-600">
                AXIS {axis.toUpperCase()}
              </p>

              <p className="mt-1 font-mono text-[11px] text-blue-300">
                {value}
              </p>
            </div>
          )
        )}
      </div>
    </HUDPanel>
  );
};

// ================================================
// TOP BAR
// ================================================

const HUDTopBar = () => {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-red-500/20 bg-[#080b12]/80 px-3 py-3 backdrop-blur-xl md:px-5">
      <div className="flex items-center gap-3">
        <div className="flex h-8 w-8 items-center justify-center border border-red-500/40 bg-red-500/10">
          <ShieldAlert
            size={17}
            className="text-red-400"
          />
        </div>

        <div>
          <p className="text-[10px] font-black tracking-[0.2em] text-white">
            SECURITY COMMAND
          </p>

          <p className="mt-0.5 text-[7px] tracking-[0.22em] text-gray-500">
            VISUAL MONITORING INTERFACE
          </p>
        </div>
      </div>

      <div className="flex items-center gap-4">
        <SystemIdentity />

        <div className="hidden h-7 w-px bg-white/10 sm:block" />

        <div>
          <p className="mb-1 text-[7px] tracking-widest text-gray-600">
            LOCAL TIME
          </p>

          <LiveClock />
        </div>
      </div>
    </div>
  );
};

// ================================================
// BOTTOM STATUS BAR
// ================================================

const HUDBottomBar = () => {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-red-500/20 bg-[#080b12]/80 px-4 py-3 backdrop-blur-xl">
      <div className="flex items-center gap-2">
        <CircleDot
          size={11}
          className="animate-pulse text-red-400"
        />

        <span className="text-[8px] tracking-widest text-gray-400">
          ACCESS RESTRICTED
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-4 text-[8px] tracking-widest text-gray-600">
        <span>SECURITY MODE: ACTIVE</span>
        <span>PROTOCOL: SIMULATED</span>
        <span>VERSION: 2.0</span>
      </div>
    </div>
  );
};

// ================================================
// MAIN HUD
// ================================================

const SecurityHUD = () => {
  return (
    <div className="pointer-events-none absolute inset-0 z-20 flex flex-col overflow-hidden font-[Arial]">
      <HUDTopBar />

      <div className="flex-1 overflow-y-auto p-3 md:p-5">
        <div className="mx-auto grid max-w-[1600px] grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <div className="space-y-3">
            <ThreatMeter />
            <SystemStatus />
          </div>

          <div className="space-y-3">
            <RadarDisplay />
            <SignalStrength />
          </div>

          <div className="space-y-3">
            <NetworkTelemetry />
            <EncryptionDisplay />
          </div>

          <div className="space-y-3">
            <TerminalOutput />
            <CoordinatesDisplay />
          </div>
        </div>
      </div>

      <HUDBottomBar />
    </div>
  );
};

export default SecurityHUD;
