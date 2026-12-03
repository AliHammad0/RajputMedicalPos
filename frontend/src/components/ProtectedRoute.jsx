
import React, {
  useCallback,
  useState,
} from "react";

import {
  Outlet,
  useNavigate,
} from "react-router-dom";

import {
  ShieldAlert,
  Lock,
  Radar,
  ShieldCheck,
  ArrowLeft,
  Fingerprint,
  Activity,
  Terminal,
  Zap,
  AlertTriangle,
  ScanLine,
  Cpu,
  Database,
  Shield,
  Radio,
} from "lucide-react";

// ================================================
// SECURITY COMPONENTS
// ================================================

import SecurityScene from "../security/scene/SecurityScene";

import SecurityHUD from "../security/ui/SecurityHUD";

import SecurityBootSequence from "../security/ui/SecurityBootSequence";

// ================================================
// SECURITY CONFIGURATION
// ================================================

const SECURITY_CONFIG = {
  application: "MEDIPOS",
  systemName: "SECURITY COMMAND CENTER",
  protocol: "SECURITY PROTOCOL 09",
  version: "3.0",
};

// ================================================
// SAFE ADMIN AUTHENTICATION
// ================================================

const checkAdminAuthorization = () => {
  try {
    const token = localStorage.getItem("token");

    const storedUser = localStorage.getItem("user");

    if (!token || !storedUser) {
      return false;
    }

    const user = JSON.parse(storedUser);

    return Boolean(
      user &&
      typeof user === "object" &&
      user.role === "admin"
    );
  } catch (error) {
    console.error(
      "Security authorization check failed:",
      error
    );

    return false;
  }
};

// ================================================
// SECURITY TERMINAL
// ================================================

const SecurityTerminal = () => {
  const messages = [
    "INITIALIZING SECURITY PROTOCOL...",
    "CHECKING ADMINISTRATOR PERMISSIONS...",
    "ACCESS RESTRICTION INTERFACE ACTIVE",
    "SESSION AUTHORIZATION REQUIRED",
    "SECURITY BARRIER ENGAGED",
    "ADMINISTRATOR ACCESS NOT VERIFIED",
    "PROTECTED ROUTE RESTRICTED",
    "AUTHENTICATION REQUIRED",
    "SECURITY MONITORING ACTIVE",
  ];

  const [logs, setLogs] = useState([
    messages[0],
    messages[1],
    messages[2],
  ]);

  React.useEffect(() => {
    let index = 3;

    const interval = window.setInterval(() => {
      setLogs((previous) => [
        ...previous.slice(-5),
        messages[index % messages.length],
      ]);

      index++;
    }, 1500);

    return () => {
      window.clearInterval(interval);
    };
  }, []);

  return (
    <div className="space-y-3 font-mono text-[9px] sm:text-[10px]">
      {logs.map((log, index) => (
        <div
          key={`${index}-${log}`}
          className="flex items-start gap-2"
        >
          <span className="shrink-0 text-red-600">
            {">"}
          </span>

          <span className="leading-relaxed text-gray-400">
            {log}
          </span>

          <span className="ml-auto shrink-0 text-red-700">
            [{index === logs.length - 1 ? "LIVE" : "OK"}]
          </span>
        </div>
      ))}

      <div className="flex items-center gap-1 pt-1">
        <span className="text-red-500">{">"}</span>

        <span className="h-2.5 w-1 animate-pulse bg-red-500" />
      </div>
    </div>
  );
};

// ================================================
// SECURITY STATUS CARD
// ================================================

const SecurityStatusCard = ({
  icon: Icon,
  title,
  value,
  color = "red",
}) => {
  const colors = {
    red: {
      border: "border-red-500/20",
      background: "bg-red-950/20",
      icon: "text-red-400",
      value: "text-red-400",
    },

    blue: {
      border: "border-blue-500/20",
      background: "bg-blue-950/20",
      icon: "text-blue-400",
      value: "text-blue-400",
    },

    green: {
      border: "border-emerald-500/20",
      background: "bg-emerald-950/20",
      icon: "text-emerald-400",
      value: "text-emerald-400",
    },

    orange: {
      border: "border-orange-500/20",
      background: "bg-orange-950/20",
      icon: "text-orange-400",
      value: "text-orange-400",
    },
  };

  const selected = colors[color] || colors.red;

  return (
    <div
      className={`
        relative overflow-hidden rounded-xl
        border ${selected.border}
        ${selected.background}
        p-4 transition-all duration-300
        hover:-translate-y-1
      `}
    >
      <div className="mb-4 flex items-center justify-between">
        <Icon
          size={19}
          className={selected.icon}
        />

        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-red-500" />
      </div>

      <p className="text-[8px] font-bold tracking-[0.17em] text-gray-500">
        {title}
      </p>

      <p
        className={`
          mt-2 text-[11px] font-black
          tracking-wider ${selected.value}
        `}
      >
        {value}
      </p>
    </div>
  );
};

// ================================================
// SECURITY HEADER
// ================================================

const SecurityHeader = () => {
  return (
    <header className="relative z-30 flex w-full items-center justify-between gap-4 border-b border-red-500/20 bg-[#05070c]/90 px-4 py-4 backdrop-blur-xl sm:px-7">

      <div className="flex items-center gap-3">

        <div className="relative flex h-11 w-11 items-center justify-center rounded-xl border border-red-500/40 bg-red-950/40 shadow-[0_0_25px_rgba(255,0,35,0.15)]">
          <ShieldAlert
            size={23}
            className="text-red-500"
          />

          <span className="absolute -right-1 -top-1 h-2.5 w-2.5 animate-pulse rounded-full border-2 border-[#05070c] bg-red-500" />
        </div>

        <div>
          <h1 className="text-sm font-black tracking-[0.25em] text-white sm:text-base">
            {SECURITY_CONFIG.application}
          </h1>

          <p className="mt-1 text-[8px] font-bold tracking-[0.2em] text-red-500 sm:text-[9px]">
            {SECURITY_CONFIG.systemName}
          </p>
        </div>

      </div>

      <div className="hidden items-center gap-3 rounded-full border border-red-500/25 bg-red-950/20 px-4 py-2 sm:flex">
        <span className="relative flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-400 opacity-70" />

          <span className="relative inline-flex h-2 w-2 rounded-full bg-red-500" />
        </span>

        <span className="text-[9px] font-bold tracking-[0.17em] text-red-400">
          ACCESS RESTRICTED
        </span>
      </div>

      <div className="text-right">
        <p className="text-[8px] tracking-widest text-gray-600">
          SYSTEM VERSION
        </p>

        <p className="mt-1 font-mono text-[10px] text-gray-300">
          v{SECURITY_CONFIG.version}
        </p>
      </div>

    </header>
  );
};

// ================================================
// ACCESS DENIED HERO
// ================================================

const AccessDeniedHero = () => {
  return (
    <div className="relative text-center lg:text-left">

      <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-red-500/30 bg-red-950/30 px-4 py-2">
        <Zap
          size={13}
          className="animate-pulse text-red-400"
        />

        <span className="text-[9px] font-bold tracking-[0.22em] text-red-400">
          {SECURITY_CONFIG.protocol}
        </span>
      </div>

      <div className="relative">

        <p className="mb-3 text-[10px] font-bold tracking-[0.4em] text-gray-500">
          ADMINISTRATOR AUTHENTICATION
        </p>

        <h2 className="text-5xl font-black leading-[0.95] tracking-[-0.06em] sm:text-7xl xl:text-8xl">
          ACCESS

          <span className="mt-3 block bg-gradient-to-r from-red-500 via-red-300 to-red-700 bg-clip-text text-transparent">
            DENIED
          </span>
        </h2>

      </div>

      <div className="mx-auto mt-7 h-px w-32 bg-gradient-to-r from-transparent via-red-500 to-transparent lg:mx-0" />

      <p className="mx-auto mt-7 max-w-md text-sm leading-7 text-gray-400 lg:mx-0">
        Your current session does not have the required
        administrator permissions to enter this protected
        environment.
      </p>

      <div className="mt-7 flex flex-wrap items-center justify-center gap-3 lg:justify-start">

        <div className="flex items-center gap-2 rounded-lg border border-red-500/20 bg-red-950/20 px-3 py-2">
          <Lock
            size={13}
            className="text-red-400"
          />

          <span className="text-[8px] font-bold tracking-widest text-red-300">
            ADMIN ACCESS REQUIRED
          </span>
        </div>

        <div className="flex items-center gap-2 rounded-lg border border-blue-500/20 bg-blue-950/20 px-3 py-2">
          <Fingerprint
            size={13}
            className="text-blue-400"
          />

          <span className="text-[8px] font-bold tracking-widest text-blue-300">
            IDENTITY NOT VERIFIED
          </span>
        </div>

      </div>

    </div>
  );
};

// ================================================
// SECURITY TERMINAL PANEL
// ================================================

const SecurityTerminalPanel = () => {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-red-500/25 bg-[#080b12]/95 p-5 shadow-[0_0_50px_rgba(255,0,35,0.08)] backdrop-blur-2xl sm:p-6">

      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-red-500 to-transparent" />

      <div className="mb-6 flex items-center justify-between border-b border-white/[0.07] pb-4">

        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-red-500/25 bg-red-950/30">
            <Terminal
              size={17}
              className="text-red-400"
            />
          </div>

          <div>
            <p className="text-[10px] font-black tracking-[0.17em] text-white">
              SYSTEM TERMINAL
            </p>

            <p className="mt-1 text-[8px] tracking-widest text-gray-600">
              SECURITY EVENT LOG
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-red-500" />

          <span className="text-[8px] font-bold tracking-widest text-red-400">
            MONITORING
          </span>
        </div>

      </div>

      <div className="min-h-[155px]">
        <SecurityTerminal />
      </div>

      <div className="my-5 h-px bg-white/[0.07]" />

      <div className="grid grid-cols-2 gap-3">

        <SecurityStatusCard
          icon={Lock}
          title="ACCESS STATUS"
          value="RESTRICTED"
          color="red"
        />

        <SecurityStatusCard
          icon={Fingerprint}
          title="AUTHENTICATION"
          value="REQUIRED"
          color="blue"
        />

        <SecurityStatusCard
          icon={Radar}
          title="SECURITY SCAN"
          value="ACTIVE"
          color="orange"
        />

        <SecurityStatusCard
          icon={ShieldCheck}
          title="PROTECTION"
          value="ENABLED"
          color="green"
        />

      </div>

    </div>
  );
};

// ================================================
// RETURN TO LOGIN BUTTON
// ================================================

const ReturnToLoginButton = ({
  onClick,
}) => {
  return (
    <button
      type="button"
      onClick={onClick}
      className="
        group relative flex w-full items-center
        justify-center gap-3 overflow-hidden
        rounded-xl border border-red-400/30
        bg-gradient-to-r from-red-700 to-red-600
        px-6 py-4 text-[10px] font-black
        tracking-[0.2em] text-white
        shadow-[0_0_30px_rgba(255,0,30,0.18)]
        transition-all duration-300
        hover:-translate-y-1 hover:border-red-300
        hover:from-red-600 hover:to-red-500
        hover:shadow-[0_0_45px_rgba(255,0,30,0.35)]
        active:translate-y-0
        focus:outline-none focus:ring-2
        focus:ring-red-400 focus:ring-offset-2
        focus:ring-offset-[#03050a]
      "
    >
      <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/15 to-transparent transition-transform duration-700 group-hover:translate-x-full" />

      <ArrowLeft
        size={16}
        className="relative transition-transform duration-300 group-hover:-translate-x-1"
      />

      <span className="relative">
        RETURN TO LOGIN
      </span>
    </button>
  );
};

// ================================================
// SECURITY FOOTER
// ================================================

const SecurityFooter = () => {
  return (
    <footer className="relative z-30 mt-auto flex w-full flex-col items-center justify-between gap-3 border-t border-red-900/30 bg-[#05070c]/85 px-5 py-4 text-center backdrop-blur-xl sm:flex-row sm:text-left">

      <div>
        <p className="text-[8px] font-bold tracking-[0.2em] text-gray-400">
          MEDIPOS SECURITY SYSTEM
        </p>

        <p className="mt-1 text-[7px] tracking-widest text-gray-600">
          PROTECTED ADMINISTRATOR ENVIRONMENT
        </p>
      </div>

      <div className="flex items-center gap-2">
        <ShieldCheck
          size={13}
          className="text-emerald-400"
        />

        <span className="text-[8px] font-bold tracking-widest text-emerald-400">
          SECURITY INTERFACE ACTIVE
        </span>
      </div>

      <p className="text-[7px] tracking-widest text-gray-600">
        VISUAL SECURITY SIMULATION
      </p>

    </footer>
  );
};

// ================================================
// MAIN PROTECTED ROUTE
// ================================================

const ProtectedRoute = () => {
  const navigate = useNavigate();

  // --------------------------------------------
  // AUTHORIZATION
  // --------------------------------------------

  const [authorized] = useState(
    checkAdminAuthorization
  );

  // --------------------------------------------
  // BOOT SEQUENCE STATE
  // --------------------------------------------

  const [bootComplete, setBootComplete] =
    useState(false);

  const handleBootComplete = useCallback(() => {
    setBootComplete(true);
  }, []);

  // --------------------------------------------
  // RETURN TO LOGIN
  // --------------------------------------------

  const handleReturn = useCallback(() => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    localStorage.removeItem("name");
    localStorage.removeItem("email");

    navigate("/login", {
      replace: true,
    });
  }, [navigate]);

  // --------------------------------------------
  // AUTHORIZED ADMIN
  // --------------------------------------------

  if (authorized) {
    return <Outlet />;
  }

  // --------------------------------------------
  // BOOT SCREEN
  // --------------------------------------------

  if (!bootComplete) {
    return (
      <SecurityBootSequence
        onComplete={handleBootComplete}
      />
    );
  }

  // --------------------------------------------
  // UNAUTHORIZED SECURITY SCREEN
  // --------------------------------------------

  return (
    <main className="relative flex min-h-screen flex-col overflow-hidden bg-[#03050a] font-[Arial] text-white">

      {/* 3D SECURITY BACKGROUND */}

      <SecurityScene />

      {/* DARK CINEMATIC OVERLAY */}

      <div className="pointer-events-none absolute inset-0 z-[1] bg-[radial-gradient(ellipse_at_center,rgba(8,10,20,0.12)_0%,rgba(3,5,10,0.82)_100%)]" />

      {/* RED GRID */}

      <div className="pointer-events-none absolute inset-0 z-[2] bg-[linear-gradient(rgba(255,0,30,0.09)_1px,transparent_1px),linear-gradient(90deg,rgba(255,0,30,0.09)_1px,transparent_1px)] bg-[size:55px_55px] opacity-30" />

      {/* SECURITY HUD */}

      <div className="pointer-events-none absolute inset-0 z-[5] opacity-35">
        <SecurityHUD />
      </div>

      {/* TOP HEADER */}

      <SecurityHeader />

      {/* MAIN CONTENT */}

      <section className="relative z-30 flex flex-1 items-center justify-center px-4 py-10 sm:px-7 lg:px-10">

        <div className="mx-auto grid w-full max-w-7xl items-center gap-10 lg:grid-cols-[1.1fr_0.9fr] xl:gap-16">

          {/* LEFT CONTENT */}

          <div className="order-2 lg:order-1">
            <AccessDeniedHero />

            <div className="mt-9 max-w-sm">
              <ReturnToLoginButton
                onClick={handleReturn}
              />
            </div>
          </div>

          {/* RIGHT TERMINAL */}

          <div className="order-1 mx-auto w-full max-w-lg lg:order-2">
            <SecurityTerminalPanel />
          </div>

        </div>

      </section>

      {/* BOTTOM FOOTER */}

      <SecurityFooter />

    </main>
  );
};

export default ProtectedRoute;
