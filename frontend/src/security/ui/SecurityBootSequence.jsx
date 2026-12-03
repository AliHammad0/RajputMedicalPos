
import React, {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  Activity,
  AlertTriangle,
  Binary,
  CheckCircle2,
  Cpu,
  Database,
  Fingerprint,
  HardDrive,
  Lock,
  Network,
  Radio,
  Scan,
  Server,
  Shield,
  ShieldCheck,
  ShieldEllipsis,
  Terminal,
  Wifi,
  Zap,
} from "lucide-react";

// ================================================
// BOOT CONFIGURATION
// ================================================

const BOOT_CONFIG = {
  duration: 8500,
  stepDelay: 550,
  characterDelay: 18,
  minimumDisplayTime: 1800,
};

const BOOT_STEPS = [
  {
    id: 1,
    title: "INITIALIZING SECURITY CORE",
    detail: "Preparing visual security environment",
    icon: Cpu,
    duration: 800,
  },
  {
    id: 2,
    title: "CHECKING SYSTEM MEMORY",
    detail: "Running simulated memory diagnostics",
    icon: HardDrive,
    duration: 700,
  },
  {
    id: 3,
    title: "DATABASE CONNECTION",
    detail: "Checking database connection status",
    icon: Database,
    duration: 900,
  },
  {
    id: 4,
    title: "FIREWALL INITIALIZATION",
    detail: "Loading access restriction interface",
    icon: Shield,
    duration: 800,
  },
  {
    id: 5,
    title: "ENCRYPTION PROTOCOL",
    detail: "Preparing encrypted session display",
    icon: Lock,
    duration: 850,
  },
  {
    id: 6,
    title: "NETWORK DIAGNOSTICS",
    detail: "Initializing visual network indicators",
    icon: Network,
    duration: 750,
  },
  {
    id: 7,
    title: "IDENTITY VERIFICATION",
    detail: "Checking visual authentication state",
    icon: Fingerprint,
    duration: 850,
  },
  {
    id: 8,
    title: "SECURITY SHIELD",
    detail: "Activating visual protection layer",
    icon: ShieldCheck,
    duration: 800,
  },
  {
    id: 9,
    title: "FINAL SYSTEM CHECK",
    detail: "Preparing restricted access display",
    icon: Scan,
    duration: 700,
  },
];

// ================================================
// RANDOM HELPERS
// ================================================

const randomHex = (length = 12) => {
  return Array.from(
    { length },
    () => Math.floor(Math.random() * 16).toString(16)
  )
    .join("")
    .toUpperCase();
};

// ================================================
// BOOT PROGRESS BAR
// ================================================

const BootProgressBar = ({ progress }) => {
  return (
    <div className="w-full">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-[9px] font-bold tracking-[0.2em] text-gray-400">
          SYSTEM INITIALIZATION
        </span>

        <span className="font-mono text-sm font-bold text-red-400">
          {progress}%
        </span>
      </div>

      <div className="relative h-1.5 overflow-hidden bg-white/[0.06]">
        <div
          className="absolute inset-y-0 left-0 bg-gradient-to-r from-red-700 via-red-500 to-orange-400 shadow-[0_0_18px_rgba(255,30,50,0.7)] transition-all duration-300"
          style={{
            width: `${progress}%`,
          }}
        />

        <div
          className="absolute inset-y-0 w-12 bg-white/30 blur-md transition-all duration-300"
          style={{
            left: `${Math.max(0, progress - 12)}%`,
          }}
        />
      </div>

      <div className="mt-2 flex justify-between text-[8px] tracking-widest text-gray-600">
        <span>BOOT SEQUENCE</span>
        <span>PLEASE WAIT</span>
      </div>
    </div>
  );
};

// ================================================
// BOOT STEP
// ================================================

const BootStep = ({
  step,
  completed,
  active,
}) => {
  const Icon = step.icon;

  return (
    <div
      className={`
        flex items-center gap-3 border-b
        border-white/[0.045] px-3 py-2.5
        transition-all duration-300
        ${
          active
            ? "bg-red-500/[0.08]"
            : completed
              ? "bg-emerald-500/[0.025]"
              : "opacity-35"
        }
      `}
    >
      <div
        className={`
          flex h-7 w-7 shrink-0 items-center justify-center
          border
          ${
            completed
              ? "border-emerald-500/30 bg-emerald-500/10"
              : active
                ? "border-red-500/40 bg-red-500/10"
                : "border-white/10"
          }
        `}
      >
        {completed ? (
          <CheckCircle2
            size={13}
            className="text-emerald-400"
          />
        ) : (
          <Icon
            size={13}
            className={
              active
                ? "animate-pulse text-red-400"
                : "text-gray-600"
            }
          />
        )}
      </div>

      <div className="min-w-0 flex-1">
        <p
          className={`
            truncate text-[9px] font-bold
            tracking-[0.12em]
            ${
              completed
                ? "text-emerald-400"
                : active
                  ? "text-red-300"
                  : "text-gray-600"
            }
          `}
        >
          {step.title}
        </p>

        <p className="mt-1 truncate text-[8px] text-gray-600">
          {step.detail}
        </p>
      </div>

      <div className="shrink-0">
        {completed ? (
          <span className="text-[8px] tracking-widest text-emerald-500">
            DONE
          </span>
        ) : active ? (
          <span className="animate-pulse text-[8px] tracking-widest text-red-400">
            RUNNING
          </span>
        ) : (
          <span className="text-[8px] tracking-widest text-gray-700">
            WAIT
          </span>
        )}
      </div>
    </div>
  );
};

// ================================================
// BOOT TERMINAL
// ================================================

const BootTerminal = ({ lines }) => {
  return (
    <div className="border border-white/[0.07] bg-black/40 p-3">
      <div className="mb-3 flex items-center justify-between border-b border-white/[0.06] pb-2">
        <div className="flex items-center gap-2">
          <Terminal
            size={12}
            className="text-red-400"
          />

          <span className="text-[8px] font-bold tracking-[0.2em] text-gray-400">
            INITIALIZATION TERMINAL
          </span>
        </div>

        <span className="flex items-center gap-1 text-[7px] tracking-widest text-red-400">
          <span className="h-1 w-1 animate-pulse rounded-full bg-red-500" />
          LIVE
        </span>
      </div>

      <div className="min-h-[100px] space-y-2 font-mono">
        {lines.map((line, index) => (
          <div
            key={`${index}-${line}`}
            className="flex gap-2 text-[8px] leading-relaxed"
          >
            <span className="shrink-0 text-red-500">
              [{String(index + 1).padStart(2, "0")}]
            </span>

            <span className="break-all text-gray-400">
              {line}
            </span>
          </div>
        ))}

        <span className="inline-block h-2.5 w-1 animate-pulse bg-red-500" />
      </div>
    </div>
  );
};

// ================================================
// SYSTEM IDENTIFIER
// ================================================

const BootIdentifier = () => {
  const [identifier] = useState(
    () => randomHex(16)
  );

  return (
    <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
      <div>
        <p className="text-[8px] tracking-[0.2em] text-gray-600">
          SECURITY ENVIRONMENT
        </p>

        <p className="mt-1 text-[10px] font-bold tracking-[0.18em] text-gray-300">
          MEDIPOS SECURITY CORE
        </p>
      </div>

      <div className="text-right">
        <p className="text-[8px] tracking-[0.2em] text-gray-600">
          SESSION ID
        </p>

        <p className="mt-1 font-mono text-[9px] text-red-300">
          {identifier}
        </p>
      </div>
    </div>
  );
};

// ================================================
// BOOT DECORATIONS
// ================================================

const BootDecorations = () => {
  return (
    <>
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.018)_1px,transparent_1px)] bg-[size:100%_4px]" />

      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_20%,rgba(0,0,0,0.85)_100%)]" />

      <div className="pointer-events-none absolute left-0 top-0 h-24 w-24 border-l border-t border-red-500/40" />

      <div className="pointer-events-none absolute bottom-0 right-0 h-24 w-24 border-b border-r border-red-500/40" />

      <div className="pointer-events-none absolute left-1/2 top-0 h-20 w-px -translate-x-1/2 bg-gradient-to-b from-red-500/60 to-transparent" />

      <div className="pointer-events-none absolute bottom-0 left-1/2 h-20 w-px -translate-x-1/2 bg-gradient-to-t from-red-500/60 to-transparent" />
    </>
  );
};

// ================================================
// MAIN BOOT SEQUENCE
// ================================================

const SecurityBootSequence = ({
  onComplete,
}) => {
  const [progress, setProgress] = useState(0);
  const [activeStep, setActiveStep] = useState(0);
  const [completedSteps, setCompletedSteps] = useState([]);
  const [logs, setLogs] = useState([
    "Security environment loading...",
  ]);

  const [finished, setFinished] = useState(false);

  const callbackRef = useRef(onComplete);

  useEffect(() => {
    callbackRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    let cancelled = false;
    let stepTimeout = null;
    let progressInterval = null;

    const startTime = Date.now();

    const addLog = (message) => {
      if (cancelled) return;

      setLogs((previous) => [
        ...previous.slice(-7),
        message,
      ]);
    };

    const runStep = (index) => {
      if (cancelled) return;

      if (index >= BOOT_STEPS.length) {
        finishBoot();
        return;
      }

      const step = BOOT_STEPS[index];

      setActiveStep(index);

      addLog(`> ${step.title}`);

      stepTimeout = window.setTimeout(() => {
        if (cancelled) return;

        setCompletedSteps((previous) => [
          ...previous,
          step.id,
        ]);

        addLog(
          `[OK] ${step.title} INITIALIZED`
        );

        runStep(index + 1);
      }, step.duration);
    };

    const finishBoot = () => {
      if (cancelled) return;

      const elapsed = Date.now() - startTime;

      const remaining = Math.max(
        0,
        BOOT_CONFIG.minimumDisplayTime - elapsed
      );

      stepTimeout = window.setTimeout(() => {
        if (cancelled) return;

        setProgress(100);
        setActiveStep(BOOT_STEPS.length);
        setFinished(true);

        addLog(
          "[COMPLETE] VISUAL BOOT SEQUENCE FINISHED"
        );

        stepTimeout = window.setTimeout(() => {
          if (cancelled) return;

          callbackRef.current?.();
        }, 850);
      }, remaining);
    };

    // Progress animation
    progressInterval = window.setInterval(() => {
      if (cancelled) return;

      setProgress((previous) => {
        if (previous >= 96) return 96;

        const increment = randomProgressIncrement();

        return Math.min(
          previous + increment,
          96
        );
      });
    }, 110);

    runStep(0);

    return () => {
      cancelled = true;

      if (stepTimeout) {
        window.clearTimeout(stepTimeout);
      }

      if (progressInterval) {
        window.clearInterval(progressInterval);
      }
    };
  }, []);

  const currentStep = Math.min(
    activeStep,
    BOOT_STEPS.length - 1
  );

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-hidden bg-[#03050a] px-4 py-8 font-[Arial] text-white">
      <BootDecorations />

      <div className="pointer-events-none absolute left-1/2 top-1/2 h-[550px] w-[550px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-red-500/[0.06]" />

      <div className="pointer-events-none absolute left-1/2 top-1/2 h-[430px] w-[430px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-red-500/[0.08]" />

      <div className="relative z-10 w-full max-w-[650px]">
        {/* Header */}
        <div className="mb-5 flex items-center justify-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center border border-red-500/40 bg-red-500/10 shadow-[0_0_35px_rgba(255,0,35,0.18)]">
            <Shield
              size={24}
              className="text-red-400"
            />
          </div>

          <div>
            <h1 className="text-lg font-black tracking-[0.25em] text-white">
              MEDIPOS
            </h1>

            <p className="mt-1 text-[8px] tracking-[0.32em] text-red-400">
              SECURITY INITIALIZATION
            </p>
          </div>
        </div>

        {/* Main panel */}
        <div className="relative overflow-hidden border border-red-500/25 bg-[#080b12]/95 shadow-[0_0_80px_rgba(255,0,35,0.08)]">
          <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-red-500 to-transparent" />

          <div className="p-4 sm:p-6">
            <BootIdentifier />

            {/* Current state */}
            <div className="my-5 flex items-center gap-3">
              <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-red-500/30 bg-red-500/[0.07]">
                {finished ? (
                  <CheckCircle2
                    size={21}
                    className="text-emerald-400"
                  />
                ) : (
                  <Activity
                    size={21}
                    className="animate-pulse text-red-400"
                  />
                )}

                {!finished && (
                  <span className="absolute inset-[-5px] animate-ping rounded-full border border-red-500/20" />
                )}
              </div>

              <div className="min-w-0">
                <p className="text-[8px] tracking-[0.2em] text-gray-500">
                  CURRENT OPERATION
                </p>

                <h2 className="mt-1 text-xs font-bold tracking-[0.14em] text-red-300">
                  {finished
                    ? "INITIALIZATION COMPLETE"
                    : BOOT_STEPS[currentStep]?.title}
                </h2>

                <p className="mt-1 text-[9px] text-gray-500">
                  {finished
                    ? "Preparing security interface..."
                    : BOOT_STEPS[currentStep]?.detail}
                </p>
              </div>
            </div>

            {/* Progress */}
            <BootProgressBar
              progress={progress}
            />

            {/* Steps */}
            <div className="mt-5 border border-white/[0.06]">
              <div className="flex items-center justify-between border-b border-white/[0.06] bg-white/[0.025] px-3 py-2">
                <span className="text-[8px] font-bold tracking-[0.2em] text-gray-400">
                  INITIALIZATION TASKS
                </span>

                <span className="font-mono text-[9px] text-red-400">
                  {completedSteps.length}/{BOOT_STEPS.length}
                </span>
              </div>

              <div className="max-h-[245px] overflow-y-auto">
                {BOOT_STEPS.map((step, index) => (
                  <BootStep
                    key={step.id}
                    step={step}
                    completed={completedSteps.includes(
                      step.id
                    )}
                    active={index === activeStep}
                  />
                ))}
              </div>
            </div>

            {/* Terminal */}
            <div className="mt-4">
              <BootTerminal lines={logs} />
            </div>

            {/* Footer */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-[8px] tracking-widest text-gray-600">
                <Radio
                  size={11}
                  className="text-red-400"
                />

                VISUAL SIMULATION
              </div>

              <div className="flex items-center gap-2 text-[8px] tracking-widest text-gray-600">
                <Wifi size={11} />

                SYSTEM READY CHECK
              </div>
            </div>
          </div>
        </div>

        <p className="mt-4 text-center text-[8px] tracking-[0.18em] text-gray-700">
          AUTHORIZED ADMINISTRATOR INTERFACE
        </p>
      </div>
    </div>
  );
};

// ================================================
// PROGRESS HELPER
// ================================================

const randomProgressIncrement = () => {
  return Math.random() * 1.6 + 0.3;
};

export default SecurityBootSequence;
