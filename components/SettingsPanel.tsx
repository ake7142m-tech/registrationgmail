'use client';

import React from 'react';
import { Settings, RotateCcw } from 'lucide-react';
import type { AdvancedOptions, RegistrationConfig } from './ControlPanel';
import type { ExamblogUser } from '@/lib/examblog-auth';
import { formatFriendlyName } from './Sidebar';

interface SettingsPanelProps {
  config: RegistrationConfig;
  options: AdvancedOptions;
  currentUser: ExamblogUser;
  onToggleOption: (key: keyof AdvancedOptions) => void;
  onRestoreDemoData: () => void;
}

export default function SettingsPanel({
  config,
  options,
  currentUser,
  onToggleOption,
  onRestoreDemoData,
}: SettingsPanelProps) {
  const friendlyName = formatFriendlyName(currentUser);

  return (
    <section aria-label="การตั้งค่า" className="space-y-3.5">
      <div className="rounded-xl bg-white border border-slate-200 shadow-[0_2px_10px_rgba(0,0,0,0.03)] p-3.5 sm:p-4 space-y-3.5">
        <div className="flex items-center gap-2 min-w-0">
          <Settings className="w-4 h-4 text-[#0d6efd] shrink-0" />
          <h2 className="text-sm font-bold text-[#212529] truncate">ตั้งค่าการใช้งานทั่วไป</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
          <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 min-w-0">
            <div className="text-[#6c757d] truncate">ผู้ใช้งาน</div>
            <div title={friendlyName} className="text-[13px] font-bold text-[#212529] mt-0.5 truncate">
              {friendlyName}
            </div>
          </div>
          <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 min-w-0">
            <div className="text-[#6c757d] truncate">ผู้ให้บริการที่เลือก</div>
            <div title={config.service} className="text-[13px] font-bold text-[#212529] mt-0.5 truncate">
              {config.service}
            </div>
          </div>
          <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 min-w-0">
            <div className="text-[#6c757d] truncate">ชื่อต่อท้ายอีเมล</div>
            <div
              title={`@${config.domain}`}
              className="text-[13px] font-bold text-[#212529] mt-0.5 font-mono truncate"
            >
              @{config.domain}
            </div>
          </div>
        </div>

        <div className="pt-1.5 border-t border-slate-200 divide-y divide-slate-100">
          {(
            [
              ['savePasswords', 'เก็บรหัสผ่านไว้ให้ดูย้อนหลัง'],
              ['autoExport', 'ดาวน์โหลดเก็บไว้ในเครื่องอัตโนมัติเมื่อทำเสร็จ'],
            ] as const
          ).map(([key, label]) => (
            <div key={key} className="py-2.5 flex items-center justify-between gap-3 min-w-0">
              <span title={label} className="text-[13px] font-medium text-[#212529] truncate">
                {label}
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={options[key]}
                aria-label={label}
                onClick={() => onToggleOption(key)}
                className={`relative inline-flex h-5 w-10 shrink-0 cursor-pointer rounded-full transition-colors ${
                  options[key] ? 'bg-[#0d6efd]' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition mt-0.5 ${
                    options[key] ? 'translate-x-5 ml-0.5' : 'translate-x-0.5'
                  }`}
                />
              </button>
            </div>
          ))}
        </div>

        <div className="pt-2.5 border-t border-slate-200 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onRestoreDemoData}
            className="min-h-[40px] px-3.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-[#212529] text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
            <span>คืนค่าข้อมูลตัวอย่างเริ่มต้น</span>
          </button>
        </div>
      </div>
    </section>
  );
}
