'use client';

import React from 'react';
import { Mail, CheckCircle2, Clock, AlertCircle } from 'lucide-react';
import type { EmailRecord } from '@/lib/email-engine';

interface StatsGridProps {
  records: EmailRecord[];
  sessionSuccessDelta: number;
}

export default function StatsGrid({ records, sessionSuccessDelta }: StatsGridProps) {
  const total = records.length;
  const succeeded = records.filter((r) => r.status === 'success').length;
  const pending = records.filter((r) => r.status === 'pending').length;
  const failed = records.filter((r) => r.status === 'failed').length;

  const cards = [
    {
      label: 'อีเมลทั้งหมด',
      value: total,
      sub: sessionSuccessDelta > 0 ? `เพิ่มใหม่ +${sessionSuccessDelta}` : 'ที่เก็บไว้ในรายการ',
      subTone: 'text-[#0d6efd]',
      topBar: 'bg-[#0d6efd]',
      icon: Mail,
      iconColor: 'text-[#0d6efd] bg-[#e7f1ff]',
    },
    {
      label: 'สร้างสำเร็จ',
      value: succeeded,
      sub: 'พร้อมใช้งานได้ทันที',
      subTone: 'text-[#198754]',
      topBar: 'bg-[#198754]',
      icon: CheckCircle2,
      iconColor: 'text-[#198754] bg-emerald-50',
    },
    {
      label: 'รอตรวจสอบ',
      value: pending,
      sub: pending > 0 ? 'กำลังรอดำเนินการ' : 'ไม่มีรายการค้าง',
      subTone: 'text-amber-700',
      topBar: 'bg-amber-500',
      icon: Clock,
      iconColor: 'text-amber-700 bg-amber-50',
    },
    {
      label: 'ไม่สำเร็จ',
      value: failed,
      sub: failed > 0 ? 'ลองสร้างใหม่อีกครั้งได้' : 'เรียบร้อยดีทั้งหมด',
      subTone: 'text-[#dc3545]',
      topBar: 'bg-[#dc3545]',
      icon: AlertCircle,
      iconColor: 'text-[#dc3545] bg-rose-50',
    },
  ];

  return (
    <section aria-label="สรุปภาพรวม" className="grid grid-cols-2 xl:grid-cols-4 gap-2.5 sm:gap-3.5">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.label}
            className="relative overflow-hidden rounded-xl bg-white border border-slate-200 shadow-[0_2px_10px_rgba(0,0,0,0.03)] p-3.5 sm:p-4 flex flex-col justify-between min-w-0"
          >
            <div className={`absolute top-0 left-0 right-0 h-[3px] ${card.topBar}`} />
            <div className="flex items-start justify-between gap-2 mb-2 min-w-0">
              <span
                title={card.label}
                className="text-xs sm:text-[13px] text-[#6c757d] font-medium leading-snug truncate min-w-0"
              >
                {card.label}
              </span>
              <div
                className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${card.iconColor}`}
              >
                <Icon className="w-3.5 h-3.5" />
              </div>
            </div>

            <div className="min-w-0">
              <div className="text-xl sm:text-2xl font-bold text-[#212529] font-mono tabular-nums tracking-tight truncate">
                {card.value.toLocaleString()}
              </div>
              <div
                title={card.sub}
                className={`text-[11px] sm:text-xs mt-0.5 font-medium truncate ${card.subTone}`}
              >
                {card.sub}
              </div>
            </div>
          </div>
        );
      })}
    </section>
  );
}
