import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Eye, EyeOff, ChefHat, Store, Shield, ArrowRight, Flame } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { isValidEmail, isStrongPassword, sanitizeText } from '@/utils/security';
import type { UserRole } from '@/types';

type AuthTab = 'customer' | 'partner' | 'admin';
type AuthMode = 'login' | 'register';

export default function LoginPage() {
  const navigate = useNavigate();
  const { signIn, signUp, signInWithGoogle } = useAuth();

  const [activeTab, setActiveTab] = useState<AuthTab>('customer');
  const [mode, setMode] = useState<AuthMode>('login');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [businessName, setBusinessName] = useState('');

  const tabs: { id: AuthTab; label: string; icon: React.ReactNode; role: UserRole }[] = [
    { id: 'customer', label: 'Cliente', icon: <Flame className="w-4 h-4" />, role: 'customer' },
    { id: 'partner', label: 'Parceiro', icon: <Store className="w-4 h-4" />, role: 'partner' },
    { id: 'admin', label: 'Admin', icon: <Shield className="w-4 h-4" />, role: 'admin' },
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const cleanEmail = sanitizeText(email).toLowerCase();
      
      if (!isValidEmail(cleanEmail)) {
        throw new Error('Email inválido.');
      }

      if (mode === 'register') {
        const passwordCheck = isStrongPassword(password);
        if (!passwordCheck.valid) {
          throw new Error(`Senha fraca: ${passwordCheck.errors.join(', ')}`);
        }

        const cleanName = sanitizeText(fullName);
        if (cleanName.length < 2) {
          throw new Error('Nome deve ter pelo menos 2 caracteres.');
        }

        const role = tabs.find((t) => t.id === activeTab)!.role;
        await signUp(cleanEmail, password, cleanName, role);
        setError('');
        // Show success message or redirect
      } else {
        await signIn(cleanEmail, password);
        
        // Redirect based on tab
        if (activeTab === 'admin') {
          navigate('/admin');
        } else if (activeTab === 'partner') {
          navigate('/partner');
        } else {
          navigate('/feed');
        }
      }
    } catch (err: any) {
      setError(err.message || 'Erro inesperado. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-dark-950 flex flex-col items-center justify-center px-4 relative overflow-hidden">
      {/* Background effects */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-20%] left-[-10%] w-[500px] h-[500px] rounded-full bg-brand-500/5 blur-[120px]" />
        <div className="absolute bottom-[-20%] right-[-10%] w-[400px] h-[400px] rounded-full bg-fire-500/5 blur-[100px]" />
        <div className="absolute top-[40%] left-[60%] w-[300px] h-[300px] rounded-full bg-brand-700/3 blur-[80px]" />
      </div>

      {/* Logo */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="mb-8 text-center relative z-10"
      >
        <div className="inline-flex items-center gap-3 mb-3">
          <div className="w-12 h-12 rounded-2xl gradient-brand flex items-center justify-center shadow-lg shadow-brand-500/25">
            <Flame className="w-7 h-7 text-white" />
          </div>
          <h1 className="font-display text-4xl font-bold gradient-brand-text">FomeFeed</h1>
        </div>
        <p className="text-white/40 font-body text-sm tracking-wide">Sabores que conectam</p>
      </motion.div>

      {/* Auth Card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, delay: 0.1 }}
        className="w-full max-w-md glass rounded-3xl p-8 relative z-10"
      >
        {/* Tabs */}
        <div className="flex gap-1 bg-dark-900/50 rounded-2xl p-1 mb-6">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => {
                setActiveTab(tab.id);
                setError('');
              }}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-sm font-medium transition-all duration-300 ${
                activeTab === tab.id
                  ? 'gradient-brand text-white shadow-lg shadow-brand-500/20'
                  : 'text-white/40 hover:text-white/60'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        {/* Mode Toggle */}
        <div className="flex items-center justify-center gap-4 mb-6">
          <button
            onClick={() => { setMode('login'); setError(''); }}
            className={`text-sm font-medium transition-colors ${
              mode === 'login' ? 'text-white' : 'text-white/30 hover:text-white/50'
            }`}
          >
            Entrar
          </button>
          <div className="w-px h-4 bg-white/10" />
          <button
            onClick={() => { setMode('register'); setError(''); }}
            className={`text-sm font-medium transition-colors ${
              mode === 'register' ? 'text-white' : 'text-white/30 hover:text-white/50'
            }`}
          >
            Criar conta
          </button>
        </div>

        {/* Error */}
        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="mb-4 p-3 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 text-sm"
            >
              {error}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <AnimatePresence mode="wait">
            {mode === 'register' && (
              <motion.div
                key="name-field"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="space-y-4"
              >
                <div>
                  <label className="block text-xs text-white/40 mb-1.5 ml-1">
                    {activeTab === 'partner' ? 'Seu nome completo' : 'Nome completo'}
                  </label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Seu nome"
                    className="input-field"
                    required
                    maxLength={100}
                    autoComplete="name"
                  />
                </div>

                {activeTab === 'partner' && (
                  <div>
                    <label className="block text-xs text-white/40 mb-1.5 ml-1">
                      Nome do estabelecimento
                    </label>
                    <input
                      type="text"
                      value={businessName}
                      onChange={(e) => setBusinessName(e.target.value)}
                      placeholder="Ex: Lanchonete do Zezinho"
                      className="input-field"
                      required
                      maxLength={100}
                    />
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          <div>
            <label className="block text-xs text-white/40 mb-1.5 ml-1">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="seu@email.com"
              className="input-field"
              required
              maxLength={254}
              autoComplete="email"
            />
          </div>

          <div>
            <label className="block text-xs text-white/40 mb-1.5 ml-1">Senha</label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="input-field pr-12"
                required
                minLength={8}
                maxLength={128}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-white/30 hover:text-white/60 transition-colors"
              >
                {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
          </div>

          {mode === 'login' && (
            <div className="text-right">
              <button type="button" className="text-xs text-brand-400 hover:text-brand-300 transition-colors">
                Esqueceu a senha?
              </button>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="btn-primary w-full flex items-center justify-center gap-2 py-3.5"
          >
            {loading ? (
              <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <>
                <span>{mode === 'login' ? 'Entrar' : 'Criar conta'}</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        {/* Divider */}
        {activeTab === 'customer' && (
          <>
            <div className="flex items-center gap-4 my-6">
              <div className="flex-1 h-px bg-white/10" />
              <span className="text-xs text-white/30">ou</span>
              <div className="flex-1 h-px bg-white/10" />
            </div>

            <button
              onClick={signInWithGoogle}
              className="btn-secondary w-full flex items-center justify-center gap-3 py-3"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" />
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
              </svg>
              <span className="text-sm">Continuar com Google</span>
            </button>
          </>
        )}
      </motion.div>

      {/* Footer */}
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.5 }}
        className="mt-6 text-xs text-white/20 text-center relative z-10"
      >
        Ao continuar, você concorda com nossos Termos de Uso e Política de Privacidade
      </motion.p>
    </div>
  );
}
