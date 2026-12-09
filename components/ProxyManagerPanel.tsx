'use client';

import React from 'react';
import { Server, Trash2, Upload, Power } from 'lucide-react';
import type { ProxyEntry } from '@/lib/email-engine';

interface ProxyManagerPanelProps {
  proxies: ProxyEntry[];
  proxyText: string;
  onChangeProxyText: (val: string) => void;
  onLoadProxies: () => { loaded: number; invalid: number };
  onToggleProxyActive: (id: string) => void;
  onRemoveProxy: (id: string) => void;
}

export default function ProxyManagerPanel({
  proxies,
  proxyText,
  onChangeProxyText,
  onLoadProxies,
  onToggleProxyActive,
  onRemoveProxy,
}: ProxyManagerPanelProps) {
  const activeCount = proxies.filter((p) => p.active).length;

  return (
    <section aria-label="จัดการ Proxy" className="space-y-3.5">
      <div className="rounded-xl bg-white border border-slate-200 shadow-[0_2px_10px_rgba(0,0,0,0.03)] p-3.5 sm:p-4">
        <div className="flex items-center justify-between gap-3 mb-2.5">
          <div className="flex items-center gap-2 min-w-0">
            <Server className="w-4 h-4 text-[#0d6efd] shrink-0" />
            <h2 className="text-sm font-bold text-[#212529] truncate">นำเข้าและจัดการ Proxy</h2>
          </div>
          <span className="text-xs font-mono tabular-nums text-[#495057] shrink-0">
            เปิดใช้ {activeCount}/{proxies.length}
          </span>
        </div>

        <label
          htmlFor="proxy-manager-textarea"
          title="วางรายการ Proxy (1 บรรทัดต่อ 1 รายการ เช่น 192.168.1.1:8080:user:pass หรือ 10.0.0.1:3128)"
          className="block text-xs font-semibold text-[#495057] mb-1 truncate"
        >
          วางรายการ Proxy (1 บรรทัดต่อ 1 รายการ เช่น 192.168.1.1:8080:user:pass หรือ 10.0.0.1:3128)
        </label>
        <textarea
          id="proxy-manager-textarea"
          rows={3}
          value={proxyText}
          onChange={(e) => onChangeProxyText(e.target.value)}
          placeholder={'103.42.18.14:8080:th_user:pass91\n185.211.4.92:3128'}
          className="w-full px-3 py-1.5 rounded-lg bg-slate-50 border border-[#ced4da] text-xs font-mono text-[#212529] placeholder:text-slate-400 focus:outline-none focus:border-[#0d6efd] focus:ring-2 focus:ring-[#0d6efd]/15 resize-y leading-relaxed"
        />
        <button
          type="button"
          onClick={onLoadProxies}
          className="mt-2.5 min-h-[40px] px-4 py-1.5 rounded-lg bg-[#0d6efd] hover:bg-[#0b5ed7] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors"
        >
          <Upload className="w-4 h-4" />
          <span>อัปเดตรายการ Proxy</span>
        </button>
      </div>

      <div className="rounded-xl bg-white border border-slate-200 shadow-[0_2px_10px_rgba(0,0,0,0.03)] p-3.5 sm:p-4">
        <h3 className="text-sm font-bold text-[#212529] mb-2.5 truncate">
          Proxy ในระบบ ({proxies.length} รายการ)
        </h3>

        {proxies.length === 0 ? (
          <div className="py-7 text-center text-xs sm:text-sm text-[#6c757d] border border-dashed border-slate-300 rounded-lg bg-slate-50/50">
            ยังไม่มี Proxy ในรายการ
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {proxies.map((proxy) => (
              <div
                key={proxy.id}
                className="py-2.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 min-w-0"
              >
                <div className="min-w-0 flex-1">
                  <div
                    title={`${proxy.host}:${proxy.port}`}
                    className="text-[13px] font-mono font-semibold text-[#212529] truncate"
                  >
                    {proxy.host}:{proxy.port}
                  </div>
                  <div className="text-[11px] text-[#6c757d] mt-0.5 flex items-center gap-2 truncate">
                    <span>{proxy.hasAuth ? 'มี Auth' : 'ไม่มี Auth'}</span>
                    <span>·</span>
                    <span className="font-mono tabular-nums">{proxy.latencyMs} ms</span>
                    <span>·</span>
                    <span className={proxy.active ? 'text-[#198754] font-semibold' : 'text-slate-400'}>
                      {proxy.active ? 'เปิดใช้งาน' : 'ปิดชั่วคราว'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onToggleProxyActive(proxy.id)}
                    aria-label={`${proxy.active ? 'ปิด' : 'เปิด'}ใช้งาน Proxy ${proxy.host}:${proxy.port}`}
                    className={`min-h-[34px] px-2.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 border transition-colors ${
                      proxy.active
                        ? 'border-emerald-200 bg-emerald-50 text-[#198754]'
                        : 'border-slate-300 bg-slate-50 text-[#495057]'
                    }`}
                  >
                    <Power className="w-3.5 h-3.5" />
                    <span>{proxy.active ? 'เปิดอยู่' : 'ปิดอยู่'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onRemoveProxy(proxy.id)}
                    aria-label={`ลบ Proxy ${proxy.host}:${proxy.port}`}
                    className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg bg-rose-50 hover:bg-rose-100 text-[#dc3545]"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
