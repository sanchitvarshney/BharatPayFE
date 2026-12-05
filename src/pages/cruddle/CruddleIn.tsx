import React, { useCallback, useEffect, useRef, useState } from "react";
import { IconButton, InputAdornment, LinearProgress, TextField, Tooltip, Typography } from "@mui/material";
import QrCodeScannerIcon from "@mui/icons-material/QrCodeScanner";
import MoveToInboxIcon from "@mui/icons-material/MoveToInbox";
import CheckRoundedIcon from "@mui/icons-material/CheckRounded";
import PriorityHighRoundedIcon from "@mui/icons-material/PriorityHighRounded";
import TouchAppOutlinedIcon from "@mui/icons-material/TouchAppOutlined";
import CloseIcon from "@mui/icons-material/Close";
import VolumeUpOutlinedIcon from "@mui/icons-material/VolumeUpOutlined";
import VolumeOffOutlinedIcon from "@mui/icons-material/VolumeOffOutlined";
import dayjs from "dayjs";
import axiosInstance from "@/api/axiosInstance";

type ScanResult = { serial: string; ok: boolean; message: string; time: string };

const SCAN_KEY_GAP = 50;
const SCAN_IDLE_SUBMIT = 250;
const MIN_SERIAL_LENGTH = 4;

const messageOf = (m: any) => (typeof m === "object" ? m?.msg : m);

const beep = (ok: boolean) => {
  try {
    const Ctx = window.AudioContext || (window as any).webkitAudioContext;
    const ctx = new Ctx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = ok ? 880 : 220;
    gain.gain.value = 0.15;
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + (ok ? 0.12 : 0.35));
    osc.onended = () => ctx.close();
  } catch {
    /* audio not available */
  }
};

const CruddleIn: React.FC = () => {
  const inputRef = useRef<HTMLInputElement>(null);
  const lastKeyAt = useRef(0);
  const burstFast = useRef(true);
  const idleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const doneSerials = useRef(new Set<string>());

  const [serial, setSerial] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ScanResult | null>(null);
  const [sound, setSound] = useState(true);
  const [focused, setFocused] = useState(true);

  const focusInput = () => setTimeout(() => inputRef.current?.focus(), 0);

  const finish = useCallback(
    (value: string, ok: boolean, message: string) => {
      setResult({ serial: value, ok, message, time: dayjs().format("hh:mm:ss A") });
      if (ok) doneSerials.current.add(value);
      if (sound) beep(ok);
      setSerial("");
      focusInput();
    },
    [sound]
  );

  const submit = useCallback(
    async (raw: string) => {
      const value = raw.trim();
      if (idleTimer.current) clearTimeout(idleTimer.current);
      if (!value || loading) return;
      if (value.length < MIN_SERIAL_LENGTH) return finish(value, false, "Serial number is too short");
      if (doneSerials.current.has(value)) return finish(value, false, "Already cruddled in");

      setLoading(true);
      try {
        const { data } = await axiosInstance.post("/swipeMachine/cruddle-in", { serial: value });
        if (data?.success) finish(value, true, messageOf(data?.message) || "Cruddled in successfully");
        else finish(value, false, messageOf(data?.message) || "Cruddle in failed");
      } catch (error: any) {
        finish(value, false, messageOf(error?.response?.data?.message) || error?.message || "Something went wrong");
      } finally {
        setLoading(false);
      }
    },
    [loading, finish]
  );

  // Track key timing: a fast burst that stops without Enter is still submitted as a scan
  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      submit(serial);
      return;
    }
    const now = Date.now();
    if (serial.length === 0) burstFast.current = true;
    else if (now - lastKeyAt.current > SCAN_KEY_GAP) burstFast.current = false;
    lastKeyAt.current = now;
  };

  useEffect(() => {
    if (idleTimer.current) clearTimeout(idleTimer.current);
    if (serial.trim().length >= MIN_SERIAL_LENGTH && burstFast.current) {
      idleTimer.current = setTimeout(() => submit(serial), SCAN_IDLE_SUBMIT);
    }
    return () => {
      if (idleTimer.current) clearTimeout(idleTimer.current);
    };
  }, [serial, submit]);

  useEffect(() => {
    const onFocus = () => inputRef.current?.focus();
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, []);

  const paused = !focused && !loading;
  const state = loading
    ? { label: "Processing", dot: "bg-cyan-500 animate-pulse", text: "text-cyan-700", bg: "bg-cyan-50 border-cyan-200" }
    : paused
      ? { label: "Paused", dot: "bg-amber-500", text: "text-amber-700", bg: "bg-amber-50 border-amber-200" }
      : { label: "Ready", dot: "bg-green-500 animate-pulse", text: "text-green-700", bg: "bg-green-50 border-green-200" };

  return (
    <div className="h-[calc(100vh-50px)] bg-neutral-50 overflow-y-auto">
      <div className="mx-auto w-full  max-w-[640px] px-[16px] pt-[8vh] pb-[24px] flex flex-col gap-[16px]">
        {/* Title */}
        <div className="flex items-center justify-between gap-[12px]">
          <div className="flex items-center gap-[12px]">
            <div className="h-[44px] w-[44px] rounded-lg bg-cyan-600 text-white flex items-center justify-center shadow-sm">
              <MoveToInboxIcon />
            </div>
            <div>
              <Typography component="h1" fontSize={20} fontWeight={600} className="text-slate-800 leading-tight">
                Cruddle In
              </Typography>
              <Typography fontSize={13} className="text-slate-500">
                Scan a swipe machine to record it as IN
              </Typography>
            </div>
          </div>
          <div className="flex items-center gap-[6px]">
            <span className={`inline-flex items-center gap-[6px] rounded-full border px-[10px] py-[3px] text-[12px] font-[600] ${state.bg} ${state.text}`}>
              <span className={`h-[8px] w-[8px] rounded-full ${state.dot}`} />
              {state.label}
            </span>
            <Tooltip title={sound ? "Mute scan sounds" : "Turn on scan sounds"}>
              <IconButton size="small" onClick={() => (setSound((s) => !s), focusInput())}>
                {sound ? <VolumeUpOutlinedIcon fontSize="small" /> : <VolumeOffOutlinedIcon fontSize="small" />}
              </IconButton>
            </Tooltip>
          </div>
        </div>

        {/* Scan card */}
        <div className={`rounded-xl border bg-white shadow-sm transition-colors ${paused ? "border-amber-300" : "border-neutral-200"}`}>
          <div className="p-[20px] pb-[16px]">
            <TextField
              inputRef={inputRef}
              fullWidth
              autoFocus
              autoComplete="off"
              label="Serial Number"
              placeholder="Waiting for scan…"
              value={serial}
              disabled={loading}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              onChange={(e) => setSerial(e.target.value.toUpperCase())}
              onKeyDown={onKeyDown}
              inputProps={{ spellCheck: false }}
              sx={{
                "& .MuiInputBase-input": { fontFamily: "monospace", fontSize: 22, fontWeight: 600, letterSpacing: 1.5, py: 2 },
                "& .MuiInputBase-input::placeholder": { fontFamily: "inherit", fontSize: 16, fontWeight: 400, letterSpacing: 0, opacity: 0.55 },
              }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <QrCodeScannerIcon className="text-cyan-700" />
                  </InputAdornment>
                ),
                endAdornment: serial ? (
                  <InputAdornment position="end">
                    <IconButton size="small" aria-label="Clear serial" onClick={() => (setSerial(""), focusInput())}>
                      <CloseIcon fontSize="small" />
                    </IconButton>
                  </InputAdornment>
                ) : undefined,
              }}
            />
            {loading && <LinearProgress sx={{ mt: "-2px", borderRadius: 1 }} />}

            <div className="mt-[10px] flex flex-wrap items-center gap-x-[14px] gap-y-[4px] text-[12px] text-slate-500">
              <span>Submits automatically after a scan</span>
              <span className="text-slate-300">•</span>
              <span>
                Typing? press <kbd className="px-[6px] py-[1px] rounded border border-neutral-300 bg-neutral-50 font-sans text-[11px] text-slate-600">Enter</kbd>
              </span>
            </div>
          </div>

          {paused && (
            <button
              type="button"
              onClick={focusInput}
              className="w-full flex items-center justify-center gap-[8px] border-t border-amber-200 bg-amber-50 px-[16px] py-[10px] text-[13px] font-[600] text-amber-800 hover:bg-amber-100 transition-colors"
            >
              <TouchAppOutlinedIcon fontSize="small" />
              Scanning paused — click here to resume
            </button>
          )}
        </div>

        {/* Last result */}
        {result ? (
          <div
            key={result.time + result.serial}
            className={`rounded-xl border-2 bg-white shadow-sm overflow-hidden animate-in fade-in zoom-in-95 duration-200 ${result.ok ? "border-green-300" : "border-red-300"}`}
          >
            <div className={`flex items-center gap-[14px] px-[20px] py-[16px] ${result.ok ? "bg-green-50" : "bg-red-50"}`}>
              <div className={`h-[44px] w-[44px] shrink-0 rounded-full flex items-center justify-center text-white ${result.ok ? "bg-green-600" : "bg-red-600"}`}>
                {result.ok ? <CheckRoundedIcon /> : <PriorityHighRoundedIcon />}
              </div>
              <div className="min-w-0 flex-1">
                <Typography fontSize={18} fontWeight={700} className={result.ok ? "text-green-800" : "text-red-800"}>
                  {result.ok ? "Cruddled In" : "Not Cruddled In"}
                </Typography>
                <Typography fontSize={12} className="text-slate-500">
                  Last scan · {result.time}
                </Typography>
              </div>
            </div>
            <div className="px-[20px] py-[14px] flex flex-col gap-[6px]">
              <div className="flex items-center gap-[8px]">
                <Typography fontSize={12} className="text-slate-500 w-[56px] shrink-0">
                  Serial
                </Typography>
                <span className="font-mono text-[15px] font-[700] text-slate-800 break-all">{result.serial}</span>
              </div>
              <div className="flex items-start gap-[8px]">
                <Typography fontSize={12} className="text-slate-500 w-[56px] shrink-0 pt-[2px]">
                  Message
                </Typography>
                <Typography fontSize={14} className="text-slate-700">
                  {result.message}
                </Typography>
              </div>
            </div>
          </div>
        ) : (
          <div className="rounded-xl border-2 border-dashed border-neutral-300 bg-white/60 px-[20px] py-[36px] flex flex-col items-center gap-[8px] text-center">
            <QrCodeScannerIcon sx={{ fontSize: 44 }} className="text-slate-300" />
            <Typography fontSize={15} fontWeight={600} className="text-slate-600">
              Ready for the first scan
            </Typography>
            <Typography fontSize={13} className="text-slate-400">
              Point the scanner at the serial barcode on the device.
            </Typography>
          </div>
        )}
      </div>
    </div>
  );
};

export default CruddleIn;
