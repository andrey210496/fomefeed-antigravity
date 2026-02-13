import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  BarChart3, Users, Store, ShoppingBag, DollarSign, TrendingUp,
  Shield, Settings, LogOut, Bell, Eye, Flag, CheckCircle, XCircle,
  Search, Filter, ChevronRight, Flame, ArrowUpRight, AlertTriangle,
  UserPlus, FileText, Megaphone, MoreHorizontal
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/services/supabase';

type AdminTab = 'overview' | 'partners' | 'users' | 'content' | 'finance' | 'ads' | 'reports' | 'settings';

export default function AdminDashboard() {
  const { profile, signOut } = useAuth();
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalPartners: 0,
    totalPosts: 0,
    totalOrders: 0,
    totalRevenue: 0,
    pendingApprovals: 0,
    activePromotions: 0,
    reportedContent: 0,
  });
  const [partners, setPartners] = useState<any[]>([]);
  const [pendingPartners, setPendingPartners] = useState<any[]>([]);

  useEffect(() => {
    const fetchStats = async () => {
      const [users, partners, posts, orders] = await Promise.all([
        supabase.from('profiles').select('*', { count: 'exact', head: true }),
        supabase.from('partners').select('*', { count: 'exact', head: true }),
        supabase.from('posts').select('*', { count: 'exact', head: true }),
        supabase.from('orders').select('*', { count: 'exact', head: true }),
      ]);

      setStats({
        totalUsers: users.count || 0,
        totalPartners: partners.count || 0,
        totalPosts: posts.count || 0,
        totalOrders: orders.count || 0,
        totalRevenue: 0,
        pendingApprovals: 0,
        activePromotions: 0,
        reportedContent: 0,
      });
    };

    const fetchPartners = async () => {
      const { data } = await supabase
        .from('partners')
        .select(`*, user:profiles!partners_user_id_fkey(full_name, email)`)
        .order('created_at', { ascending: false })
        .limit(50);
      setPartners(data || []);

      const pending = (data || []).filter((p: any) => !p.is_approved);
      setPendingPartners(pending);
    };

    fetchStats();
    fetchPartners();
  }, []);

  const tabs: { id: AdminTab; label: string; icon: React.ReactNode }[] = [
    { id: 'overview', label: 'Dashboard', icon: <BarChart3 className="w-5 h-5" /> },
    { id: 'partners', label: 'Parceiros', icon: <Store className="w-5 h-5" /> },
    { id: 'users', label: 'Usuários', icon: <Users className="w-5 h-5" /> },
    { id: 'content', label: 'Conteúdo', icon: <FileText className="w-5 h-5" /> },
    { id: 'finance', label: 'Financeiro', icon: <DollarSign className="w-5 h-5" /> },
    { id: 'ads', label: 'Anúncios', icon: <Megaphone className="w-5 h-5" /> },
    { id: 'reports', label: 'Relatórios', icon: <Flag className="w-5 h-5" /> },
    { id: 'settings', label: 'Sistema', icon: <Settings className="w-5 h-5" /> },
  ];

  return (
    <div className="min-h-screen bg-dark-950">
      {/* Top bar */}
      <div className="glass border-b border-white/5 px-6 py-4 safe-top sticky top-0 z-30">
        <div className="flex items-center justify-between max-w-7xl mx-auto">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-red-500 to-brand-500 flex items-center justify-center">
              <Shield className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="font-display font-bold text-lg">Admin</h1>
              <p className="text-xs text-white/30">FomeFeed</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {pendingPartners.length > 0 && (
              <span className="badge-warning">
                <AlertTriangle className="w-3 h-3" />
                {pendingPartners.length} pendente{pendingPartners.length > 1 ? 's' : ''}
              </span>
            )}
            <button className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center">
              <Bell className="w-5 h-5 text-white/60" />
            </button>
            <button onClick={signOut} className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center">
              <LogOut className="w-5 h-5 text-white/60" />
            </button>
          </div>
        </div>
      </div>

      <div className="flex max-w-7xl mx-auto">
        {/* Sidebar */}
        <aside className="hidden lg:block w-64 border-r border-white/5 min-h-screen p-4 sticky top-[73px]">
          <nav className="space-y-1">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                  activeTab === tab.id
                    ? 'bg-gradient-to-r from-red-500/20 to-brand-500/20 text-white border border-red-500/20'
                    : 'text-white/40 hover:text-white/60 hover:bg-white/5'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            ))}
          </nav>
        </aside>

        {/* Main */}
        <main className="flex-1 p-4 lg:p-8">
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <h2 className="font-display text-2xl font-bold">Dashboard</h2>

              {/* Stats */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: 'Usuários', value: stats.totalUsers, icon: <Users className="w-5 h-5" />, color: 'text-blue-400', bg: 'bg-blue-500/10' },
                  { label: 'Parceiros', value: stats.totalPartners, icon: <Store className="w-5 h-5" />, color: 'text-emerald-400', bg: 'bg-emerald-500/10' },
                  { label: 'Publicações', value: stats.totalPosts, icon: <FileText className="w-5 h-5" />, color: 'text-purple-400', bg: 'bg-purple-500/10' },
                  { label: 'Pedidos', value: stats.totalOrders, icon: <ShoppingBag className="w-5 h-5" />, color: 'text-brand-400', bg: 'bg-brand-500/10' },
                ].map((s, i) => (
                  <motion.div
                    key={s.label}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.08 }}
                    className="card"
                  >
                    <div className={`w-10 h-10 rounded-xl ${s.bg} flex items-center justify-center ${s.color} mb-3`}>
                      {s.icon}
                    </div>
                    <p className="font-display text-2xl font-bold">{s.value}</p>
                    <p className="text-xs text-white/30 mt-1">{s.label}</p>
                  </motion.div>
                ))}
              </div>

              {/* Pending approvals */}
              {pendingPartners.length > 0 && (
                <div className="card border-amber-500/20">
                  <div className="flex items-center gap-2 mb-4">
                    <AlertTriangle className="w-5 h-5 text-amber-400" />
                    <h3 className="font-display font-semibold text-lg">Aprovações pendentes</h3>
                  </div>
                  <div className="space-y-3">
                    {pendingPartners.map((p: any) => (
                      <div key={p.id} className="flex items-center justify-between p-3 rounded-xl bg-white/3">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-amber-500/10 flex items-center justify-center text-amber-400 font-bold">
                            {p.business_name?.[0]}
                          </div>
                          <div>
                            <p className="font-medium text-sm">{p.business_name}</p>
                            <p className="text-xs text-white/30">{p.user?.email} • {p.category}</p>
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <button className="w-9 h-9 rounded-xl bg-emerald-500/10 flex items-center justify-center hover:bg-emerald-500/20 transition-colors">
                            <CheckCircle className="w-5 h-5 text-emerald-400" />
                          </button>
                          <button className="w-9 h-9 rounded-xl bg-red-500/10 flex items-center justify-center hover:bg-red-500/20 transition-colors">
                            <XCircle className="w-5 h-5 text-red-400" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* All partners */}
              <div className="card">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-display font-semibold text-lg">Parceiros</h3>
                  <div className="flex items-center gap-2">
                    <div className="relative">
                      <Search className="w-4 h-4 text-white/30 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        placeholder="Buscar..."
                        className="bg-white/5 border border-white/5 rounded-xl pl-9 pr-4 py-2 text-sm text-white placeholder:text-white/20 focus:outline-none focus:border-brand-500/30 w-48"
                      />
                    </div>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-white/30 text-xs border-b border-white/5">
                        <th className="text-left py-3 px-2 font-medium">Comércio</th>
                        <th className="text-left py-3 px-2 font-medium">Categoria</th>
                        <th className="text-left py-3 px-2 font-medium">Status</th>
                        <th className="text-left py-3 px-2 font-medium">Plano</th>
                        <th className="text-right py-3 px-2 font-medium">Ações</th>
                      </tr>
                    </thead>
                    <tbody>
                      {partners.map((p: any) => (
                        <tr key={p.id} className="border-b border-white/3 hover:bg-white/3 transition-colors">
                          <td className="py-3 px-2">
                            <div className="flex items-center gap-2">
                              <div className="w-8 h-8 rounded-lg bg-brand-500/10 flex items-center justify-center text-xs font-bold text-brand-400">
                                {p.business_name?.[0]}
                              </div>
                              <div>
                                <p className="font-medium">{p.business_name}</p>
                                <p className="text-xs text-white/20">{p.user?.email}</p>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-2 text-white/40">{p.category}</td>
                          <td className="py-3 px-2">
                            {p.is_approved ? (
                              <span className="badge-success">Aprovado</span>
                            ) : (
                              <span className="badge-warning">Pendente</span>
                            )}
                          </td>
                          <td className="py-3 px-2 text-white/40 capitalize">{p.subscription_plan || 'free'}</td>
                          <td className="py-3 px-2 text-right">
                            <button className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center hover:bg-white/10">
                              <MoreHorizontal className="w-4 h-4 text-white/40" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {activeTab !== 'overview' && (
            <div className="card text-center py-16">
              <Settings className="w-16 h-16 text-white/10 mx-auto mb-4 animate-spin" style={{ animationDuration: '8s' }} />
              <h3 className="font-display text-xl font-bold text-white/40">Módulo: {tabs.find(t => t.id === activeTab)?.label}</h3>
              <p className="text-white/20 text-sm mt-2">Funcionalidade completa disponível após deploy</p>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
