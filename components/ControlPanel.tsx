'use client';

import React from 'react';
import { MailPlus, Play, Square, RotateCcw, ChevronDown } from 'lucide-react';
import {
  MAX_BATCH_QUANTITY,
  MIN_BATCH_QUANTITY,
  clampBatchQuantity,
  type NamingPattern,
} from '@/lib/email-engine';
import type { JobPhase } from './ProgressPanel';

export interface RegistrationConfig {
  service: string;
  domain: string;
  pattern: NamingPattern;
  prefix: string;
  quantity: number;
}

export interface AdvancedOptions {
  savePasswords: boolean;
  autoExport: boolean;
}

interface ControlPanelProps {
  config: RegistrationConfig;
  onChangeConfig: (next: RegistrationConfig) => void;
  jobPhase: JobPhase;
  onStart: () => void;
  onStop: () => void;
  onReset: () => void;
}

const SERVICE_OPTIONS = [
  { label: 'Gmail', defaultDomain: 'gmail.com' },
  { label: 'Outlook', defaultDomain: 'outlook.com' },
  { label: 'Yahoo Mail', defaultDomain: 'yahoo.com' },
  { label: 'ProtonMail', defaultDomain: 'proton.me' },
  { label: 'อีเมลส่วนตัว', defaultDomain: 'company-ops.io' },
];

export default function ControlPanel({
  config,
  onChangeConfig,
  jobPhase,
  onStart,
  onStop,
  onReset,
}: ControlPanelProps) {
  const isRunning = jobPhase === 'running';
  const safeQuantity = clampBatchQuantity(config.quantity);

  const handleServiceChange = (serviceLabel: string) => {
    const matched = SERVICE_OPTIONS.find((s) => s.label === serviceLabel);
    onChangeConfig({
      ...config,
      service: serviceLabel,
      domain: matched ? matched.defaultDomain : config.domain,
    });
  };

  const adjustQuantity = (delta: number) => {
    const nextQty = clampBatchQuantity(safeQuantity + delta);
    onChangeConfig({ ...config, quantity: nextQty });
  };

  return (
    <section
      aria-label="กล่องสร้างอีเมลใหม่"
      className="rounded-xl bg-white border border-slate-200 shadow-[0_2px_10px_rgba(0,0,0,0.03)] p-4 sm:p-5"
    >
      <div className="flex items-center gap-2 mb-3.5">
        <MailPlus className="w-4 h-4 text-[#0d6efd] shrink-0" />
        <h2 className="text-sm sm:text-base font-bold text-[#212529] truncate">
          ตั้งค่าสร้างอีเมลใหม่
        </h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div>
          <label htmlFor="target-service" className="block text-xs font-semibold text-[#495057] mb-1">
            เลือกผู้ให้บริการอีเมล
          </label>
          <div className="relative">
            <select
              id="target-service"
              value={config.service}
              disabled={isRunning}
              onChange={(e) => handleServiceChange(e.target.value)}
              className="w-full min-h-[42px] appearance-none pl-3 pr-9 py-1.5 rounded-lg bg-white border border-[#ced4da] text-sm text-[#212529] truncate focus:outline-none focus:border-[#0d6efd] focus:ring-2 focus:ring-[#0d6efd]/15 disabled:opacity-60"
            >
              {SERVICE_OPTIONS.map((opt) => (
                <option key={opt.label} value={opt.label}>
                  {opt.label}
                </option>
              ))}
            </select>
            <ChevronDown className="w-4 h-4 text-slate-500 pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2" />
          </div>
        </div>

        <div>
          <label htmlFor="email-domain" className="block text-xs font-semibold text-[#495057] mb-1">
            ชื่อต่อท้ายอีเมล (@...)
          </label>
          <input
            id="email-domain"
            type="text"
            value={config.domain}
            disabled={isRunning}
            onChange={(e) => onChangeConfig({ ...config, domain: e.target.value })}
            placeholder="gmail.com"
            className="w-full min-h-[42px] px-3 py-1.5 rounded-lg bg-white border border-[#ced4da] text-sm text-[#212529] placeholder:text-slate-400 focus:outline-none focus:border-[#0d6efd] focus:ring-2 focus:ring-[#0d6efd]/15 disabled:opacity-60"
          />
        </div>

        <div>
          <label htmlFor="naming-pattern" className="block text-xs font-semibold text-[#495057] mb-1">
            รูปแบบการตั้งชื่อ
          </label>
          <div className="relative">
            <select
              id="naming-pattern"
              value={config.pattern}
              disabled={isRunning}
              onChange={(e) =>
                onChangeConfig({ ...config, pattern: e.target.value as NamingPattern })
              }
              className="w-full min-h-[42px] appearance-none pl-3 pr-9 py-1.5 rounded-lg bg-white border border-[#ced4da] text-sm text-[#212529] truncate focus:outline-none focus:border-[#0d6efd] focus:ring-2 focus:ring-[#0d6efd]/15 disabled:opacity-60"
            >
              <option value="fullname">ชื่อ-นามสกุล อ่านง่าย</option>
              <option value="word_num">คำสั้นๆ คู่ตัวเลข</option>
              <option value="random">สุ่มชื่ออัตโนมัติ</option>
              <option value="sequential">เรียงลำดับตัวเลข (0001...)</option>
            </select>
            <ChevronDown className="w-4 h-4 text-slate-500 pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2" />
          </div>
        </div>

        <div>
          <label htmlFor="name-prefix" className="block text-xs font-semibold text-[#495057] mb-1">
            คำขึ้นต้นที่อยากได้ (ถ้ามี)
          </label>
          <input
            id="name-prefix"
            type="text"
            value={config.prefix}
            disabled={isRunning}
            onChange={(e) => onChangeConfig({ ...config, prefix: e.target.value })}
            placeholder="เช่น home หรือ mymail"
            className="w-full min-h-[42px] px-3 py-1.5 rounded-lg bg-white border border-[#ced4da] text-sm text-[#212529] placeholder:text-slate-400 focus:outline-none focus:border-[#0d6efd] focus:ring-2 focus:ring-[#0d6efd]/15 disabled:opacity-60"
          />
        </div>
      </div>

      <div className="mt-3 pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div className="w-full sm:w-64">
          <label htmlFor="qty-input" className="block text-xs font-semibold text-[#495057] mb-1">
            จำนวนอีเมลที่ต้องการ (สูงสุด {MAX_BATCH_QUANTITY} ต่อครั้ง)
          </label>
          <div className="flex items-center gap-1.5 bg-slate-50 border border-[#ced4da] rounded-lg p-1">
            <button
              type="button"
              aria-label="ลดจำนวน 1"
              disabled={isRunning || safeQuantity <= MIN_BATCH_QUANTITY}
              onClick={() => adjustQuantity(-1)}
              className="min-h-[36px] min-w-[44px] rounded-md bg-[#0d6efd] hover:bg-[#0b5ed7] text-white font-semibold text-sm transition-colors disabled:opacity-40"
            >
              -1
            </button>
            <input
              id="qty-input"
              type="number"
              min={MIN_BATCH_QUANTITY}
              max={MAX_BATCH_QUANTITY}
              disabled={isRunning}
              value={safeQuantity}
              onChange={(e) =>
                onChangeConfig({
                  ...config,
                  quantity: clampBatchQuantity(Number(e.target.value) || MIN_BATCH_QUANTITY),
                })
              }
              className="w-full text-center bg-transparent text-[#212529] font-mono tabular-nums font-bold text-base focus:outline-none"
            />
            <button
              type="button"
              aria-label="เพิ่มจำนวน 1"
              disabled={isRunning || safeQuantity >= MAX_BATCH_QUANTITY}
              onClick={() => adjustQuantity(1)}
              className="min-h-[36px] min-w-[44px] rounded-md bg-[#0d6efd] hover:bg-[#0b5ed7] text-white font-semibold text-sm transition-colors disabled:opacity-40"
            >
              +1
            </button>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 sm:w-auto sm:min-w-[300px]">
          <button
            type="button"
            onClick={onStart}
            disabled={isRunning}
            className="min-h-[42px] px-4 py-2 rounded-lg bg-[#198754] hover:bg-[#157347] disabled:opacity-45 disabled:cursor-not-allowed text-white text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <Play className="w-4 h-4 shrink-0" />
            <span>เริ่มสร้าง</span>
          </button>

          <button
            type="button"
            onClick={onStop}
            disabled={!isRunning}
            className="min-h-[42px] px-4 py-2 rounded-lg bg-[#dc3545] hover:bg-[#bb2d3b] disabled:opacity-45 disabled:cursor-not-allowed text-white text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <Square className="w-4 h-4 shrink-0" />
            <span>หยุด</span>
          </button>

          <button
            type="button"
            onClick={onReset}
            disabled={isRunning}
            className="min-h-[42px] px-4 py-2 rounded-lg border border-[#0d6efd] text-[#0d6efd] hover:bg-[#e7f1ff] disabled:opacity-45 text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4 shrink-0" />
            <span>ล้างค่า</span>
          </button>
        </div>
      </div>
    </section>
  );
}
