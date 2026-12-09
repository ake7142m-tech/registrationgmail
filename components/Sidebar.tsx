'use client';

import React from 'react';
import Image from 'next/image';
import {
  MailPlus,
  List,
  ShieldCheck,
  Settings,
  LogOut,
  X,
} from 'lucide-react';
import gmailLogo from '../public/gmail-logo.svg';
import type { ExamblogUser } from '@/lib/examblog-auth';

export type NavTab = 'create' | 'emails' | 'check' | 'settings';

interface SidebarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  mobileDrawerOpen: boolean;
  onCloseMobileDrawer: () => void;
  totalCount: number;
  isJobRunning: boolean;
  currentUser: ExamblogUser;
  onLogout: () => void;
}

const NAV_ITEMS: Array<{
  id: NavTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'create', label: 'สร้างอีเมล', icon: MailPlus },
  { id: 'emails', label: 'รายการอีเมล', icon: List },
  { id: 'check', label: 'ตรวจชื่ออีเมล', icon: ShieldCheck },
  { id: 'settings', label: 'ตั้งค่า', icon: Settings },
];

export function formatFriendlyName(user: ExamblogUser): string {
  return user.fullName.replace(/\s*\((Teacher|Student)\)/i, '').trim() || user.username;
}

export default function Sidebar({
  activeTab,
  onSelectTab,
  mobileDrawerOpen,
  onCloseMobileDrawer,
  totalCount,
  isJobRunning,
  currentUser,
  onLogout,
}: SidebarProps) {
  const friendlyName = formatFriendlyName(currentUser);

  const handlePick = (tab: NavTab) => {
    onSelectTab(tab);
    onCloseMobileDrawer();
  };

  const navContent = (
    <div className="flex flex-col h-full bg-white text-[#212529]">
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 bg-[#cccccc]">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-white border border-slate-300/80 flex items-center justify-center shrink-0">
            <Image
              src={gmailLogo}
              alt="ผู้ช่วยอีเมล"
              width={22}
              height={17}
              referrerPolicy="no-referrer"
              className="w-[22px] h-[17px] object-contain"
            />
          </div>
          <div className="min-w-0">
            <div title="ผู้ช่วยสร้างอีเมล" className="text-sm font-bold text-[#212529] truncate">
              ผู้ช่วยสร้างอีเมล
            </div>
            <div title="ใช้งานง่าย สำหรับทุกคน" className="text-[11px] text-[#495057] truncate">
              ใช้งานง่าย สำหรับทุกคน
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onCloseMobileDrawer}
          aria-label="ปิดเมนู"
          className="lg:hidden min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-slate-600 hover:text-slate-900 hover:bg-white/60"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav aria-label="เมนูหลัก" className="flex-1 overflow-y-auto px-2.5 py-3 space-y-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handlePick(item.id)}
              className={`w-full min-h-[42px] flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                active
                  ? 'bg-[#e7f1ff] text-[#0d6efd] font-semibold'
                  : 'text-[#495057] hover:text-[#212529] hover:bg-slate-100'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </span>
              {item.id === 'emails' && (
                <span className="text-xs font-mono tabular-nums text-slate-500 shrink-0">
                  {totalCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Single Account & Logout Footer */}
      <div className="p-3.5 border-t border-slate-200 space-y-2.5 bg-slate-50/70">
        <div className="flex items-center gap-2.5 min-w-0">
          <Image
            src="/assets/aistudio/depositphotos_35717211-stock-illustration-vector-user-icon_bd732080.jpg"
            alt={friendlyName}
            width={36}
            height={36}
            referrerPolicy="no-referrer"
            className="w-9 h-9 rounded-full object-cover border border-slate-300 shrink-0"
          />
          <div className="min-w-0 flex-1">
            <div title={friendlyName} className="text-xs font-bold text-[#212529] truncate">
              {friendlyName}
            </div>
            <div
              title={isJobRunning ? 'กำลังทำงานอยู่' : 'พร้อมใช้งาน'}
              className={`text-[11px] truncate ${
                isJobRunning ? 'text-[#198754] font-semibold' : 'text-[#6c757d]'
              }`}
            >
              {isJobRunning ? 'กำลังทำงานอยู่' : 'พร้อมใช้งาน'}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            onCloseMobileDrawer();
            onLogout();
          }}
          className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-[#dc3545] text-xs font-semibold flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          <span>ออกจากระบบ</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Single Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-56 lg:fixed lg:inset-y-0 lg:left-0 bg-white border-r border-slate-200 z-30">
        {navContent}
      </aside>

      {/* Same Single Sidebar on Mobile via Drawer */}
      {mobileDrawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/45 backdrop-blur-xs"
            onClick={onCloseMobileDrawer}
            aria-hidden="true"
          />
          <aside className="relative w-68 max-w-[85vw] bg-white border-r border-slate-200 h-full z-10 shadow-2xl">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
}
