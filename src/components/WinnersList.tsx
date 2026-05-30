/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Winner } from '../types';
import { CheckCircle2, AlertCircle, RefreshCw, Table, Database, Download } from 'lucide-react';

interface WinnersListProps {
  winners: Winner[];
}

export const WinnersList: React.FC<WinnersListProps> = ({
  winners,
}) => {
  const exportToExcelCSV = () => {
    if (winners.length === 0) {
      alert("Chưa có lượt trúng thưởng nào để xuất.");
      return;
    }

    // Headers for Vietnamese spreadsheet
    const headers = ["Mã Trúng Thưởng", "Họ Và Tên", "Số Điện Thoại", "Email", "Món Quà Trúng", "Thời Gian Trúng"];
    
    // Rows mapping
    const rows = winners.map(w => [
      w.id,
      w.fullName,
      w.phoneNumber,
      w.email || 'N/A',
      w.prize,
      w.timestamp
    ]);

    // Build CSV content. Using \uFEFF BOM for Excel compatibility (allows Vietnamese characters like á, à, ơ, ê, ... to display correctly)
    const csvContent = "\uFEFF" + [headers.join(","), ...rows.map(e => e.map(val => `"${val.replace(/"/g, '""')}"`).join(","))].join("\n");
    
    // Download triggers
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `Danh_Sach_Trung_Thuong_AP_${new Date().toISOString().slice(0,10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="bg-white rounded-2xl p-5 border border-teal-500/10 shadow-[0_8px_30px_rgba(0,100,100,0.06)] relative overflow-hidden text-slate-800" id="container-winners-list">
      {/* Decorative gradient element */}
      <div className="absolute top-0 right-0 w-24 h-24 bg-teal-500/5 rounded-full blur-xl pointer-events-none" />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 mb-4 pb-3 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <Database className="w-4 h-4 text-teal-600" />
          <h3 className="text-md uppercase font-black text-[#00A8A9] tracking-wider font-sans">
            Danh Sách Trúng ({winners.length})
          </h3>
        </div>

        {winners.length > 0 && (
          <button
            id="btn-export-excel-offline"
            onClick={exportToExcelCSV}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-gradient-to-r from-teal-500 to-emerald-500 text-white text-[11px] font-black tracking-wider uppercase rounded-lg hover:brightness-105 hover:shadow-[0_4px_12px_rgba(0,168,169,0.2)] cursor-pointer shadow-md transition-all active:scale-95 duration-150 border border-emerald-400/20"
            title="Xuất file danh sách trúng thưởng định dạng Excel (.csv) không cần mạng"
          >
            <Download className="w-3.5 h-3.5 stroke-[2.5]" />
            Xuất file Excel (.csv)
          </button>
        )}
      </div>

      {winners.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-10 text-center">
          <Table className="w-10 h-10 text-slate-300 stroke-[1.5] mb-2 font-light" />
          <p className="text-xs text-slate-450 max-w-[200px] leading-relaxed font-medium">
            Chưa có lượt trúng thưởng nào. Hãy sẵn sàng và ấn nút QUAY NGAY để bắt đầu!
          </p>
        </div>
      ) : (
        <div className="overflow-y-auto max-h-[350px] -mx-4 px-4 scrollbar-thin scrollbar-thumb-teal-100">
          <table className="w-full text-left border-collapse table-fixed">
            <thead>
              <tr className="border-b border-slate-100 text-[10px] uppercase font-black text-slate-400 tracking-wider">
                <th className="py-2.5 pl-1 w-12 text-center">STT</th>
                <th className="py-2.5 w-[33%] text-left">Lượt quay</th>
                <th className="py-2.5 w-[38%] text-left">Quà trúng</th>
                <th className="py-2.5 w-[17%] text-right pr-1">Thời gian</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-[13px]">
              {winners.map((winner, idx) => (
                <tr key={winner.id} className="hover:bg-teal-500/[0.03] group transition-all">
                  <td className="py-3 pl-1 text-center font-mono text-xs font-black text-slate-400 truncate">
                    {winners.length - idx}
                  </td>
                  <td className="py-3 text-left w-[33%] truncate">
                    <div className="font-extrabold text-[#008080] leading-tight truncate" title={winner.fullName}>
                      {winner.fullName}
                    </div>
                    <div className="text-[11px] text-slate-400 font-mono mt-0.5 truncate">
                      {winner.phoneNumber || 'Quay sự kiện'}
                    </div>
                  </td>
                  <td className="py-3 text-left w-[38%] truncate">
                    <span className="inline-flex items-center gap-1.5 font-bold text-slate-700 truncate" title={winner.prize}>
                      <span className="w-1.5 h-1.5 rounded-full bg-teal-500 animate-pulse flex-shrink-0" />
                      <span className="truncate">{winner.prize}</span>
                    </span>
                  </td>
                  <td className="py-3 text-right pr-1 w-[17%] truncate">
                    <span className="text-xs text-slate-500 font-bold whitespace-nowrap">
                      {winner.timestamp || ''}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
