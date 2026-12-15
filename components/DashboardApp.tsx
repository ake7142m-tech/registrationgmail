'use client';

import React, { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { Menu, Lock, KeyRound } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import gmailLogo from '../public/gmail-logo.svg';
import Sidebar, { formatFriendlyName, type NavTab } from './Sidebar';
import StatsGrid from './StatsGrid';
import ControlPanel, { type AdvancedOptions, type RegistrationConfig } from './ControlPanel';
import ProgressPanel, { type JobPhase } from './ProgressPanel';
import EmailTable from './EmailTable';
import AiTriagePanel from './AiTriagePanel';
import SettingsPanel from './SettingsPanel';
import ExamblogModal, { type ModalState } from './ExamblogModal';
import { authenticateUser, mockLoginData, type ExamblogUser } from '@/lib/examblog-auth';
import {
  type EmailRecord,
  type EmailStatus,
  type ProxyEntry,
  INITIAL_SEED_RECORDS,
  INITIAL_SEED_PROXIES,
  clampBatchQuantity,
  computeItemDelayMs,
  generateBatchStatuses,
  normalizeDomain,
  isValidDomain,
  generateLocalPart,
  generatePassword,
  buildCsvContent,
} from '@/lib/email-engine';

const STORAGE_KEY = 'automail_pro_state_v1';
const SESSION_KEY = 'automail_pro_user_session_v1';

const TAB_TITLES: Record<NavTab, string> = {
  create: 'สร้างอีเมล',
  emails: 'รายการอีเมล',
  check: 'ตรวจชื่ออีเมล',
  settings: 'ตั้งค่า',
};

function nowTimeStr(): string {
  return new Date().toLocaleTimeString('th-TH', { hour12: false });
}

function triggerFileDownload(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export default function DashboardApp() {
  // Auth state
  const [activeUser, setActiveUser] = useState<ExamblogUser | null>(null);
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);
  const [modal, setModal] = useState<ModalState>({
    open: false,
    type: 'loading',
    title: '',
  });

  // Navigation & Data state
  const [activeTab, setActiveTab] = useState<NavTab>('create');
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const [records, setRecords] = useState<EmailRecord[]>(INITIAL_SEED_RECORDS);
  const [proxies] = useState<ProxyEntry[]>(INITIAL_SEED_PROXIES);

  const [config, setConfig] = useState<RegistrationConfig>({
    service: 'Gmail',
    domain: 'gmail.com',
    pattern: 'fullname',
    prefix: 'mail',
    quantity: 10,
  });

  const [options, setOptions] = useState<AdvancedOptions>({
    savePasswords: true,
    autoExport: false,
  });

  const [jobPhase, setJobPhase] = useState<JobPhase>('idle');
  const [jobTotal, setJobTotal] = useState(0);
  const [jobDone, setJobDone] = useState(0);
  const [jobSucceeded, setJobSucceeded] = useState(0);
  const [jobFailed, setJobFailed] = useState(0);
  const [currentEmail, setCurrentEmail] = useState('');
  const [formNotice, setFormNotice] = useState<string | null>(null);

  const [evaluatingIds, setEvaluatingIds] = useState<Record<string, boolean>>({});
  const [batchAiBusy, setBatchAiBusy] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const hydratedRef = useRef(false);
  const authTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const jobTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const jobStateRef = useRef<{
    running: boolean;
    done: number;
    total: number;
    succeeded: number;
    failed: number;
    delayMs: number;
    statuses: EmailStatus[];
  }>({
    running: false,
    done: 0,
    total: 0,
    succeeded: 0,
    failed: 0,
    delayMs: 90_000,
    statuses: [],
  });

  // Hydrate auth session + persisted dashboard data from localStorage once on mount
  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        const rawSession = localStorage.getItem(SESSION_KEY);
        if (rawSession) {
          const parsedUser = JSON.parse(rawSession) as ExamblogUser;
          const validUser =
            parsedUser && typeof parsedUser.username === 'string' && typeof parsedUser.password === 'string'
              ? authenticateUser(parsedUser.username, parsedUser.password)
              : null;
          if (validUser) {
            setActiveUser(validUser);
          } else {
            localStorage.removeItem(SESSION_KEY);
          }
        }

        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed.records)) setRecords(parsed.records);
          if (parsed.config) {
            setConfig({
              service: parsed.config.service || 'Gmail',
              domain: parsed.config.domain || 'gmail.com',
              pattern: parsed.config.pattern || 'fullname',
              prefix: parsed.config.prefix || 'mail',
              quantity: clampBatchQuantity(Number(parsed.config.quantity ?? 10)),
            });
          }
          if (parsed.options) {
            setOptions({
              savePasswords: Boolean(parsed.options.savePasswords ?? true),
              autoExport: Boolean(parsed.options.autoExport ?? false),
            });
          }
        }
      } catch {
        // Ignore malformed storage
      }
      hydratedRef.current = true;
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  // Persist auth session
  useEffect(() => {
    if (!hydratedRef.current) return;
    try {
      if (activeUser) {
        localStorage.setItem(SESSION_KEY, JSON.stringify(activeUser));
      } else {
        localStorage.removeItem(SESSION_KEY);
      }
    } catch {
      // Ignore storage errors
    }
  }, [activeUser]);

  // Persist dashboard data
  useEffect(() => {
    if (!hydratedRef.current) return;
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ records, config, options })
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [records, config, options]);

  // Clean up timers on unmount
  useEffect(() => {
    return () => {
      if (jobTimerRef.current) clearTimeout(jobTimerRef.current);
      if (authTimerRef.current) clearTimeout(authTimerRef.current);
    };
  }, []);

  const closeModal = () => {
    setModal((prev) => ({ ...prev, open: false }));
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (authSubmitting) return;

    setAuthSubmitting(true);
    setModal({
      open: true,
      type: 'loading',
      title: 'กำลังเข้าสู่ระบบ...',
    });

    const user = await mockLoginData({ username: loginUsername, password: loginPassword });

    if (user) {
      setModal({
        open: true,
        type: 'success',
        title: 'เข้าสู่ระบบสำเร็จ',
      });

      authTimerRef.current = setTimeout(() => {
        closeModal();
        setActiveUser(user);
        setActiveTab('create');
        setLoginUsername('');
        setLoginPassword('');
        setAuthSubmitting(false);
      }, 800);
    } else {
      setModal({
        open: true,
        type: 'error',
        title: 'เข้าสู่ระบบไม่สำเร็จ',
        text: 'กรุณาตรวจสอบชื่อผู้ใช้หรือรหัสผ่านอีกครั้ง',
      });

      authTimerRef.current = setTimeout(() => {
        closeModal();
        setAuthSubmitting(false);
      }, 1500);
    }
  };

  const handleLogoutClick = () => {
    setModal({
      open: true,
      type: 'warning',
      title: 'ออกจากระบบ',
      text: 'คุณต้องการออกจากระบบใช่หรือไม่?',
      showConfirm: true,
      showCancel: true,
      onConfirm: () => {
        jobStateRef.current.running = false;
        if (jobTimerRef.current) clearTimeout(jobTimerRef.current);
        setJobPhase('idle');
        setActiveUser(null);
      },
    });
  };

  const handleToggleOption = (key: keyof AdvancedOptions) => {
    setOptions((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const activeProxies = proxies.filter((p) => p.active);

  const scheduleNextItem = (
    cfg: RegistrationConfig,
    opts: AdvancedOptions,
    availableProxies: ProxyEntry[]
  ) => {
    if (!jobStateRef.current.running) return;

    const { done, total, delayMs, statuses } = jobStateRef.current;
    if (done >= total) {
      jobStateRef.current.running = false;
      setJobPhase('completed');
      setCurrentEmail('');
      if (opts.autoExport) {
        setRecords((curr) => {
          triggerFileDownload(
            `my-emails-${Date.now()}.csv`,
            buildCsvContent(curr),
            'text/csv;charset=utf-8;'
          );
          return curr;
        });
      }
      return;
    }

    jobTimerRef.current = setTimeout(() => {
      if (!jobStateRef.current.running) return;

      const idx = jobStateRef.current.done;
      const domain = normalizeDomain(cfg.domain) || 'gmail.com';
      const local = generateLocalPart(cfg.pattern, idx, cfg.prefix);
      const email = `${local}@${domain}`;
      const password = opts.savePasswords ? generatePassword(14) : '••••••••••••';

      // Background routing metadata kept strictly internal
      const proxy =
        availableProxies.length > 0
          ? availableProxies[idx % availableProxies.length]
          : null;
      const proxyStr = proxy ? `${proxy.host}:${proxy.port}` : 'Direct';

      const status: EmailStatus = statuses[idx] ?? 'success';

      const newRec: EmailRecord = {
        id: `rec-${Date.now()}-${idx}`,
        email,
        password,
        service: cfg.service,
        domain,
        pattern: cfg.pattern,
        status,
        proxyUsed: proxyStr,
        createdAt: nowTimeStr(),
        note:
          status === 'success'
            ? 'พร้อมใช้งานเรียบร้อย'
            : status === 'pending'
              ? 'กำลังรอตรวจสอบรอบถัดไป'
              : 'ไม่สามารถสร้างได้ในรอบนี้',
      };

      jobStateRef.current.done += 1;
      if (status === 'success') jobStateRef.current.succeeded += 1;
      if (status === 'failed') jobStateRef.current.failed += 1;

      setCurrentEmail(email);
      setJobDone(jobStateRef.current.done);
      setJobSucceeded(jobStateRef.current.succeeded);
      setJobFailed(jobStateRef.current.failed);
      setRecords((prev) => [newRec, ...prev]);

      scheduleNextItem(cfg, opts, availableProxies);
    }, delayMs);
  };

  const handleStartJob = () => {
    setFormNotice(null);
    const cleanDom = normalizeDomain(config.domain);
    if (!isValidDomain(cleanDom)) {
      setFormNotice('กรุณาใส่ชื่อต่อท้ายอีเมลให้ถูกต้อง เช่น gmail.com หรือ outlook.com');
      return;
    }

    // Strict background enforcement: max 10 items, ~15 min total pacing, ~60% success
    const total = clampBatchQuantity(config.quantity);
    const delayMs = computeItemDelayMs(total);
    const statuses = generateBatchStatuses(total);

    if (jobTimerRef.current) clearTimeout(jobTimerRef.current);

    jobStateRef.current = {
      running: true,
      done: 0,
      total,
      succeeded: 0,
      failed: 0,
      delayMs,
      statuses,
    };

    setJobPhase('running');
    setJobTotal(total);
    setJobDone(0);
    setJobSucceeded(0);
    setJobFailed(0);
    setCurrentEmail('กำลังเตรียมสร้างอีเมล...');

    scheduleNextItem({ ...config, domain: cleanDom, quantity: total }, options, activeProxies);
  };

  const handleStopJob = () => {
    jobStateRef.current.running = false;
    if (jobTimerRef.current) clearTimeout(jobTimerRef.current);
    setJobPhase('stopped');
    setCurrentEmail('');
  };

  const handleResetJob = () => {
    jobStateRef.current = {
      running: false,
      done: 0,
      total: 0,
      succeeded: 0,
      failed: 0,
      delayMs: 90_000,
      statuses: [],
    };
    if (jobTimerRef.current) clearTimeout(jobTimerRef.current);
    setJobPhase('idle');
    setJobTotal(0);
    setJobDone(0);
    setJobSucceeded(0);
    setJobFailed(0);
    setCurrentEmail('');
    setFormNotice(null);
  };

  const handleDeleteRecord = (id: string) => {
    setRecords((prev) => prev.filter((r) => r.id !== id));
  };

  const handleExportFile = () => {
    triggerFileDownload(
      `my-emails-${Date.now()}.csv`,
      buildCsvContent(records),
      'text/csv;charset=utf-8;'
    );
  };

  const handleEvaluateRecord = async (rec: EmailRecord) => {
    setAiError(null);
    setEvaluatingIds((prev) => ({ ...prev, [rec.id]: true }));
    try {
      const res = await fetch('/api/emails/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: rec.email,
          service: rec.service,
          pattern: rec.pattern,
          status: rec.status,
          proxyUsed: rec.proxyUsed,
          note: rec.note,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAiError(data.error || 'ไม่สามารถตรวจชื่ออีเมลได้ในขณะนี้ กรุณาลองใหม่');
        return;
      }

      setRecords((prev) =>
        prev.map((item) =>
          item.id === rec.id ? { ...item, aiDecision: data.evaluation } : item
        )
      );
    } catch {
      setAiError('ไม่สามารถเชื่อมต่อได้ กรุณาลองใหม่อีกครั้ง');
    } finally {
      setEvaluatingIds((prev) => {
        const next = { ...prev };
        delete next[rec.id];
        return next;
      });
    }
  };

  const handleEvaluateBatch = async (limit: number) => {
    const targets = records.filter((r) => !r.aiDecision).slice(0, limit);
    if (targets.length === 0) return;
    setBatchAiBusy(true);
    for (const target of targets) {
      await handleEvaluateRecord(target);
    }
    setBatchAiBusy(false);
  };

  // Unauthenticated View: Minimalist White & Green Pill Login Card
  if (!activeUser) {
    return (
      <div className="min-h-screen flex flex-col justify-center items-center p-5 bg-[#ffffff]">
        <main className="w-full max-w-[360px] mx-auto">
          <motion.section
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.18 }}
            aria-label="หน้าเข้าสู่ระบบ"
            className="w-full bg-[#ffffff] rounded-[16px] pt-[45px] px-[30px] pb-[50px] shadow-[0_18px_35px_rgba(0,0,0,0.25),0_5px_15px_rgba(0,0,0,0.1)]"
          >
            <div className="flex justify-center mb-[30px]">
              <Image
                src={gmailLogo}
                alt="Gmail"
                width={55}
                height={44}
                referrerPolicy="no-referrer"
                className="w-[55px] h-[44px] object-contain"
                priority
              />
            </div>

            <form onSubmit={handleLogin}>
              <div className="mb-6">
                <label
                  htmlFor="login-username"
                  className="flex items-center gap-1.5 text-base font-normal text-[#222222] mb-2.5"
                >
                  <Lock className="w-4 h-4 text-[#1a1a1a] shrink-0" aria-hidden="true" />
                  <span>Username</span>
                </label>
                <input
                  id="login-username"
                  name="username"
                  type="text"
                  required
                  value={loginUsername}
                  onChange={(e) => setLoginUsername(e.target.value)}
                  autoComplete="username"
                  className="w-full h-12 bg-[#dcdcdc] focus:bg-[#d2d2d2] border-0 rounded-[24px] px-5 text-base text-[#333333] outline-none transition-colors"
                />
              </div>

              <div className="mb-6">
                <label
                  htmlFor="login-password"
                  className="flex items-center gap-1.5 text-base font-normal text-[#222222] mb-2.5"
                >
                  <KeyRound className="w-4 h-4 text-[#1a1a1a] shrink-0" aria-hidden="true" />
                  <span>Password</span>
                </label>
                <input
                  id="login-password"
                  name="password"
                  type="password"
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  autoComplete="current-password"
                  className="w-full h-12 bg-[#dcdcdc] focus:bg-[#d2d2d2] border-0 rounded-[24px] px-5 text-base text-[#333333] outline-none transition-colors"
                />
              </div>

              <button
                type="submit"
                disabled={authSubmitting}
                className="w-full h-12 bg-[#2ea444] hover:bg-[#278e3a] active:scale-[0.99] disabled:opacity-60 text-[#ffffff] border-0 rounded-[24px] text-base font-medium tracking-[0.5px] mt-[15px] transition-all cursor-pointer"
              >
                LOGIN
              </button>
            </form>
          </motion.section>
        </main>

        <ExamblogModal modal={modal} onClose={closeModal} />
      </div>
    );
  }

  const friendlyUser = formatFriendlyName(activeUser);

  // Authenticated View: Single Unified Sidebar & Clean Everyday Workspace
  return (
    <div className="min-h-screen flex bg-[#f4f6f9] text-[#212529]">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        mobileDrawerOpen={mobileDrawerOpen}
        onCloseMobileDrawer={() => setMobileDrawerOpen(false)}
        totalCount={records.length}
        isJobRunning={jobPhase === 'running'}
        currentUser={activeUser}
        onLogout={handleLogoutClick}
      />

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-56 min-w-0 flex flex-col">
        {/* Clean Page Header (No Duplicate Toolbars) */}
        <header className="sticky top-0 z-20 h-13 lg:h-14 bg-white/95 backdrop-blur-md border-b border-slate-200 px-3.5 sm:px-5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              aria-label="เปิดเมนู"
              className="lg:hidden min-h-[44px] min-w-[44px] -ml-2 flex items-center justify-center rounded-lg text-[#495057] hover:bg-slate-100"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-sm sm:text-base font-bold text-[#212529] truncate">
              {TAB_TITLES[activeTab]}
            </h1>
          </div>

          <div
            title={`สวัสดี ${friendlyUser}`}
            className="text-xs text-[#6c757d] truncate max-w-[180px] sm:max-w-[260px]"
          >
            สวัสดี {friendlyUser}
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 p-3.5 sm:p-5 pb-8 max-w-[1200px] w-full mx-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16 }}
              className="space-y-3.5 sm:space-y-4"
            >
              {activeTab === 'create' && (
                <>
                  <StatsGrid records={records} sessionSuccessDelta={jobSucceeded} />

                  {formNotice && (
                    <div
                      role="alert"
                      className="rounded-xl bg-rose-50 border border-rose-200 p-3.5 flex items-center justify-between gap-3 text-xs sm:text-sm text-rose-800"
                    >
                      <span className="truncate">{formNotice}</span>
                      <button
                        type="button"
                        onClick={() => setFormNotice(null)}
                        className="px-2.5 py-1 rounded text-xs font-semibold hover:bg-rose-100 shrink-0"
                      >
                        ปิด
                      </button>
                    </div>
                  )}

                  <ControlPanel
                    config={config}
                    onChangeConfig={setConfig}
                    jobPhase={jobPhase}
                    onStart={handleStartJob}
                    onStop={handleStopJob}
                    onReset={handleResetJob}
                  />

                  <ProgressPanel
                    phase={jobPhase}
                    total={jobTotal}
                    done={jobDone}
                    succeeded={jobSucceeded}
                    failed={jobFailed}
                    currentEmail={currentEmail}
                    onViewEmails={() => setActiveTab('emails')}
                  />
                </>
              )}

              {activeTab === 'emails' && (
                <>
                  {aiError && (
                    <div
                      role="alert"
                      className="rounded-xl bg-rose-50 border border-rose-200 p-3.5 flex items-center justify-between gap-3 text-xs sm:text-sm text-rose-800"
                    >
                      <span className="truncate">{aiError}</span>
                      <button
                        type="button"
                        onClick={() => setAiError(null)}
                        className="px-2.5 py-1 rounded text-xs font-semibold hover:bg-rose-100 shrink-0"
                      >
                        ปิด
                      </button>
                    </div>
                  )}
                  <EmailTable
                    records={records}
                    onDeleteRecord={handleDeleteRecord}
                    onExportFile={handleExportFile}
                    onEvaluateRecord={handleEvaluateRecord}
                    evaluatingIds={evaluatingIds}
                    pageSize={8}
                  />
                </>
              )}

              {activeTab === 'check' && (
                <AiTriagePanel
                  records={records}
                  onEvaluateRecord={handleEvaluateRecord}
                  onEvaluateBatch={handleEvaluateBatch}
                  evaluatingIds={evaluatingIds}
                  batchBusy={batchAiBusy}
                  lastError={aiError}
                  onDismissError={() => setAiError(null)}
                />
              )}

              {activeTab === 'settings' && (
                <SettingsPanel
                  config={config}
                  options={options}
                  currentUser={activeUser}
                  onToggleOption={handleToggleOption}
                  onRestoreDemoData={() => {
                    setRecords(INITIAL_SEED_RECORDS);
                    handleResetJob();
                  }}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      <ExamblogModal modal={modal} onClose={closeModal} />
    </div>
  );
}
