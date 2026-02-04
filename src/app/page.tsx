"use client";

import React, { Suspense, useState, useEffect } from "react";
import { motion } from "framer-motion";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  TrendingUp,
  AlertTriangle,
  CheckCircle2,
  Package2,
  ArrowLeftRight,
  Clock,
  ShieldCheck,
  Building2,
  AlertCircle,
  Zap,
  Activity,
  ChevronRight,
  UploadCloud
} from "lucide-react";
import { cn } from "@/lib/utils";
import { query } from "@/lib/db";
import { GuidelinesManager } from "@/components/dashboard/GuidelinesManager";

function DashboardContent() {
  const searchParams = useSearchParams();
  const orgId = searchParams.get("orgId");
  const userRole = searchParams.get("role");
  const isSuperAdmin = userRole === 'SUPER_ADMIN';
  const isGlobalHub = !orgId && isSuperAdmin;

  const [isMounted, setIsMounted] = useState(false);
  const [organizations, setOrganizations] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [orgData, setOrgData] = useState<any>(null);
  const [metrics, setMetrics] = useState({
    spend: "₹0",
    stockHealth: "0%",
    pendingPOs: "0",
    leadTime: "3.2 Days"
  });
  const [sitePerformance, setSitePerformance] = useState<any[]>([]);
  const [alerts, setAlerts] = useState<any[]>([]);
  const [aiActions, setAiActions] = useState<any[]>([]);
  const [isAiAutonomous, setIsAiAutonomous] = useState(true);
  const [savingsMetrics, setSavingsMetrics] = useState({ savings: "₹0", autoRate: "0%" });

  useEffect(() => {
    setIsMounted(true);
    const load = async () => {
      if (orgId || isGlobalHub) {
        // Fetch Context Data
        if (orgId) {
          const orgRes = await query<any>(`SELECT name FROM organizations WHERE id = '${orgId}'`);
          if (orgRes.success && orgRes.data?.[0]) {
            setOrgData(orgRes.data[0]);
          }
        } else {
          setOrgData({ name: "Global Network Hub" });
        }

        // Fetch Metrics
        const poOrgFilter = orgId ? `WHERE org_id = '${orgId}'` : "";
        const entityOrgFilter = orgId ? `WHERE e.org_id = '${orgId}'` : "";

        const spendRes = await query<any>(`SELECT SUM(total_value) as spend, COUNT(*) as total_orders FROM purchase_orders ${poOrgFilter}`);
        const pendingRes = await query<any>(`SELECT COUNT(*) as count FROM purchase_orders ${poOrgFilter} ${poOrgFilter ? 'AND' : 'WHERE'} status = 'PENDING'`);
        const autoRes = await query<any>(`SELECT COUNT(*) as count FROM purchase_orders ${poOrgFilter} ${poOrgFilter ? 'AND' : 'WHERE'} status NOT IN ('PENDING', 'CANCELLED', 'PR_PENDING_APPROVAL')`);

        const totalOrders = parseInt(spendRes.data?.[0]?.total_orders || "0");
        const autoOrders = parseInt(autoRes.data?.[0]?.count || "0");
        const autoRate = totalOrders > 0 ? Math.round((autoOrders / totalOrders) * 100) : 0;
        const totalSpend = parseFloat(spendRes.data?.[0]?.spend || "0");
        const savings = totalSpend * 0.05; // Simulate 5% procurement automation savings

        setSavingsMetrics({
          savings: `₹${Math.round(savings / 1000)}K`,
          autoRate: `${autoRate}%`
        });

        const stockRes = await query<any>(`
            SELECT COUNT(*) as total, SUM(CASE WHEN current_stock > rop_level_2 THEN 1 ELSE 0 END) as healthy 
            FROM inventory i 
            JOIN entities e ON i.warehouse_id = e.id 
            ${entityOrgFilter}
        `);

        const total = parseInt(stockRes.data?.[0]?.total || "0");
        const healthy = parseInt(stockRes.data?.[0]?.healthy || "0");
        const healthPercent = total > 0 ? Math.round((healthy / total) * 100) : 100;

        setMetrics({
          spend: spendRes.data?.[0]?.spend ? `₹${Number(spendRes.data[0].spend).toLocaleString()}` : "₹0",
          pendingPOs: pendingRes.data?.[0]?.count?.toString() || "0",
          stockHealth: `${healthPercent}%`,
          leadTime: "3.2 Days"
        });

        // Fetch AI Actions from real POs
        const actionsRes = await query<any>(`
            SELECT 
                po.id, 
                p.material_code as code, 
                po.status, 
                e.name as site,
                po.updated_at
            FROM purchase_orders po
            JOIN products p ON po.product_id = p.id
            JOIN entities e ON po.requesting_entity_id = e.id
            ${poOrgFilter}
            ORDER BY po.updated_at DESC
            LIMIT 5
        `);

        if (actionsRes.success) {
          const mappedActions = (actionsRes.data || []).map((a: any) => ({
            id: a.id,
            action: `${a.status === 'SENT' ? 'Auto-Released' : a.status === 'SHIPPED' ? 'Shipment Tracked' : a.status === 'BACK_ORDER' ? 'B2B Sourced' : 'PR Generated'}`,
            target: `${a.code} @ ${a.site}`,
            status: a.status,
            time: new Date(a.updated_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          }));
          setAiActions(mappedActions);
        }

        // Fetch Alerts
        const alertRes = await query<any>(`
            SELECT p.description as item, p.material_code as code, i.current_stock as stock, i.rop_level_2 as rop,
                   CASE WHEN i.current_stock <= i.rop_level_2 THEN 'Critical' ELSE 'Warning' END as level
            FROM inventory i
            JOIN products p ON i.product_id = p.id
            JOIN entities e ON i.warehouse_id = e.id
            ${entityOrgFilter} ${entityOrgFilter ? 'AND' : 'WHERE'} i.current_stock <= i.rop_level_1
            ORDER BY i.current_stock / CAST(NULLIF(i.rop_level_2, 0) AS DECIMAL) ASC
            LIMIT 5
        `);
        // Fetch Site Performance
        const siteSql = `
            SELECT 
                e.id, e.name, e.type, e.city_region, e.org_id, o.name as org_name,
                SUM(CASE WHEN i.current_stock <= i.rop_level_2 THEN 1 ELSE 0 END) as critical_count,
                COALESCE(AVG(CASE WHEN i.current_stock > i.rop_level_2 THEN 100 ELSE 10 END), 100) as health_score,
                (SELECT COALESCE(SUM(total_value), 0) FROM purchase_orders WHERE requesting_entity_id = e.id) as site_spend
            FROM entities e 
            JOIN organizations o ON e.org_id = o.id
            LEFT JOIN inventory i ON e.id = i.warehouse_id 
            ${entityOrgFilter} 
            GROUP BY e.id, e.name, e.type, e.city_region, e.org_id, o.name
            ORDER BY critical_count DESC
            LIMIT 10
        `;
        const siteRes = await query<any>(siteSql);
        if (siteRes.success) {
          setSitePerformance(siteRes.data || []);
        } else {
          console.error("Site performance query failed:", siteRes.error);
        }
      } else {
        // Fetch Orgs for Selection
        const res = await query<any>("SELECT * FROM organizations ORDER BY name");
        if (res.success) setOrganizations(res.data || []);
      }
      setIsLoading(false);
    };
    load();
  }, [orgId, isGlobalHub]);

  if (!isMounted) return null;

  if (!orgId && !isSuperAdmin) {
    return (
      <div className="flex min-h-[80vh] flex-col items-center justify-center space-y-12">
        <div className="text-center">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="mb-6 inline-flex h-20 w-20 items-center justify-center rounded-[2.5rem] bg-brand-500/10 text-brand-400"
          >
            <ShieldCheck size={40} />
          </motion.div>
          <h1 className="text-4xl font-bold tracking-tight text-white mb-3">Enterprise Access Control</h1>
          <p className="text-lg text-white/40">Select your organization to access your dedicated procurement center.</p>
        </div>

        <div className="grid w-full max-w-4xl grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          <Link href={`/super-admin${isSuperAdmin ? '?role=SUPER_ADMIN' : ''}`} className="glass-panel group relative overflow-hidden p-8 transition-all hover:border-brand-500/50">
            <div className="absolute -right-4 -top-4 text-brand-500/10 transition-transform group-hover:scale-110 group-hover:text-brand-500/20">
              <ShieldCheck size={120} />
            </div>
            <div className="relative z-10">
              <div className="mb-4 h-12 w-12 rounded-2xl bg-brand-500/10 text-brand-400 flex items-center justify-center">
                <ShieldCheck size={24} />
              </div>
              <h3 className="text-lg font-bold text-white mb-2">Platform Admin</h3>
              <p className="text-xs text-white/40 leading-relaxed">Manage platform tenants, global material master, and system monitoring.</p>
            </div>
          </Link>

          {organizations.map((org) => (
            <Link
              key={org.id}
              href={`/?orgId=${org.id}${isSuperAdmin ? '&role=SUPER_ADMIN' : ''}`}
              className="glass-panel group relative overflow-hidden p-8 transition-all hover:border-white/20"
            >
              <div className="absolute -right-4 -top-4 text-white/5 transition-transform group-hover:scale-110 group-hover:text-white/10">
                <Building2 size={120} />
              </div>
              <div className="relative z-10">
                <div className="mb-4 h-12 w-12 rounded-2xl bg-white/5 text-white/40 flex items-center justify-center">
                  <Building2 size={24} />
                </div>
                <h3 className="text-lg font-bold text-white mb-2 uppercase">{org.name}</h3>
                <p className="text-xs text-white/40 leading-relaxed">Access organization-wide inventory controls and replenishment workflows.</p>
              </div>
            </Link>
          ))}

          {organizations.length === 0 && !isLoading && (
            <div className="glass-panel col-span-full p-12 text-center">
              <AlertCircle size={40} className="mx-auto mb-4 text-white/10" />
              <p className="text-white/40">No organizations found. Please use the Super Admin portal to provision a tenant.</p>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-20 overflow-x-hidden">
      {/* Hero: Strategic Command Center */}
      <div className="relative overflow-hidden rounded-[3rem] bg-black/40 border border-white/5 p-8 md:p-12">
        <div className="absolute top-0 right-0 w-1/2 h-full bg-gradient-to-l from-brand-500/10 to-transparent pointer-events-none" />
        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div>
            <div className="flex items-center gap-3 mb-6">
              <div className="h-2 w-2 rounded-full bg-brand-500 animate-pulse" />
              <span className="text-xs font-bold text-brand-400 uppercase tracking-[0.3em] font-mono">Autonomous Sourcing Active</span>
            </div>
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-black text-white leading-[1.1] mb-6 tracking-tight">
              CONTROL <span className="text-transparent bg-clip-text bg-gradient-to-r from-brand-400 to-brand-600">TOWER</span>
            </h1>
            <p className="text-lg text-white/40 max-w-md leading-relaxed mb-8">
              Real-time orchestration of indirect material flow across <span className="text-white">Chennai</span>, <span className="text-white">Pune</span>, and <span className="text-white">Bangalore</span> hubs.
            </p>
            <div className="flex flex-wrap gap-4">
              <button className="premium-gradient rounded-2xl px-8 py-4 text-sm font-bold text-white shadow-2xl shadow-brand-500/20 transition-transform active:scale-95">
                Optimize Network
              </button>
              <button className="glass-panel border-white/10 rounded-2xl px-8 py-4 text-sm font-bold text-white/60 hover:text-white transition-all">
                Policy Deep-Dive
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="glass-panel p-6 rounded-3xl bg-white/[0.02]">
              <span className="text-[10px] font-bold text-white/20 uppercase tracking-widest block mb-2">Automated Savings</span>
              <span className="text-3xl font-black text-white tracking-tighter">{savingsMetrics.savings}</span>
              <div className="mt-2 flex items-center gap-1 text-green-400 text-[10px] font-bold">
                <TrendingUp size={10} />
                <span>AI Optimized</span>
              </div>
            </div>
            <div className="glass-panel p-6 rounded-3xl bg-white/[0.02]">
              <span className="text-[10px] font-bold text-white/20 uppercase tracking-widest block mb-2">Auto-Pilot Rate</span>
              <span className="text-3xl font-black text-white tracking-tighter">{savingsMetrics.autoRate}</span>
              <div className="mt-2 flex items-center gap-1 text-brand-400 text-[10px] font-bold">
                <Zap size={10} />
                <span>Zero Touch</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between px-4">
        <div>
          <h2 className="text-xl font-bold text-white tracking-tight uppercase">{orgData?.name || "Network Health"}</h2>
          <p className="text-xs text-white/30 font-medium tracking-wide">Live operational metrics and AI decision logs</p>
        </div>
        <div className="flex gap-3">
          {orgId && userRole !== 'SUPER_ADMIN' && (
            <Link
              href={`/bulk?orgId=${orgId}`}
              className="flex items-center gap-2 rounded-xl border border-brand-500/20 bg-brand-500/5 px-4 py-2 text-sm font-bold text-brand-400 hover:bg-brand-500/10 transition-all"
            >
              <UploadCloud size={16} />
              <span>Bulk Upload</span>
            </Link>
          )}
          <button
            onClick={() => setIsAiAutonomous(!isAiAutonomous)}
            className={cn(
              "flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-bold transition-all active:scale-95",
              isAiAutonomous
                ? "bg-green-500/10 border-green-500/20 text-green-400"
                : "bg-orange-500/10 border-orange-500/20 text-orange-400"
            )}
          >
            <Activity size={14} className={isAiAutonomous ? "animate-pulse" : ""} />
            <span>AI Autonomous: {isAiAutonomous ? "ACTIVE" : "PAUSED"}</span>
          </button>
          <button className="premium-gradient rounded-xl px-5 py-2 text-sm font-bold shadow-lg shadow-brand-500/20 transition-transform active:scale-95">
            Network Audit
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Org Spend (MTD)", value: metrics.spend, trend: "Live", color: "brand", icon: TrendingUp },
          { label: "Network Stock Health", value: metrics.stockHealth, trend: "Calculated", color: "green", icon: Package2 },
          { label: "Pending Releases", value: metrics.pendingPOs, trend: "Urgent", color: "blue", icon: Clock },
          { label: "Avg Lead Time", value: metrics.leadTime, trend: "Optimized", color: "amber", icon: Zap },
        ].map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className="glass-panel p-6"
          >
            <div className="mb-4 flex items-center justify-between">
              <div className={cn(
                "flex h-10 w-10 items-center justify-center rounded-xl",
                stat.color === 'brand' ? 'bg-brand-500/10 text-brand-400' :
                  stat.color === 'green' ? 'bg-green-500/10 text-green-400' :
                    stat.color === 'blue' ? 'bg-blue-500/10 text-blue-400' :
                      'bg-amber-500/10 text-amber-400'
              )}>
                <stat.icon size={20} />
              </div>
              <span className="text-[9px] font-bold rounded-full px-2 py-1 uppercase tracking-wider bg-white/5 text-white/40">
                {stat.trend}
              </span>
            </div>
            <div className="flex flex-col">
              <span className="text-2xl font-bold text-white tracking-tight">{stat.value}</span>
              <span className="text-xs text-white/40">{stat.label}</span>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <div className="glass-panel overflow-hidden rounded-[2.5rem]">
            <div className="flex items-center justify-between border-b border-white/5 bg-white/5 p-6 py-4">
              <h3 className="font-heading font-semibold text-white">Live Operations Matrix <span className="text-white/20 font-light ml-2">Real-time Stock</span></h3>
              <Link
                href={isGlobalHub ? "/super-admin" : `/admin?orgId=${orgId}${isSuperAdmin ? '&role=SUPER_ADMIN' : ''}`}
                className="text-xs font-semibold text-brand-400 hover:text-brand-300 transition-colors uppercase tracking-widest font-mono border-b border-brand-500/30 pb-0.5"
              >
                {isGlobalHub ? "Platform Controls" : "Manage entities"}
              </Link>
            </div>
            {/* Table stays here */}
            <div className="overflow-x-auto">
              {/* ... (Existing table content) ... */}
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-white/5 text-[10px] uppercase tracking-widest text-white/30">
                    <th className="px-8 py-4 font-bold">Plant / Warehouse</th>
                    {isGlobalHub && <th className="px-8 py-4 font-bold">Parent Tenant</th>}
                    <th className="px-8 py-4 font-bold">Stock Health</th>
                    <th className="px-8 py-4 font-bold">Critical Alerts</th>
                    <th className="px-8 py-4 font-bold">Spend (MTD)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {sitePerformance.map((site, i) => (
                    <tr key={i} className="group transition-colors hover:bg-white/[0.02]">
                      <td className="px-8 py-5">
                        <Link
                          href={`/inventory?orgId=${site.org_id}&entityId=${site.id}${isSuperAdmin ? '&role=SUPER_ADMIN' : ''}`}
                          className="flex items-center gap-3 group/link"
                        >
                          <div className={cn(
                            "h-2 w-2 rounded-full transition-transform group-hover/link:scale-125",
                            site.type === 'WAREHOUSE' ? "bg-blue-400" : "bg-brand-400"
                          )} />
                          <div className="flex flex-col">
                            <span className="text-sm font-bold text-white uppercase group-hover/link:text-brand-400 transition-colors">{site.name}</span>
                            <span className="text-[10px] text-white/30 tracking-tight">{site.city_region} &bull; {site.type}</span>
                          </div>
                          <ChevronRight size={14} className="opacity-0 -translate-x-2 transition-all group-hover/link:opacity-100 group-hover/link:translate-x-0 text-brand-400" />
                        </Link>
                      </td>
                      {isGlobalHub && (
                        <td className="px-8 py-5">
                          <span className="text-[10px] font-bold text-white/60 uppercase tracking-widest">{site.org_name}</span>
                        </td>
                      )}
                      <td className="px-8 py-5">
                        <div className="flex items-center gap-3">
                          <div className="h-1.5 w-24 rounded-full bg-white/5 overflow-hidden">
                            <div
                              className={cn(
                                "h-full transition-all duration-1000",
                                Number(site.health_score) > 80 ? "bg-green-500" : Number(site.health_score) > 50 ? "bg-orange-500" : "bg-red-500"
                              )}
                              style={{ width: `${site.health_score}%` }}
                            />
                          </div>
                          <span className="text-[10px] font-bold text-white/40">{Math.round(site.health_score)}%</span>
                        </div>
                      </td>
                      <td className="px-8 py-5">
                        {Number(site.critical_count) > 0 ? (
                          <div className="flex items-center gap-2 text-red-400">
                            <AlertTriangle size={12} />
                            <span className="text-[10px] font-bold uppercase">{site.critical_count} Shortfalls</span>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2 text-green-400/40">
                            <CheckCircle2 size={12} />
                            <span className="text-[10px] font-bold uppercase tracking-widest">Optimal</span>
                          </div>
                        )}
                      </td>
                      <td className="px-8 py-5">
                        <span className="text-xs font-bold text-white/60">₹{Number(site.site_spend).toLocaleString()}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-6">
          <div className="glass-panel min-h-[300px] flex flex-col rounded-[2.5rem] p-8 bg-gradient-to-br from-white/[0.03] to-transparent">
            <div className="mb-8 flex items-center justify-between">
              <div>
                <h3 className="font-heading font-black text-white uppercase tracking-tighter text-lg italic">AI Decision Feed</h3>
                <p className="text-[10px] font-bold text-brand-400 uppercase tracking-widest">Real-time Autonomous Activity</p>
              </div>
              <div className="h-2 w-2 rounded-full bg-brand-500 animate-pulse" />
            </div>
            <div className="flex-1 space-y-6">
              {aiActions.map((action, i) => (
                <motion.div
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.1 }}
                  key={action.id}
                  className="relative pl-6 before:absolute before:left-0 before:top-1 before:bottom-1 before:w-0.5 before:bg-brand-500/30"
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-bold text-white uppercase tracking-tight">{action.action}</span>
                    <span className="text-[10px] text-white/20 font-mono italic">{action.time}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-white/40 font-medium tracking-wide">{action.target}</span>
                    <span className={cn(
                      "text-[9px] font-black px-2 py-0.5 rounded-lg border uppercase tracking-widest",
                      action.status === 'SENT' ? "bg-blue-500/5 border-blue-500/20 text-blue-400" :
                        action.status === 'SHIPPED' ? "bg-indigo-500/5 border-indigo-500/20 text-indigo-400" :
                          action.status === 'BACK_ORDER' ? "bg-amber-500/5 border-amber-500/20 text-amber-400" :
                            action.status === 'RECEIVED' ? "bg-green-500/5 border-green-500/20 text-green-400" :
                              "bg-brand-500/5 border-brand-500/20 text-brand-400"
                    )}>{action.status.replace('_', ' ')}</span>
                  </div>
                </motion.div>
              ))}
              {aiActions.length === 0 && (
                <div className="flex flex-col items-center justify-center h-40 opacity-20">
                  <Activity size={32} />
                  <span className="text-[10px] font-bold uppercase mt-2">Awaiting Activity</span>
                </div>
              )}
            </div>
            <button className="mt-8 w-full py-3 text-[10px] font-black uppercase tracking-[0.2em] text-white/30 border border-white/5 rounded-2xl hover:bg-white/5 transition-all">
              View Full Audit Log
            </button>
          </div>

          <GuidelinesManager orgId={orgId} />

          <div className="glass-panel p-6 rounded-3xl bg-brand-500/5 border border-brand-500/10">
            <div className="flex items-center gap-3 mb-2">
              <Clock className="text-brand-400" size={16} />
              <span className="text-[10px] font-bold text-brand-400 uppercase tracking-widest font-mono">Next ERP Sync</span>
            </div>
            <p className="text-xs text-white/50 leading-relaxed font-medium">
              Scheduled network-wide synchronization in <span className="text-white font-bold">14:02 min</span>.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Dashboard() {
  return (
    <Suspense fallback={<div className="text-white/40 text-center py-8">Loading dashboard...</div>}>
      <DashboardContent />
    </Suspense>
  );
}
