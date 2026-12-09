'use client';

import React, { useState } from 'react';
import {
  ShieldCheck,
  ShieldAlert,
  Loader2,
  AlertTriangle,
  Play,
} from 'lucide-react';
import type { EmailRecord } from '@/lib/email-engine';

interface AiTriagePanelProps {
  records: EmailRecord[];
  onEvaluateRecord: (record: EmailRecord) => Promise<void>;
  onEvaluateBatch: (limit: number) => Promise<void>;
  evaluatingIds: Record<string, boolean>;
  batchBusy: boolean;
  lastError: string | null;
  onDismissError: () => void;
}

const CATEGORY_THAI: Record<string, string> = {
  primary_inbox: 'เหมาะใช้เป็นอีเมลหลัก',
  service_alias: 'เหมาะใช้สมัครเว็บทั่วไป',
  disposable_bulk: 'เหมาะใช้ชั่วคราว',
  risky_review: 'ควรเปลี่ยนชื่อใหม่',
};

export default function AiTriagePanel({
  records,
  onEvaluateRecord,
  onEvaluateBatch,
  evaluatingIds,
  batchBusy,
  lastError,
  onDismissError,
}: AiTriagePanelProps) {
  const [customEmail, setCustomEmail] = useState('somchai.jaidee88@gmail.com');
  const [customService, setCustomService] = useState('Gmail');
  const [customBusy, setCustomBusy] = useState(false);
  const [customResult, setCustomResult] = useState<EmailRecord['aiDecision'] | null>(null);
  const [customError, setCustomError] = useState<string | null>(null);

  const evaluatedRecords = records.filter((r) => Boolean(r.aiDecision));
  const unevaluatedCount = records.length - evaluatedRecords.length;

  const handleEvaluateCustom = async (e: React.FormEvent) => {
    e.preventDefault();
    setCustomError(null);
    if (!customEmail.trim().includes('@')) {
      setCustomError('กรุณาใส่อีเมลให้ถูกต้อง เช่น somchai@gmail.com');
      return;
    }

    setCustomBusy(true);
    try {
      const res = await fetch('/api/emails/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: customEmail.trim(),
          service: customService,
          pattern: 'custom',
          status: 'pending',
          proxyUsed: 'Direct',
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCustomError('ไม่สามารถตรวจชื่ออีเมลได้ในขณะนี้ กรุณาลองใหม่อีกครั้ง');
        setCustomResult(null);
      } else {
        setCustomResult(data.evaluation);
      }
    } catch {
      setCustomError('ไม่สามารถเชื่อมต่อได้ กรุณาลองใหม่อีกครั้ง');
      setCustomResult(null);
    } finally {
      setCustomBusy(false);
    }
  };

  const activeError = customError || lastError;

  return (
    <section aria-label="ตรวจความเรียบร้อยของชื่ออีเมล" className="space-y-3.5">
      {activeError && (
        <div
          role="alert"
          className="rounded-xl bg-rose-50 border border-rose-200 p-3.5 flex items-start justify-between gap-3"
        >
          <div className="flex items-start gap-2 min-w-0">
            <AlertTriangle className="w-4 h-4 text-[#dc3545] shrink-0 mt-0.5" />
            <div title={activeError} className="text-xs sm:text-sm text-rose-800 leading-relaxed truncate">
              {activeError}
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setCustomError(null);
              onDismissError();
            }}
            className="min-h-[32px] px-2.5 rounded-lg text-xs font-semibold text-rose-800 hover:bg-rose-100 shrink-0"
          >
            ปิด
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
        {/* Left: Batch check */}
        <div className="rounded-xl bg-white border border-slate-200 shadow-[0_2px_10px_rgba(0,0,0,0.03)] p-3.5 sm:p-4 flex flex-col justify-between min-w-0">
          <div>
            <div className="flex items-center gap-2 mb-1.5 min-w-0">
              <ShieldCheck className="w-4 h-4 text-[#0d6efd] shrink-0" />
              <h2 className="text-sm font-bold text-[#212529] truncate">
                ตรวจความเรียบร้อยของอีเมลที่มีอยู่
              </h2>
            </div>
            <p className="text-xs text-[#6c757d] leading-relaxed mb-3">
              ช่วยเช็กว่าชื่ออีเมลอ่านง่าย จำง่าย และปลอดภัยเหมาะกับการใช้งานหรือไม่
            </p>

            <div className="grid grid-cols-2 gap-2.5 mb-3">
              <div className="rounded-lg bg-emerald-50/70 border border-emerald-100 p-2.5">
                <div className="text-xs text-[#495057] truncate">ตรวจแล้ว</div>
                <div className="text-lg font-bold font-mono tabular-nums text-[#198754] mt-0.5">
                  {evaluatedRecords.length}
                </div>
              </div>
              <div className="rounded-lg bg-amber-50/70 border border-amber-100 p-2.5">
                <div className="text-xs text-[#495057] truncate">ยังไม่ได้ตรวจ</div>
                <div className="text-lg font-bold font-mono tabular-nums text-amber-700 mt-0.5">
                  {unevaluatedCount}
                </div>
              </div>
            </div>
          </div>

          <button
            type="button"
            disabled={batchBusy || unevaluatedCount === 0}
            onClick={() => onEvaluateBatch(4)}
            className="w-full min-h-[40px] px-4 py-2 rounded-lg bg-[#0d6efd] hover:bg-[#0b5ed7] disabled:opacity-45 text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
          >
            {batchBusy ? (
              <Loader2 className="w-4 h-4 animate-spin shrink-0" />
            ) : (
              <Play className="w-4 h-4 shrink-0" />
            )}
            <span className="truncate">
              {batchBusy
                ? 'กำลังตรวจให้...'
                : unevaluatedCount === 0
                  ? 'ตรวจครบทุกรายการแล้ว'
                  : 'ช่วยตรวจรายการที่เหลือ (ทีละ 4 ชื่อ)'}
            </span>
          </button>
        </div>

        {/* Right: Single Custom Email Check */}
        <div className="rounded-xl bg-white border border-slate-200 shadow-[0_2px_10px_rgba(0,0,0,0.03)] p-3.5 sm:p-4 min-w-0">
          <h2 className="text-sm font-bold text-[#212529] mb-2.5 truncate">
            ลองตรวจชื่ออีเมลที่ต้องการ
          </h2>

          <form onSubmit={handleEvaluateCustom} className="space-y-2.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label htmlFor="custom-eval-email" className="block text-xs font-semibold text-[#495057] mb-1">
                  ชื่ออีเมล
                </label>
                <input
                  id="custom-eval-email"
                  type="text"
                  value={customEmail}
                  onChange={(e) => setCustomEmail(e.target.value)}
                  placeholder="name@gmail.com"
                  className="w-full min-h-[40px] sm:min-h-[38px] px-3 py-1.5 rounded-lg bg-white border border-[#ced4da] text-xs sm:text-sm text-[#212529] focus:outline-none focus:border-[#0d6efd] focus:ring-2 focus:ring-[#0d6efd]/15"
                />
              </div>

              <div>
                <label htmlFor="custom-eval-service" className="block text-xs font-semibold text-[#495057] mb-1">
                  ประเภทอีเมล
                </label>
                <input
                  id="custom-eval-service"
                  type="text"
                  value={customService}
                  onChange={(e) => setCustomService(e.target.value)}
                  className="w-full min-h-[40px] sm:min-h-[38px] px-3 py-1.5 rounded-lg bg-white border border-[#ced4da] text-xs sm:text-sm text-[#212529] focus:outline-none focus:border-[#0d6efd] focus:ring-2 focus:ring-[#0d6efd]/15"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={customBusy}
              className="w-full min-h-[40px] px-4 py-1.5 rounded-lg border border-[#b6d4fe] bg-[#e7f1ff] hover:bg-[#cfe2ff] text-[#084298] text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
            >
              {customBusy ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <ShieldCheck className="w-4 h-4" />
              )}
              <span>{customBusy ? 'กำลังตรวจ...' : 'ตรวจชื่ออีเมลนี้'}</span>
            </button>
          </form>

          {customResult && (
            <div className="mt-3 pt-3 border-t border-slate-200 space-y-1.5 text-xs min-w-0">
              <div className="flex items-center justify-between gap-2 min-w-0">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#212529] truncate">
                  {customResult.isSafeAndValid ? (
                    <ShieldCheck className="w-4 h-4 text-[#198754] shrink-0" />
                  ) : (
                    <ShieldAlert className="w-4 h-4 text-[#dc3545] shrink-0" />
                  )}
                  <span className="truncate">
                    {customResult.isSafeAndValid ? 'ชื่อนี้ดูดี ปลอดภัย' : 'ควรเปลี่ยนชื่อใหม่'}
                  </span>
                </span>
                <span className="font-mono tabular-nums text-[#0d6efd] font-bold shrink-0">
                  ความเหมาะสม {customResult.qualityNormalized}%
                </span>
              </div>

              <div className="text-[#495057] truncate">
                คำแนะนำ: {CATEGORY_THAI[customResult.category] ?? customResult.category}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Evaluated Results List */}
      <div className="rounded-xl bg-white border border-slate-200 shadow-[0_2px_10px_rgba(0,0,0,0.03)] p-3.5 sm:p-4">
        <h3 className="text-sm font-bold text-[#212529] mb-2.5 truncate">
          ผลการตรวจล่าสุด ({evaluatedRecords.length} รายการ)
        </h3>

        {evaluatedRecords.length === 0 ? (
          <div className="py-7 text-center text-xs sm:text-sm text-[#6c757d] border border-dashed border-slate-300 rounded-lg bg-slate-50/50">
            ยังไม่มีผลตรวจ กดปุ่ม &ldquo;ช่วยตรวจรายการที่เหลือ&rdquo; ด้านบนได้เลย
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {evaluatedRecords.map((rec) => {
              const dec = rec.aiDecision!;
              const isBusy = Boolean(evaluatingIds[rec.id]);
              return (
                <div
                  key={rec.id}
                  className="py-2.5 flex flex-col md:flex-row md:items-center md:justify-between gap-2.5 min-w-0"
                >
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex items-center gap-2 min-w-0">
                      <span title={rec.email} className="text-[13px] font-semibold text-[#212529] truncate">
                        {rec.email}
                      </span>
                      <span title={rec.service} className="text-xs text-[#6c757d] truncate shrink-0 max-w-[140px]">
                        · {rec.service}
                      </span>
                    </div>
                    <div className="text-xs text-[#495057] flex items-center gap-2 min-w-0">
                      <span
                        className={`shrink-0 ${
                          dec.isSafeAndValid ? 'text-[#198754] font-semibold' : 'text-[#dc3545] font-semibold'
                        }`}
                      >
                        {dec.isSafeAndValid ? 'ชื่อดี ปลอดภัย' : 'ควรเปลี่ยนชื่อ'}
                      </span>
                      <span className="truncate min-w-0">
                        · {CATEGORY_THAI[dec.category] ?? dec.category}
                      </span>
                      <span className="font-mono tabular-nums text-[#0d6efd] font-semibold shrink-0">
                        · {dec.qualityNormalized}%
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => onEvaluateRecord(rec)}
                    className="min-h-[34px] px-3 py-1 rounded-lg border border-slate-300 hover:bg-slate-50 text-xs font-semibold text-[#495057] shrink-0 self-start md:self-center"
                  >
                    {isBusy ? 'กำลังตรวจ...' : 'ตรวจอีกครั้ง'}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
