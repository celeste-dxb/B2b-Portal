import React, { useState } from 'react';
import { useCeleste } from '../../context/CelesteContext';
import { useNotification } from '../../context/NotificationContext';
import {
  FileText,
  Search,
  Download,
  ShieldAlert,
  Info,
  AlertTriangle
} from 'lucide-react';
import {
  FromDateToDateBar,
  isIsoDateInRange,
  normalizeDateRange
} from '../common/FromDateToDateBar';

export const AuditLogsView: React.FC = () => {
  const { auditLogs } = useCeleste();
  const { notifySuccess } = useNotification();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedModule, setSelectedModule] = useState('All');
  const [selectedSeverity, setSelectedSeverity] = useState<'All' | 'info' | 'warning' | 'critical'>('All');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  const modules = [
    'All',
    'Product Catalog',
    'Hospitality',
    'Inventory',
    'Reservations',
    'Dock Operations',
    'B2B Partner KYC',
    'Wholesale Pricing',
    'OTA Channel Manager',
    'Finance & Payments',
    'Developer APIs',
    'User Management',
    'Security & Auth'
  ];

  const filteredLogs = auditLogs.filter((log) => {
    const matchesSearch =
      log.action.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.details.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.userName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.userEmail.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.ipAddress.includes(searchTerm);

    const matchesModule = selectedModule === 'All' || log.module === selectedModule;
    const matchesSeverity = selectedSeverity === 'All' || log.severity === selectedSeverity;
    const matchesDate = isIsoDateInRange(log.timestamp, fromDate, toDate);

    return matchesSearch && matchesModule && matchesSeverity && matchesDate;
  });

  const exportCSV = () => {
    const headers = ['Timestamp', 'User Name', 'User Email', 'Role', 'Action', 'Module', 'Severity', 'Details', 'IP Address'];
    const rows = filteredLogs.map((l) => [
      `"${l.timestamp}"`,
      `"${l.userName.replace(/"/g, '""')}"`,
      `"${l.userEmail}"`,
      `"${l.role}"`,
      `"${l.action}"`,
      `"${l.module}"`,
      `"${l.severity}"`,
      `"${l.details.replace(/"/g, '""')}"`,
      `"${l.ipAddress}"`
    ]);

    const { from, to } = normalizeDateRange(fromDate, toDate);
    const slug = from || to ? `${from || 'start'}_to_${to || 'end'}` : new Date().toISOString().split('T')[0];
    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `celeste_audit_logs_${slug}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    notifySuccess(`Exported ${filteredLogs.length} audit log record${filteredLogs.length === 1 ? '' : 's'} to CSV.`);
  };

  return (
    <div className="space-y-5 animate-fadeIn">
      {/* Header Card */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-[12px] bg-white border border-slate-200">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-[#00388f]">
            <FileText className="w-4 h-4 text-[#00388f]" strokeWidth={1.75} />
            <span>Security & Governance</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-display font-bold text-slate-900 tracking-tight mt-1">
            Backend System Audit Logs
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Immutable tracking record of every administrative and partner transaction, role authorization, and modification across Celeste Holidays.
          </p>
        </div>

        <button
          type="button"
          onClick={exportCSV}
          className="flex items-center gap-2 px-3.5 py-2 rounded-[8px] bg-white hover:bg-[#f4f5f8] text-slate-700 border border-slate-200 font-semibold text-xs transition-colors cursor-pointer self-start sm:self-auto"
        >
          <Download className="w-4 h-4 text-[#00388f]" strokeWidth={1.75} />
          <span>Export Audit Trail (CSV)</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white border border-slate-200 rounded-[12px] p-4 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" strokeWidth={1.75} />
            <input
              type="text"
              placeholder="Search actions, emails, IP addresses, keywords..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-[#f4f5f8] border border-slate-200 rounded-[8px] pl-10 pr-4 py-2 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#00388f] focus:bg-white transition-colors"
            />
          </div>

          <div>
            <select
              value={selectedModule}
              onChange={(e) => setSelectedModule(e.target.value)}
              className="w-full bg-[#f4f5f8] border border-slate-200 rounded-[8px] px-3.5 py-2 text-xs text-slate-900 focus:outline-none focus:border-[#00388f] focus:bg-white transition-colors"
            >
              {modules.map((m) => (
                <option key={m} value={m}>
                  {m === 'All' ? 'All System Modules' : m}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5">
            {(['All', 'info', 'warning', 'critical'] as const).map((sev) => (
              <button
                key={sev}
                type="button"
                onClick={() => setSelectedSeverity(sev)}
                className={`flex-1 py-2 rounded-[8px] text-[11px] font-semibold capitalize transition-colors cursor-pointer ${
                  selectedSeverity === sev
                    ? 'bg-[#00388f] text-white'
                    : 'bg-[#f4f5f8] text-slate-600 border border-slate-200 hover:bg-slate-200/70'
                }`}
              >
                {sev}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200">
          <FromDateToDateBar
            fromDate={fromDate}
            toDate={toDate}
            onFromDateChange={setFromDate}
            onToDateChange={setToDate}
            onClear={() => {
              setFromDate('');
              setToDate('');
            }}
          />
          {(fromDate || toDate) && (
            <span className="text-xs text-[#00388f] font-mono tabular-nums font-medium">
              Filtered: {normalizeDateRange(fromDate, toDate).from || 'Start'} → {normalizeDateRange(fromDate, toDate).to || 'Latest'}
            </span>
          )}
        </div>
      </div>

      {/* Audit Log Table */}
      <div className="bg-white border border-slate-200 rounded-[12px] overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between text-xs text-slate-500 bg-[#f4f5f8]">
          <span className="font-mono tabular-nums">Showing {filteredLogs.length} events</span>
          <span className="font-mono text-[11px]">Server Time: UTC+4 (Gulf Standard Time)</span>
        </div>

        {filteredLogs.length === 0 ? (
          <div className="py-12 px-4 text-center space-y-3">
            <FileText className="w-6 h-6 text-slate-400 mx-auto" strokeWidth={1.75} />
            <div className="space-y-1">
              <p className="text-sm font-semibold text-slate-800">No audit events match your filters</p>
              <p className="text-xs text-slate-500">
                Reset the module, severity, date range, or keyword filter to view all security logs.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setSearchTerm('');
                setSelectedModule('All');
                setSelectedSeverity('All');
                setFromDate('');
                setToDate('');
              }}
              className="px-3.5 py-1.5 rounded-[8px] border border-slate-200 bg-white hover:bg-[#f4f5f8] text-xs font-semibold text-[#00388f] cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-[#f4f5f8] text-slate-600 font-semibold text-[11px] border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-4">Timestamp</th>
                  <th className="py-2.5 px-4">User & Role</th>
                  <th className="py-2.5 px-4">Module</th>
                  <th className="py-2.5 px-4">Action</th>
                  <th className="py-2.5 px-4">Details</th>
                  <th className="py-2.5 px-4">IP Address</th>
                  <th className="py-2.5 px-4 text-right">Severity</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-slate-700">
                {filteredLogs.map((log) => {
                  const isCritical = log.severity === 'critical';
                  const isWarning = log.severity === 'warning';

                  return (
                    <tr key={log.id} className="hover:bg-[#f4f5f8]/60 transition-colors">
                      <td className="py-3 px-4 font-mono tabular-nums text-[11px] text-slate-500 whitespace-nowrap">
                        {log.timestamp}
                      </td>

                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900">{log.userName}</div>
                        <div className="text-[11px] text-slate-500 font-mono">{log.userEmail} · {log.role}</div>
                      </td>

                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 rounded-[6px] text-[11px] font-medium bg-[#f4f5f8] text-slate-700 border border-slate-200 whitespace-nowrap">
                          {log.module}
                        </span>
                      </td>

                      <td className="py-3 px-4 font-semibold text-slate-900 whitespace-nowrap">
                        {log.action}
                      </td>

                      <td className="py-3 px-4 text-slate-600 max-w-md">
                        <span className="line-clamp-2 text-[11px] leading-relaxed">
                          {log.details}
                        </span>
                      </td>

                      <td className="py-3 px-4 font-mono tabular-nums text-[11px] text-slate-500 whitespace-nowrap">
                        {log.ipAddress}
                      </td>

                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-[6px] text-[11px] font-medium capitalize border ${
                            isCritical
                              ? 'bg-[#fdeded] text-[#5f2120] border-[#f8c4c4]'
                              : isWarning
                              ? 'bg-[#fff8e6] text-[#5f3b07] border-[#fde2a4]'
                              : 'bg-[#edf7ed] text-[#1e4620] border-[#cce8cd]'
                          }`}
                        >
                          {isCritical && <ShieldAlert className="w-3 h-3" strokeWidth={1.75} />}
                          {isWarning && <AlertTriangle className="w-3 h-3" strokeWidth={1.75} />}
                          {!isCritical && !isWarning && <Info className="w-3 h-3" strokeWidth={1.75} />}
                          {log.severity}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
