'use client';

import React, { useState } from 'react';
import { ScrollText, Trash2 } from 'lucide-react';
import type { LogEntry, LogLevel } from '@/lib/email-engine';

interface LogPanelProps {
  logs: LogEntry[];
  onClearLogs: () => void;
  expanded?: boolean;
}

const LEVEL_STYLES: Record<LogLevel, string> = {
  success: 'text-[#198754]',
  error: 'text-[#dc3545]',
  warning: 'text-amber-700',
  info: 'text-[#0d6efd]',
};

const LEVEL_LABELS: Record<'all' | LogLevel, string> = {
  all: 'ทั้งหมด',
  success: 'สำเร็จ',
  info: 'ข้อมูล',
  warning: 'คำเตือน',
  error: 'ผิดพลาด',
};

export default function LogPanel({ logs, onClearLogs, expanded = false }: LogPanelProps) {
  const [levelFilter, setLevelFilter] = useState<'all' | LogLevel>('all');

  const filteredLogs =
    levelFilter === 'all' ? logs : logs.filter((entry) => entry.level === levelFilter);

  return (
    <section
      aria-label="บันทึกการทำงาน"
      className="rounded-xl bg-white border border-slate-200 shadow-[0_2px_10px_rgba(0,0,0,0.03)] p-3.5 sm:p-4"
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 mb-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <ScrollText className="w-4 h-4 text-[#0d6efd] shrink-0" />
          <h2 className="text-sm font-bold text-[#212529] truncate">บันทึกการทำงาน (Log)</h2>
          <span className="text-xs font-mono tabular-nums text-[#6c757d] shrink-0">
            · {filteredLogs.length} รายการ
          </span>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 border border-slate-200 overflow-x-auto max-w-full">
            {(['all', 'success', 'info', 'warning', 'error'] as const).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setLevelFilter(lvl)}
                className={`px-2 py-1 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  levelFilter === lvl
                    ? 'bg-[#0d6efd] text-white shadow-xs'
                    : 'text-[#6c757d] hover:text-[#212529]'
                }`}
              >
                {LEVEL_LABELS[lvl]}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onClearLogs}
            className="min-h-[34px] px-2.5 py-1 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-[#495057] hover:text-[#212529] hover:bg-slate-50 flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>ล้าง Log</span>
          </button>
        </div>
      </div>

      <div
        className={`rounded-lg bg-slate-50 border border-slate-200 p-2.5 font-mono text-xs leading-relaxed overflow-y-auto ${
          expanded ? 'max-h-[420px]' : 'max-h-44'
        }`}
      >
        {filteredLogs.length === 0 ? (
          <div className="py-5 text-center text-[#6c757d] font-sans text-xs">
            ไม่มีบันทึกกิจกรรมในหมวดหมู่นี้
          </div>
        ) : (
          <div className="space-y-1">
            {filteredLogs.map((entry) => (
              <div key={entry.id} className="flex items-center gap-2 min-w-0">
                <span className="text-slate-500 tabular-nums shrink-0">[{entry.time}]</span>
                <span
                  title={entry.message}
                  className={`${LEVEL_STYLES[entry.level]} font-medium truncate min-w-0 flex-1`}
                >
                  {entry.message}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
