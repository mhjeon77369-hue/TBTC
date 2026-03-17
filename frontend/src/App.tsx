import { useState } from 'react';
import { Wallet, Shield, TrendingDown, AlertTriangle, Activity, Loader2, ArrowRight, CheckCircle, XCircle, Send } from 'lucide-react';
import axios from 'axios';
import { useTransaction } from './hooks/useTransaction';
import { useLanguage } from './hooks/useLanguage';
import { Onboarding } from './components/Onboarding';
import { LanguageSwitcher } from './components/LanguageSwitcher';
import { ShareReward } from './components/ShareReward';

const API_BASE = 'http://localhost:3000';

interface RiskData {
  userAddress: string;
  healthFactor: number;
  totalCollateral: number;
  totalDebt: number;
  currentLTV: number;
  riskLevel: string;
}

interface Strategy {
  id: string;
  name: string;
  description: string;
  totalCost: number;
  newLTV: number;
  newHealthFactor: number;
  savingsAmount: number;
  complexity: string;
  successRate: number;
}

export default function App() {
  const [address, setAddress] = useState('');
  const [loading, setLoading] = useState(false);
  const [riskData, setRiskData] = useState<RiskData | null>(null);
  const [strategies, setStrategies] = useState<Strategy[]>([]);
  const [error, setError] = useState('');
  const [connected, setConnected] = useState(false);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'strategies'>('dashboard');
  const [txResult, setTxResult] = useState<any>(null);
  const { executeTransaction, txLoading } = useTransaction();
  const { language, changeLanguage, t } = useLanguage();

  const connectWallet = async () => {
    if (typeof window.ethereum !== 'undefined') {
      try {
        const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
        if (accounts.length > 0) {
          setAddress(accounts[0]);
          setConnected(true);
        }
      } catch {
        setError('Failed to connect wallet');
      }
    } else {
      setError('Please install MetaMask');
    }
  };

  const analyzeRisk = async () => {
    if (!address) {
      setError('Please connect wallet first');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const [riskRes, strategiesRes] = await Promise.all([
        axios.get(`${API_BASE}/api/risk/${address}`),
        axios.get(`${API_BASE}/api/strategies/${address}`).catch(() => ({ data: { data: { strategies: [] } } }))
      ]);
      setRiskData(riskRes.data.data);
      setStrategies(strategiesRes.data?.data?.strategies || []);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Analysis failed. Make sure backend is running.');
    } finally {
      setLoading(false);
    }
  };

  const executeStrategy = async (strategy: Strategy) => {
    if (!connected) {
      setError('Please connect wallet first');
      return;
    }
    const result = await executeTransaction(strategy.id, strategy);
    setTxResult(result);
    if (result?.status === 'success') {
      setError('');
    } else {
      setError(result?.message || 'Transaction failed');
    }
  };

  const getRiskColor = (level: string) => {
    switch (level?.toLowerCase()) {
      case 'safe': return 'text-green-400';
      case 'moderate': return 'text-yellow-400';
      case 'high': return 'text-orange-400';
      case 'critical': return 'text-red-500';
      default: return 'text-gray-400';
    }
  };

  const getRiskBg = (level: string) => {
    switch (level?.toLowerCase()) {
      case 'safe': return 'from-green-500/20 to-green-600/10';
      case 'moderate': return 'from-yellow-500/20 to-yellow-600/10';
      case 'high': return 'from-orange-500/20 to-orange-600/10';
      case 'critical': return 'from-red-500/20 to-red-600/10';
      default: return 'from-gray-500/20 to-gray-600/10';
    }
  };

  const getRiskBorder = (level: string) => {
    switch (level?.toLowerCase()) {
      case 'safe': return 'border-green-500/30';
      case 'moderate': return 'border-yellow-500/30';
      case 'high': return 'border-orange-500/30';
      case 'critical': return 'border-red-500/30';
      default: return 'border-gray-500/30';
    }
  };

  return (
    <div className="min-h-screen bg-black text-white">
      <Onboarding />
      
      {/* Header */}
      <header className="border-b border-white/10 backdrop-blur-xl bg-black/50 sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
              <Shield className="w-5 h-5 text-white" />
            </div>
            <div>
              <span className="text-lg font-bold">{t('header.title')}</span>
              <span className="text-xs text-gray-500 ml-2">{t('header.subtitle')}</span>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <LanguageSwitcher currentLanguage={language} onLanguageChange={changeLanguage} />
            <button
              data-onboarding="connect-btn"
              onClick={connectWallet}
              className="flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/20 border border-white/10 rounded-lg transition-all"
            >
              <Wallet className="w-4 h-4" />
              {connected ? (
                <span className="text-sm">{address.slice(0, 6)}...{address.slice(-4)}</span>
              ) : (
                <span className="text-sm">{t('header.connect')}</span>
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-8">
        {/* Hero */}
        <div className="text-center mb-12">
          <h1 className="text-4xl md:text-5xl font-bold mb-4 bg-gradient-to-r from-white via-gray-200 to-gray-400 bg-clip-text text-transparent">
            {t('hero.title')}
          </h1>
          <p className="text-gray-400 text-lg max-w-2xl mx-auto">
            {t('hero.description')}
          </p>
        </div>

        {/* Search */}
        <div className="max-w-2xl mx-auto mb-12">
          <div className="flex gap-3">
            <input
              data-onboarding="address-input"
              type="text"
              placeholder={t('search.placeholder')}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="flex-1 px-4 py-3 bg-white/5 border border-white/10 rounded-xl focus:outline-none focus:border-blue-500/50 text-white placeholder-gray-500"
            />
            <button
              data-onboarding="analyze-btn"
              onClick={analyzeRisk}
              disabled={loading || !address}
              className="px-6 py-3 bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 disabled:opacity-50 disabled:cursor-not-allowed rounded-xl flex items-center gap-2 font-medium transition-all"
            >
              {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Activity className="w-5 h-5" />}
              {t('search.analyze')}
            </button>
          </div>
        </div>

        {/* Error */}
        {error && (
          <div className="max-w-2xl mx-auto mb-8 p-4 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 text-center">
            {error}
          </div>
        )}

        {/* Transaction Result */}
        {txResult && (
          <div className={`max-w-2xl mx-auto mb-8 p-4 rounded-xl border flex items-start gap-3 ${
            txResult.status === 'success' 
              ? 'bg-green-500/10 border-green-500/20 text-green-400' 
              : 'bg-red-500/10 border-red-500/20 text-red-400'
          }`}>
            {txResult.status === 'success' ? (
              <CheckCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
            ) : (
              <XCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
            )}
            <div className="flex-1">
              <div className="font-semibold">{txResult.message}</div>
              {txResult.hash && (
                <div className="text-xs mt-1 opacity-75">
                  Hash: {txResult.hash.slice(0, 10)}...{txResult.hash.slice(-8)}
                </div>
              )}
            </div>
            <button
              onClick={() => setTxResult(null)}
              className="text-xs opacity-50 hover:opacity-100"
            >
              ✕
            </button>
          </div>
        )}

        {/* Results */}
        {riskData && (
          <div className="space-y-6">
            {/* Stats Grid */}
            <div data-onboarding="dashboard" className="grid md:grid-cols-4 gap-4">
              <div className={`bg-gradient-to-br ${getRiskBg(riskData.riskLevel)} border ${getRiskBorder(riskData.riskLevel)} rounded-2xl p-6`}>
                <div className="flex items-center gap-2 mb-3 text-gray-400">
                  <Activity className="w-4 h-4" />
                  <span className="text-sm">{t('dashboard.healthFactor')}</span>
                </div>
                <div className="text-3xl font-bold">{riskData.healthFactor.toFixed(2)}</div>
                <div className={`text-sm mt-2 ${riskData.healthFactor < 1 ? 'text-red-400' : 'text-green-400'}`}>
                  {riskData.healthFactor < 1 ? t('dashboard.atRisk') : t('dashboard.safe')}
                </div>
              </div>

              <div className="bg-white/5 border border-white/10 rounded-2xl p-6">
                <div className="flex items-center gap-2 mb-3 text-gray-400">
                  <TrendingDown className="w-4 h-4" />
                  <span className="text-sm">{t('dashboard.collateral')}</span>
                </div>
                <div className="text-3xl font-bold">${riskData.totalCollateral.toLocaleString()}</div>
                <div className="text-sm text-gray-500 mt-2">{t('dashboard.totalValue')}</div>
              </div>

              <div className="bg-white/5 border border-white/10 rounded-2xl p-6">
                <div className="flex items-center gap-2 mb-3 text-gray-400">
                  <AlertTriangle className="w-4 h-4" />
                  <span className="text-sm">{t('dashboard.debt')}</span>
                </div>
                <div className="text-3xl font-bold">${riskData.totalDebt.toLocaleString()}</div>
                <div className="text-sm text-gray-500 mt-2">{t('dashboard.totalValue')}</div>
              </div>

              <div className="bg-white/5 border border-white/10 rounded-2xl p-6">
                <div className="flex items-center gap-2 mb-3 text-gray-400">
                  <Shield className="w-4 h-4" />
                  <span className="text-sm">{t('dashboard.ltv')}</span>
                </div>
                <div className="text-3xl font-bold">{(riskData.currentLTV * 100).toFixed(1)}%</div>
                <div className={`text-sm mt-2 ${getRiskColor(riskData.riskLevel)}`}>
                  {riskData.riskLevel}
                </div>
              </div>
            </div>

            {/* Share Reward Button */}
            <div className="flex justify-center mt-6">
              <ShareReward 
                userAddress={address} 
                healthFactor={riskData.healthFactor}
                riskLevel={riskData.riskLevel}
              />
            </div>

            {/* Tabs */}
            <div className="flex gap-2 border-b border-white/10 pb-4 mt-6">
              <button
                onClick={() => setActiveTab('dashboard')}
                className={`px-4 py-2 rounded-lg transition-all ${activeTab === 'dashboard' ? 'bg-white/10 text-white' : 'text-gray-400 hover:text-white'}`}
              >
                {t('tabs.dashboard')}
              </button>
              <button
                data-onboarding="strategies-tab"
                onClick={() => setActiveTab('strategies')}
                className={`px-4 py-2 rounded-lg transition-all ${activeTab === 'strategies' ? 'bg-white/10 text-white' : 'text-gray-400 hover:text-white'}`}
              >
                {t('tabs.strategies')} ({strategies.length})
              </button>
            </div>

            {/* Strategies */}
            {activeTab === 'strategies' && strategies.length > 0 && (
              <div className="grid md:grid-cols-2 gap-4">
                {strategies.map((strategy, index) => (
                  <div
                    key={strategy.id}
                    className="bg-white/5 border border-white/10 rounded-2xl p-6 hover:border-blue-500/30 transition-all cursor-pointer group"
                  >
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-sm font-bold">
                          {index + 1}
                        </div>
                        <div>
                          <h3 className="font-semibold">{strategy.name}</h3>
                          <p className="text-gray-500 text-sm">{strategy.description}</p>
                        </div>
                      </div>
                      <ArrowRight className="w-5 h-5 text-gray-500 group-hover:text-white group-hover:translate-x-1 transition-all" />
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4 pt-4 border-t border-white/10">
                      <div>
                        <div className="text-gray-500 text-xs">{t('strategies.cost')}</div>
                        <div className="font-semibold">${strategy.totalCost.toFixed(2)}</div>
                      </div>
                      <div>
                        <div className="text-gray-500 text-xs">{t('strategies.newHealth')}</div>
                        <div className="font-semibold text-green-400">{strategy.newHealthFactor.toFixed(2)}</div>
                      </div>
                      <div>
                        <div className="text-gray-500 text-xs">{t('strategies.successRate')}</div>
                        <div className="font-semibold">{(strategy.successRate * 100).toFixed(0)}%</div>
                      </div>
                      <div>
                        <div className="text-gray-500 text-xs">{t('strategies.savings')}</div>
                        <div className="font-semibold text-green-400">${strategy.savingsAmount.toFixed(2)}</div>
                      </div>
                    </div>

                    <button
                      data-onboarding="execute-btn"
                      onClick={() => executeStrategy(strategy)}
                      disabled={txLoading || !connected}
                      className="w-full mt-4 px-4 py-2 bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg flex items-center justify-center gap-2 font-medium transition-all"
                    >
                      {txLoading ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          {t('strategies.executing')}
                        </>
                      ) : (
                        <>
                          <Send className="w-4 h-4" />
                          {t('strategies.execute')}
                        </>
                      )}
                    </button>
                  </div>
                ))}
              </div>
            )}

            {activeTab === 'strategies' && strategies.length === 0 && (
              <div className="text-center py-12 text-gray-500">
                {t('strategies.noStrategies')}
              </div>
            )}
          </div>
        )}

        {/* Empty State */}
        {!riskData && !loading && (
          <div className="text-center py-16">
            <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-white/5 flex items-center justify-center">
              <Shield className="w-10 h-10 text-gray-600" />
            </div>
            <h3 className="text-xl font-semibold mb-2">{t('empty.title')}</h3>
            <p className="text-gray-500">{t('empty.description')}</p>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-white/10 py-8 mt-12">
        <div className="max-w-6xl mx-auto px-4 text-center text-gray-500 text-sm">
          <p>{t('footer.copyright')} | {t('footer.commission')}: 0x03BB28A1f6b2E1CEE1E841b5f114235ECACd1FFa</p>
        </div>
      </footer>
    </div>
  );
}
