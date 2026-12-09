'use client';

import React, { useMemo, useState } from 'react';
import {
  Search,
  Copy,
  Check,
  Trash2,
  Download,
  ShieldCheck,
  CheckCircle2,
  Clock,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Loader2,
} from 'lucide-react';
import type { EmailRecord, EmailStatus } from '@/lib/email-engine';

interface EmailTableProps {
  records: EmailRecord[];
  onDeleteRecord: (id: string) => void;
  onExportFile: () => void;
  onEvaluateRecord: (record: EmailRecord) => Promise<void>;
  evaluatingIds: Record<string, boolean>;
  pageSize?: number;
}

const STATUS_META: Record<
  EmailStatus,
  { label: string; textClass: string; Icon: React.ComponentType<{ className?: string }> }
> = {
  success: { label: 'สร้างสำเร็จ', textClass: 'text-[#198754]', Icon: CheckCircle2 },
  pending: { label: 'รอตรวจสอบ', textClass: 'text-amber-700', Icon: Clock },
  failed: { label: 'ไม่สำเร็จ', textClass: 'text-[#dc3545]', Icon: AlertCircle },
};

const CATEGORY_LABELS: Record<string, string> = {
  primary_inbox: 'เหมาะใช้ประจำ',
  service_alias: 'ใช้สมัครเว็บทั่วไป',
  disposable_bulk: 'ใช้ชั่วคราว',
  risky_review: 'ควรเปลี่ยนชื่อ',
};

export default function EmailTable({
  records,
  onDeleteRecord,
  onExportFile,
  onEvaluateRecord,
  evaluatingIds,
  pageSize = 8,
}: EmailTableProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | EmailStatus>('all');
  const [page, setPage] = useState(1);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return records.filter((rec) => {
      if (statusFilter !== 'all' && rec.status !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        rec.email.toLowerCase().includes(q) ||
        rec.service.toLowerCase().includes(q)
      );
    });
  }, [records, searchQuery, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedRows = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const handleCopy = async (rec: EmailRecord) => {
    const text = `${rec.email}:${rec.password}`;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Ignore if clipboard blocked
    }
    setCopiedId(rec.id);
    setTimeout(() => {
      setCopiedId((curr) => (curr === rec.id ? null : curr));
    }, 1500);
  };

  return (
    <section
      aria-label="รายการอีเมลที่บันทึกไว้"
      className="rounded-xl bg-white border border-slate-200 shadow-[0_2px_10px_rgba(0,0,0,0.03)] p-3.5 sm:p-4"
    >
      {/* Header & Controls */}
      <div className="flex flex-col gap-2.5 mb-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-[#212529] truncate">
              รายการอีเมลทั้งหมด
            </h2>
            <p className="text-xs text-[#6c757d] mt-0.5 font-mono tabular-nums truncate">
              แสดง {filtered.length} จากทั้งหมด {records.length} รายการ
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <div className="relative flex-1 sm:flex-initial min-w-[180px]">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                aria-label="ค้นหาอีเมล"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="ค้นหาชื่ออีเมล..."
                className="w-full min-h-[38px] pl-8 pr-3 py-1.5 rounded-lg bg-white border border-[#ced4da] text-xs sm:text-[13px] text-[#212529] placeholder:text-slate-400 focus:outline-none focus:border-[#0d6efd] focus:ring-2 focus:ring-[#0d6efd]/15"
              />
            </div>

            <button
              type="button"
              onClick={onExportFile}
              className="min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-[#212529] flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5 shrink-0 text-[#0d6efd]" />
              <span>บันทึกไฟล์เก็บไว้</span>
            </button>
          </div>
        </div>

        {/* Filter Segmented Bar */}
        <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 border border-slate-200 w-fit max-w-full overflow-x-auto">
          {(
            [
              { id: 'all', label: 'ทั้งหมด' },
              { id: 'success', label: 'สร้างสำเร็จ' },
              { id: 'pending', label: 'รอตรวจสอบ' },
              { id: 'failed', label: 'ไม่สำเร็จ' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setStatusFilter(tab.id);
                setPage(1);
              }}
              className={`min-h-[32px] px-2.5 py-1 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                statusFilter === tab.id
                  ? 'bg-[#0d6efd] text-white shadow-xs'
                  : 'text-[#6c757d] hover:text-[#212529]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Empty State */}
      {pagedRows.length === 0 ? (
        <div className="py-10 px-4 text-center border border-dashed border-slate-300 rounded-lg bg-slate-50/50">
          <p className="text-sm text-[#212529] font-semibold">
            {records.length === 0
              ? 'ยังไม่มีอีเมลที่บันทึกไว้'
              : 'ไม่พบอีเมลที่ตรงกับคำค้นหา'}
          </p>
          <p className="text-xs text-[#6c757d] mt-1">
            {records.length === 0
              ? 'ไปที่เมนู "สร้างอีเมล" เพื่อเริ่มสร้างอีเมลใหม่'
              : 'ลองเปลี่ยนคำค้นหาหรือกดดูรายการทั้งหมด'}
          </p>
          {(searchQuery || statusFilter !== 'all') && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setStatusFilter('all');
                setPage(1);
              }}
              className="mt-3 min-h-[36px] px-3.5 py-1.5 rounded-lg bg-[#0d6efd] hover:bg-[#0b5ed7] text-white text-xs font-semibold"
            >
              แสดงทุกรายการ
            </button>
          )}
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full border-collapse text-left table-fixed">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] text-[#6c757d] bg-slate-50/60">
                  <th className="py-2 px-2.5 font-semibold w-[33%]">อีเมล</th>
                  <th className="py-2 px-2.5 font-semibold w-[16%]">ประเภท</th>
                  <th className="py-2 px-2.5 font-semibold w-[14%]">สถานะ</th>
                  <th className="py-2 px-2.5 font-semibold">ความเรียบร้อย</th>
                  <th className="py-2 px-2.5 font-semibold text-right w-[172px]">จัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-[13px]">
                {pagedRows.map((rec) => {
                  const meta = STATUS_META[rec.status];
                  const StatusIcon = meta.Icon;
                  const isBusy = Boolean(evaluatingIds[rec.id]);
                  const isCopied = copiedId === rec.id;
                  const categoryLabel = rec.aiDecision
                    ? CATEGORY_LABELS[rec.aiDecision.category] ?? rec.aiDecision.category
                    : '';

                  return (
                    <tr key={rec.id} className="hover:bg-slate-50 transition-colors">
                      <td className="py-2 px-2.5 max-w-0">
                        <div title={rec.email} className="font-semibold text-[#212529] truncate">
                          {rec.email}
                        </div>
                        <div
                          title={`สร้างเมื่อ ${rec.createdAt}`}
                          className="text-[11px] text-[#6c757d] font-mono tabular-nums mt-0.5 truncate"
                        >
                          สร้างเมื่อ {rec.createdAt}
                        </div>
                      </td>
                      <td title={rec.service} className="py-2 px-2.5 text-xs text-[#495057] max-w-0">
                        <div className="truncate">{rec.service}</div>
                      </td>
                      <td className="py-2 px-2.5 whitespace-nowrap">
                        <span className={`inline-flex items-center gap-1 text-xs font-semibold ${meta.textClass}`}>
                          <StatusIcon className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">{meta.label}</span>
                        </span>
                      </td>
                      <td className="py-2 px-2.5 text-xs max-w-0">
                        {rec.aiDecision ? (
                          <div className="space-y-0.5 min-w-0">
                            <div title={categoryLabel} className="text-[#212529] font-semibold truncate">
                              {categoryLabel}
                            </div>
                            <div
                              title={`${rec.aiDecision.isSafeAndValid ? 'ชื่อดี ใช้งานง่าย' : 'ควรเปลี่ยนชื่อ'} · ${rec.aiDecision.qualityNormalized}%`}
                              className="text-[11px] text-[#6c757d] font-mono tabular-nums truncate"
                            >
                              {rec.aiDecision.isSafeAndValid ? 'ชื่อดี ใช้งานง่าย' : 'ควรเปลี่ยนชื่อ'} ·{' '}
                              {rec.aiDecision.qualityNormalized}%
                            </div>
                          </div>
                        ) : (
                          <span className="text-slate-400 truncate block">ยังไม่ได้ตรวจ</span>
                        )}
                      </td>
                      <td className="py-2 px-2.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onEvaluateRecord(rec)}
                            disabled={isBusy}
                            aria-label={`ตรวจชื่ออีเมล ${rec.email}`}
                            className="min-h-[32px] px-2 py-1 rounded-md bg-[#e7f1ff] hover:bg-[#cfe2ff] text-[#0d6efd] text-xs font-semibold inline-flex items-center gap-1 transition-colors disabled:opacity-50"
                          >
                            {isBusy ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <ShieldCheck className="w-3.5 h-3.5" />
                            )}
                            <span>{isBusy ? 'กำลังตรวจ' : 'ตรวจชื่อ'}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleCopy(rec)}
                            aria-label={`คัดลอก ${rec.email}`}
                            className="min-h-[32px] min-w-[32px] flex items-center justify-center rounded-md bg-slate-100 hover:bg-slate-200 text-[#495057] transition-colors"
                          >
                            {isCopied ? (
                              <Check className="w-3.5 h-3.5 text-[#198754]" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => onDeleteRecord(rec.id)}
                            aria-label={`ลบ ${rec.email}`}
                            className="min-h-[32px] min-w-[32px] flex items-center justify-center rounded-md bg-rose-50 hover:bg-rose-100 text-[#dc3545] transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Stacked Card Rows */}
          <div className="md:hidden divide-y divide-slate-200">
            {pagedRows.map((rec) => {
              const meta = STATUS_META[rec.status];
              const StatusIcon = meta.Icon;
              const isBusy = Boolean(evaluatingIds[rec.id]);
              const isCopied = copiedId === rec.id;

              return (
                <div key={rec.id} className="py-3 space-y-2">
                  <div className="flex items-start justify-between gap-2 min-w-0">
                    <div className="min-w-0 flex-1">
                      <div title={rec.email} className="text-[13px] font-semibold text-[#212529] truncate">
                        {rec.email}
                      </div>
                      <div
                        title={`${rec.service} · ${rec.createdAt}`}
                        className="text-[11px] text-[#6c757d] mt-0.5 truncate"
                      >
                        {rec.service} · <span className="font-mono tabular-nums">{rec.createdAt}</span>
                      </div>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 text-xs font-semibold shrink-0 ${meta.textClass}`}
                    >
                      <StatusIcon className="w-3.5 h-3.5" />
                      <span>{meta.label}</span>
                    </span>
                  </div>

                  {rec.aiDecision && (
                    <div className="text-xs text-[#212529] bg-[#e7f1ff]/60 border border-[#b6d4fe] rounded-lg px-2.5 py-1.5 flex items-center justify-between gap-2 min-w-0">
                      <span className="truncate">
                        {CATEGORY_LABELS[rec.aiDecision.category] ?? rec.aiDecision.category} ·{' '}
                        {rec.aiDecision.isSafeAndValid ? 'ชื่อดี ใช้งานง่าย' : 'ควรเปลี่ยนชื่อ'}
                      </span>
                      <span className="font-mono tabular-nums text-[#0d6efd] font-bold shrink-0">
                        {rec.aiDecision.qualityNormalized}%
                      </span>
                    </div>
                  )}

                  <div className="flex items-center justify-end gap-1.5 pt-0.5">
                    <button
                      type="button"
                      onClick={() => onEvaluateRecord(rec)}
                      disabled={isBusy}
                      aria-label={`ตรวจชื่ออีเมล ${rec.email}`}
                      className="min-h-[40px] px-2.5 rounded-lg bg-[#e7f1ff] text-[#0d6efd] text-xs font-semibold inline-flex items-center gap-1"
                    >
                      {isBusy ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <ShieldCheck className="w-3.5 h-3.5" />
                      )}
                      <span>{isBusy ? 'กำลังตรวจ' : 'ตรวจชื่อ'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleCopy(rec)}
                      aria-label={`คัดลอก ${rec.email}`}
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg bg-slate-100 text-[#495057]"
                    >
                      {isCopied ? (
                        <Check className="w-4 h-4 text-[#198754]" />
                      ) : (
                        <Copy className="w-4 h-4" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => onDeleteRecord(rec.id)}
                      aria-label={`ลบ ${rec.email}`}
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg bg-rose-50 text-[#dc3545]"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Pagination */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 mt-3 pt-3 border-t border-slate-200">
            <div className="text-xs text-[#6c757d] font-mono tabular-nums truncate">
              หน้า {safePage} จาก {totalPages} ({filtered.length} รายการ)
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label="หน้าก่อนหน้า"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg border border-slate-300 text-[#495057] hover:bg-slate-50 disabled:opacity-40"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              {Array.from({ length: Math.min(5, totalPages) }, (_, idx) => {
                const pageNum = idx + 1;
                return (
                  <button
                    key={pageNum}
                    type="button"
                    onClick={() => setPage(pageNum)}
                    className={`min-h-[34px] min-w-[34px] px-2 rounded-lg text-xs font-mono tabular-nums transition-colors ${
                      safePage === pageNum
                        ? 'bg-[#0d6efd] text-white font-bold'
                        : 'border border-slate-300 text-[#495057] hover:bg-slate-50'
                    }`}
                  >
                    {pageNum}
                  </button>
                );
              })}
              <button
                type="button"
                aria-label="หน้าถัดไป"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg border border-slate-300 text-[#495057] hover:bg-slate-50 disabled:opacity-40"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
