import React, { useMemo } from 'react';
import { useCeleste } from '../../../context/CelesteContext';
import { CrmLeadPlatform } from '../../../types';
import { PlatformLabel, formatAed } from './crmHelpers';

export const CrmConversionsScreen: React.FC = () => {
  const { crmLeads, crmSales, crmPlatforms, crmConversations, whatsappAccounts } = useCeleste();

  const funnelStats = useMemo(() => {
    const totalInbound = crmLeads.length;
    const contacted = crmLeads.filter((l) =>
      ['contacted', 'qualified', 'quote_sent', 'won'].includes(l.stage)
    ).length;
    const qualified = crmLeads.filter((l) =>
      ['qualified', 'quote_sent', 'won'].includes(l.stage)
    ).length;
    const quoted = crmLeads.filter((l) => ['quote_sent', 'won'].includes(l.stage)).length;
    const won = crmLeads.filter((l) => l.stage === 'won').length;

    const totalWonRevenue = crmSales
      .filter((s) => s.stage === 'won')
      .reduce((acc, s) => acc + s.netAmountAED, 0);
    const totalAdSpend = crmPlatforms.reduce((acc, p) => acc + p.adSpendAED, 0);
    const blendedRoas = totalAdSpend > 0 ? totalWonRevenue / totalAdSpend : 0;
    const overallConvRate = totalInbound > 0 ? (won / totalInbound) * 100 : 0;

    return {
      totalInbound,
      contacted,
      qualified,
      quoted,
      won,
      totalWonRevenue,
      totalAdSpend,
      blendedRoas,
      overallConvRate,
      stages: [
        { label: 'Inbound Leads Captured', count: totalInbound, pct: 100 },
        {
          label: 'First Response Contacted',
          count: contacted,
          pct: totalInbound > 0 ? Math.round((contacted / totalInbound) * 100) : 0
        },
        {
          label: 'Qualified Dates & Pax',
          count: qualified,
          pct: totalInbound > 0 ? Math.round((qualified / totalInbound) * 100) : 0
        },
        {
          label: 'Quote / Payment Sent',
          count: quoted,
          pct: totalInbound > 0 ? Math.round((quoted / totalInbound) * 100) : 0
        },
        {
          label: 'Paid Bookings Won',
          count: won,
          pct: totalInbound > 0 ? Math.round((won / totalInbound) * 100) : 0
        }
      ]
    };
  }, [crmLeads, crmSales, crmPlatforms]);

  const platformAttribution = useMemo(() => {
    const platforms: CrmLeadPlatform[] = [
      'whatsapp',
      'facebook',
      'instagram',
      'google',
      'tiktok',
      'website'
    ];
    return platforms.map((plat) => {
      const conn = crmPlatforms.find((p) => p.platform === plat);
      const leadsForPlat = crmLeads.filter((l) => l.platform === plat);
      const qualifiedForPlat = leadsForPlat.filter((l) =>
        ['qualified', 'quote_sent', 'won'].includes(l.stage)
      ).length;
      const wonSales = crmSales.filter((s) => s.platform === plat && s.stage === 'won');
      const revenueAED = wonSales.reduce((acc, s) => acc + s.netAmountAED, 0);
      const totalCaptured = conn?.leadsCapturedCount || leadsForPlat.length;
      const adSpend = conn?.adSpendAED || 0;
      const cpl = totalCaptured > 0 && adSpend > 0 ? adSpend / totalCaptured : 0;
      const roas = adSpend > 0 ? revenueAED / adSpend : 0;
      const winPct =
        leadsForPlat.length > 0
          ? Math.round((leadsForPlat.filter((l) => l.stage === 'won').length / leadsForPlat.length) * 100)
          : 0;

      return {
        platform: plat,
        connected: Boolean(conn?.connected),
        totalCaptured,
        activeInPipeline: leadsForPlat.length,
        qualifiedCount: qualifiedForPlat,
        wonCount: wonSales.length,
        winPct,
        revenueAED,
        adSpend,
        cpl,
        roas
      };
    });
  }, [crmLeads, crmSales, crmPlatforms]);

  const accountAttribution = useMemo(() => {
    const defaultAcc = whatsappAccounts.find((a) => a.isDefault) || whatsappAccounts[0];
    return whatsappAccounts.map((acc) => {
      const matchesAccount = (itemAccId?: string) =>
        itemAccId ? itemAccId === acc.id : defaultAcc?.id === acc.id;

      const accChats = crmConversations.filter((c) => matchesAccount(c.whatsappAccountId));
      const accLeads = crmLeads.filter((l) => matchesAccount(l.whatsappAccountId));
      const accWonSales = crmSales.filter(
        (s) => s.stage === 'won' && matchesAccount(s.whatsappAccountId)
      );
      const wonRevenue = accWonSales.reduce((sum, s) => sum + s.netAmountAED, 0);
      const winRate =
        accLeads.length > 0
          ? Math.round(
              (accLeads.filter((l) => l.stage === 'won').length / accLeads.length) * 100
            )
          : 0;

      return {
        account: acc,
        chatCount: accChats.length,
        leadCount: accLeads.length,
        wonCount: accWonSales.length,
        winRate,
        wonRevenue
      };
    });
  }, [whatsappAccounts, crmConversations, crmLeads, crmSales]);

  const channelToAccountMatrix = useMemo(() => {
    const defaultAcc = whatsappAccounts.find((a) => a.isDefault) || whatsappAccounts[0];
    const map = new Map<
      string,
      {
        key: string;
        platform: CrmLeadPlatform;
        accountId: string;
        accountLabel: string;
        accountPhone: string;
        leads: number;
        chats: number;
        wonDeals: number;
        revenueAED: number;
      }
    >();

    const ensureRow = (platform: CrmLeadPlatform, rawAccId?: string) => {
      const resolvedAcc =
        whatsappAccounts.find((a) => a.id === rawAccId) || defaultAcc;
      const accId = resolvedAcc?.id || 'default';
      const key = `${platform}::${accId}`;
      let row = map.get(key);
      if (!row) {
        row = {
          key,
          platform,
          accountId: accId,
          accountLabel: resolvedAcc?.label || 'Default WhatsApp',
          accountPhone: resolvedAcc?.phoneNumber || '—',
          leads: 0,
          chats: 0,
          wonDeals: 0,
          revenueAED: 0
        };
        map.set(key, row);
      }
      return row;
    };

    for (const lead of crmLeads) {
      ensureRow(lead.platform, lead.whatsappAccountId).leads += 1;
    }
    for (const conv of crmConversations) {
      ensureRow(conv.platform, conv.whatsappAccountId).chats += 1;
    }
    for (const sale of crmSales) {
      if (sale.stage !== 'won') continue;
      const row = ensureRow(sale.platform, sale.whatsappAccountId);
      row.wonDeals += 1;
      row.revenueAED += sale.netAmountAED;
    }

    return Array.from(map.values()).sort((a, b) => b.revenueAED - a.revenueAED || b.leads - a.leads);
  }, [whatsappAccounts, crmLeads, crmConversations, crmSales]);

  const topConvertingProducts = useMemo(() => {
    const map = new Map<
      string,
      { title: string; inquiries: number; wonDeals: number; revenueAED: number }
    >();

    for (const lead of crmLeads) {
      if (!lead.interestedProductTitle) continue;
      const cur = map.get(lead.interestedProductTitle) || {
        title: lead.interestedProductTitle,
        inquiries: 0,
        wonDeals: 0,
        revenueAED: 0
      };
      cur.inquiries += 1;
      map.set(lead.interestedProductTitle, cur);
    }

    for (const sale of crmSales) {
      if (sale.stage !== 'won') continue;
      const cur = map.get(sale.productTitle) || {
        title: sale.productTitle,
        inquiries: 1,
        wonDeals: 0,
        revenueAED: 0
      };
      cur.wonDeals += 1;
      cur.revenueAED += sale.netAmountAED;
      map.set(sale.productTitle, cur);
    }

    return Array.from(map.values()).sort((a, b) => b.revenueAED - a.revenueAED);
  }, [crmLeads, crmSales]);

  return (
    <div className="space-y-4">
      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-slate-200 rounded-[12px] divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
        <div className="p-4">
          <div className="text-xs text-slate-500 font-medium">Lead-to-Booking Rate</div>
          <div className="text-2xl font-bold text-slate-900 font-mono tabular-nums mt-1">
            {funnelStats.overallConvRate.toFixed(1)}%
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
            {funnelStats.won} won of {funnelStats.totalInbound} tracked leads
          </div>
        </div>
        <div className="p-4">
          <div className="text-xs text-slate-500 font-medium">Attributed Won Revenue</div>
          <div className="text-2xl font-bold text-slate-900 font-mono tabular-nums mt-1">
            {formatAed(funnelStats.totalWonRevenue)}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
            Closed across {crmSales.filter((s) => s.stage === 'won').length} CRM deals
          </div>
        </div>
        <div className="p-4">
          <div className="text-xs text-slate-500 font-medium">Connected Ad Spend</div>
          <div className="text-2xl font-bold text-slate-900 font-mono tabular-nums mt-1">
            {formatAed(funnelStats.totalAdSpend)}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
            Blended {funnelStats.blendedRoas.toFixed(2)}x tracked ROAS
          </div>
        </div>
        <div className="p-4">
          <div className="text-xs text-slate-500 font-medium">Active Chat &amp; WA Lines</div>
          <div className="text-2xl font-bold text-slate-900 font-mono tabular-nums mt-1">
            {crmConversations.length}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
            {whatsappAccounts.filter((a) => a.status === 'connected').length} of {whatsappAccounts.length} WA lines · {crmPlatforms.filter((p) => p.connected).length} channels
          </div>
        </div>
      </div>

      {/* Funnel + Product Revenue Split */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
        <div className="xl:col-span-7 bg-white border border-slate-200 rounded-[12px] p-5 space-y-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Omnichannel Conversion Funnel</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Stage-by-stage progression from inbound ad/WhatsApp capture to confirmed booking
            </p>
          </div>

          <div className="space-y-3">
            {funnelStats.stages.map((st, idx) => (
              <div key={st.label} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-800">
                    0{idx + 1}. {st.label}
                  </span>
                  <span className="font-mono text-slate-700 tabular-nums">
                    <strong>{st.count}</strong> · {st.pct}%
                  </span>
                </div>
                <div className="h-2.5 w-full bg-[#f4f5f8] rounded-[4px] overflow-hidden border border-slate-200/70">
                  <div
                    className="h-full bg-[#00388f] rounded-[4px] transition-all"
                    style={{ width: `${Math.max(4, st.pct)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="xl:col-span-5 bg-white border border-slate-200 rounded-[12px] p-5 space-y-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Top Converting Experiences</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Revenue generated through conversational CRM quoting
            </p>
          </div>

          <div className="divide-y divide-slate-200">
            {topConvertingProducts.slice(0, 5).map((item) => (
              <div key={item.title} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                <div className="min-w-0">
                  <div className="font-semibold text-slate-900 truncate">{item.title}</div>
                  <div className="text-[11px] text-slate-500 font-mono tabular-nums mt-0.5">
                    {item.inquiries} inquiries · {item.wonDeals} won bookings
                  </div>
                </div>
                <div className="font-mono font-bold text-[#00388f] tabular-nums shrink-0">
                  {formatAed(item.revenueAED)}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Conversions by Linked WhatsApp & Business Account */}
      <div className="bg-white border border-slate-200 rounded-[12px] overflow-x-auto">
        <div className="px-5 py-3.5 border-b border-slate-200">
          <h3 className="text-sm font-bold text-slate-900">
            Conversions by Linked WhatsApp &amp; WhatsApp Business Account
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Compare conversation volume, attributed leads, deal win rate, and closed revenue across every connected WhatsApp line
          </p>
        </div>
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600">
              <th className="py-2.5 px-4">WhatsApp Account</th>
              <th className="py-2.5 px-4">Type</th>
              <th className="py-2.5 px-4">Phone Number</th>
              <th className="py-2.5 px-4">Status</th>
              <th className="py-2.5 px-4 text-right">Active Chats</th>
              <th className="py-2.5 px-4 text-right">Attributed Leads</th>
              <th className="py-2.5 px-4 text-right">Won Deals</th>
              <th className="py-2.5 px-4 text-right">Win %</th>
              <th className="py-2.5 px-4 text-right">Won Revenue (AED)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 text-xs">
            {accountAttribution.map((row) => (
              <tr key={row.account.id} className="hover:bg-slate-50/70">
                <td className="py-2.5 px-4">
                  <div className="font-bold text-slate-900">
                    {row.account.label}
                    {row.account.isDefault && (
                      <span className="ml-1.5 text-[11px] font-semibold text-[#00388f]">
                        · Default
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Owner: {row.account.assignedAgentName}
                  </div>
                </td>
                <td className="py-2.5 px-4 text-slate-700">
                  {row.account.accountType === 'whatsapp_business'
                    ? 'WhatsApp Business'
                    : 'Standard WhatsApp'}
                </td>
                <td className="py-2.5 px-4 font-mono tabular-nums text-slate-800">
                  {row.account.phoneNumber}
                </td>
                <td className="py-2.5 px-4">
                  <span
                    className={
                      row.account.status === 'connected'
                        ? 'text-emerald-700 font-semibold'
                        : 'text-slate-500'
                    }
                  >
                    {row.account.status === 'connected' ? 'Live' : 'Disconnected'}
                  </span>
                </td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-900">
                  {row.chatCount}
                </td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-900">
                  {row.leadCount}
                </td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-900 font-semibold">
                  {row.wonCount}
                </td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-700">
                  {row.winRate}%
                </td>
                <td className="py-2.5 px-4 text-right font-mono font-bold tabular-nums text-[#00388f]">
                  {formatAed(row.wonRevenue)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Channel -> WhatsApp Account Attribution Flow */}
      <div className="bg-white border border-slate-200 rounded-[12px] overflow-x-auto">
        <div className="px-5 py-3.5 border-b border-slate-200">
          <h3 className="text-sm font-bold text-slate-900">
            Channel &rarr; WhatsApp Account Attribution Flow
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Track which lead-generating platforms feed conversations and won bookings into each linked WhatsApp line
          </p>
        </div>
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600">
              <th className="py-2.5 px-4">Lead Source Channel</th>
              <th className="py-2.5 px-4">Handling WhatsApp Account</th>
              <th className="py-2.5 px-4">Line Number</th>
              <th className="py-2.5 px-4 text-right">Leads</th>
              <th className="py-2.5 px-4 text-right">Conversations</th>
              <th className="py-2.5 px-4 text-right">Won Deals</th>
              <th className="py-2.5 px-4 text-right">Revenue (AED)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 text-xs">
            {channelToAccountMatrix.map((row) => (
              <tr key={row.key} className="hover:bg-slate-50/70">
                <td className="py-2.5 px-4">
                  <PlatformLabel platform={row.platform} />
                </td>
                <td className="py-2.5 px-4 font-semibold text-slate-900">
                  {row.accountLabel}
                </td>
                <td className="py-2.5 px-4 font-mono text-slate-600 tabular-nums">
                  {row.accountPhone}
                </td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-900">
                  {row.leads}
                </td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-700">
                  {row.chats}
                </td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold text-slate-900">
                  {row.wonDeals}
                </td>
                <td className="py-2.5 px-4 text-right font-mono font-bold tabular-nums text-[#00388f]">
                  {formatAed(row.revenueAED)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Platform Attribution Table */}
      <div className="bg-white border border-slate-200 rounded-[12px] overflow-x-auto">
        <div className="px-5 py-3.5 border-b border-slate-200">
          <h3 className="text-sm font-bold text-slate-900">Lead Source Attribution by Platform</h3>
        </div>
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600">
              <th className="py-2.5 px-4">Platform</th>
              <th className="py-2.5 px-4">Connection</th>
              <th className="py-2.5 px-4 text-right">Captured Leads</th>
              <th className="py-2.5 px-4 text-right">Qualified</th>
              <th className="py-2.5 px-4 text-right">Won Deals</th>
              <th className="py-2.5 px-4 text-right">Win %</th>
              <th className="py-2.5 px-4 text-right">Ad Spend</th>
              <th className="py-2.5 px-4 text-right">Cost / Lead</th>
              <th className="py-2.5 px-4 text-right">Revenue (AED)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 text-xs">
            {platformAttribution.map((row) => (
              <tr key={row.platform} className="hover:bg-slate-50/70">
                <td className="py-2.5 px-4">
                  <PlatformLabel platform={row.platform} />
                </td>
                <td className="py-2.5 px-4">
                  <span className={row.connected ? 'text-emerald-700 font-semibold' : 'text-slate-500'}>
                    {row.connected ? 'Live' : 'Paused'}
                  </span>
                </td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-900">
                  {row.totalCaptured}
                </td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-700">
                  {row.qualifiedCount}
                </td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-900 font-semibold">
                  {row.wonCount}
                </td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-700">
                  {row.winPct}%
                </td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-600">
                  {row.adSpend > 0 ? formatAed(row.adSpend) : 'Organic'}
                </td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-600">
                  {row.cpl > 0 ? formatAed(Math.round(row.cpl)) : '—'}
                </td>
                <td className="py-2.5 px-4 text-right font-mono font-bold tabular-nums text-[#00388f]">
                  {formatAed(row.revenueAED)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

