'use client';

import React from 'react';
import { CheckCircle2, AlertCircle, Clock, Activity, ArrowRight } from 'lucide-react';

export type JobPhase = 'idle' | 'running' | 'stopped' | 'completed';

interface ProgressPanelProps {
  phase: JobPhase;
  total: number;
  done: number;
  succeeded: number;
  failed: number;
  currentEmail: string;
  onViewEmails?: () => void;
}

export default function ProgressPanel({
  phase,
  total,
  done,
  succeeded,
  failed,
  currentEmail,
  onViewEmails,
}: ProgressPanelProps) {
  const remaining = Math.max(0, total - done);
  const pct = total > 0 ? Math.min(100, Math.round((done / total) * 100)) : 0;

  const statusText =
    phase === 'running'
      ? `กำลังสร้างรายการที่ ${Math.min(done + 1, total)} จาก ${total}: ${currentEmail || 'กำลังเตรียมข้อมูล...'}`
      : phase === 'completed'
        ? `สร้างอีเมลเสร็จแล้ว (${done} จาก ${total} รายการ)`
        : phase === 'stopped'
          ? `หยุดชั่วคราวไว้ที่ ${done} จาก ${total} รายการ`
          : 'เลือกจำนวนแล้วกดปุ่ม "เริ่มสร้าง" ได้เลย';

  return (
    <section
      aria-label="สถานะการทำงาน"
      className="rounded-xl bg-white border border-slate-200 shadow-[0_2px_10px_rgba(0,0,0,0.03)] p-3.5 sm:p-4"
    >
      <div className="flex items-center justify-between gap-3 mb-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <Activity className="w-4 h-4 text-[#0d6efd] shrink-0" />
          <h2 className="text-sm font-bold text-[#212529] truncate">
            ความคืบหน้าล่าสุด
          </h2>
        </div>
        <span
          data-testid="progress-pct"
          className="text-sm sm:text-base font-bold font-mono tabular-nums text-[#0d6efd] shrink-0"
        >
          {pct}%
        </span>
      </div>

      {/* Progress Track */}
      <div className="w-full h-2.5 rounded-full bg-slate-100 border border-slate-200 overflow-hidden">
        <div
          className="h-full origin-left bg-gradient-to-r from-[#0d6efd] to-[#0dcaf0] transition-transform duration-300 ease-out"
          style={{ transform: `scaleX(${pct / 100})` }}
        />
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mt-2 text-xs text-[#6c757d] min-w-0">
        <span title={statusText} className="truncate min-w-0 flex-1">
          {statusText}
        </span>
        {onViewEmails && done > 0 && (
          <button
            type="button"
            onClick={onViewEmails}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#0d6efd] hover:underline shrink-0 self-start sm:self-auto"
          >
            <span>ดูรายการอีเมล</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* 3-stat progress summary */}
      <div className="grid grid-cols-3 gap-2 sm:gap-2.5 mt-3 pt-3 border-t border-slate-200">
        <div className="rounded-lg bg-emerald-50/70 border border-emerald-100 px-2.5 py-2 text-center min-w-0">
          <div
            data-testid="progress-success"
            className="text-base sm:text-lg font-bold font-mono tabular-nums text-[#198754]"
          >
            {succeeded}
          </div>
          <div className="mt-0.5 flex items-center justify-center gap-1 text-[11px] text-[#495057] font-medium truncate">
            <CheckCircle2 className="w-3.5 h-3.5 text-[#198754] shrink-0" />
            <span className="truncate">สำเร็จ</span>
          </div>
        </div>

        <div className="rounded-lg bg-rose-50/70 border border-rose-100 px-2.5 py-2 text-center min-w-0">
          <div
            data-testid="progress-failed"
            className="text-base sm:text-lg font-bold font-mono tabular-nums text-[#dc3545]"
          >
            {failed}
          </div>
          <div className="mt-0.5 flex items-center justify-center gap-1 text-[11px] text-[#495057] font-medium truncate">
            <AlertCircle className="w-3.5 h-3.5 text-[#dc3545] shrink-0" />
            <span className="truncate">ไม่สำเร็จ</span>
          </div>
        </div>

        <div className="rounded-lg bg-amber-50/70 border border-amber-100 px-2.5 py-2 text-center min-w-0">
          <div
            data-testid="progress-pending"
            className="text-base sm:text-lg font-bold font-mono tabular-nums text-amber-700"
          >
            {remaining}
          </div>
          <div className="mt-0.5 flex items-center justify-center gap-1 text-[11px] text-[#495057] font-medium truncate">
            <Clock className="w-3.5 h-3.5 text-amber-700 shrink-0" />
            <span className="truncate">คงเหลือ</span>
          </div>
        </div>
      </div>
    </section>
  );
}
