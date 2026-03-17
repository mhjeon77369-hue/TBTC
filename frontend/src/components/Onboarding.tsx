import { useState, useEffect } from 'react';
import { ChevronRight, X, CheckCircle } from 'lucide-react';

interface OnboardingStep {
  id: string;
  title: string;
  description: string;
  target: string;
  position: 'top' | 'bottom' | 'left' | 'right';
  action?: string;
}

const ONBOARDING_STEPS: OnboardingStep[] = [
  {
    id: 'welcome',
    title: '欢迎使用 LiquidationShield',
    description: '实时监控您的 DeFi 头寸，防止清算风险。让我们开始吧！',
    target: 'body',
    position: 'bottom',
  },
  {
    id: 'connect-wallet',
    title: '连接您的钱包',
    description: '点击右上角的"Connect"按钮连接 MetaMask 钱包。',
    target: '[data-onboarding="connect-btn"]',
    position: 'bottom',
    action: 'connect',
  },
  {
    id: 'enter-address',
    title: '输入钱包地址',
    description: '输入您的以太坊地址或连接后自动填充。',
    target: '[data-onboarding="address-input"]',
    position: 'bottom',
    action: 'input',
  },
  {
    id: 'analyze-risk',
    title: '分析风险',
    description: '点击"Analyze"按钮分析您的清算风险。',
    target: '[data-onboarding="analyze-btn"]',
    position: 'bottom',
    action: 'analyze',
  },
  {
    id: 'view-dashboard',
    title: '查看仪表板',
    description: '实时显示您的健康因子、抵押品、债务和 LTV。',
    target: '[data-onboarding="dashboard"]',
    position: 'top',
  },
  {
    id: 'view-strategies',
    title: '查看保护策略',
    description: '切换到"Strategies"标签查看优化方案。',
    target: '[data-onboarding="strategies-tab"]',
    position: 'bottom',
    action: 'strategies',
  },
  {
    id: 'execute-strategy',
    title: '执行策略',
    description: '选择最优策略并点击"Execute Strategy"执行保护。',
    target: '[data-onboarding="execute-btn"]',
    position: 'top',
    action: 'execute',
  },
  {
    id: 'complete',
    title: '完成！',
    description: '您已掌握 LiquidationShield 的基本操作。现在可以独立使用了。',
    target: 'body',
    position: 'bottom',
  },
];

export function Onboarding() {
  const [currentStep, setCurrentStep] = useState(0);
  const [isVisible, setIsVisible] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);
  const [position, setPosition] = useState({ top: 0, left: 0 });

  useEffect(() => {
    const hasSeenOnboarding = localStorage.getItem('onboarding-completed');
    if (!hasSeenOnboarding) {
      setIsVisible(true);
    }
  }, []);

  useEffect(() => {
    if (!hasStarted || !isVisible) return;

    const step = ONBOARDING_STEPS[currentStep];
    const element = document.querySelector(step.target);

    if (element && step.target !== 'body') {
      const rect = element.getBoundingClientRect();
      const offset = 16;

      switch (step.position) {
        case 'bottom':
          setPosition({
            top: rect.bottom + offset,
            left: rect.left + rect.width / 2,
          });
          break;
        case 'top':
          setPosition({
            top: rect.top - offset,
            left: rect.left + rect.width / 2,
          });
          break;
        case 'left':
          setPosition({
            top: rect.top + rect.height / 2,
            left: rect.left - offset,
          });
          break;
        case 'right':
          setPosition({
            top: rect.top + rect.height / 2,
            left: rect.right + offset,
          });
          break;
      }
    }
  }, [currentStep, hasStarted, isVisible]);

  const handleNext = () => {
    if (currentStep < ONBOARDING_STEPS.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      handleComplete();
    }
  };

  const handleSkip = () => {
    handleComplete();
  };

  const handleComplete = () => {
    localStorage.setItem('onboarding-completed', 'true');
    setIsVisible(false);
    setHasStarted(false);
  };

  const handleStart = () => {
    setHasStarted(true);
  };

  if (!isVisible) return null;

  const step = ONBOARDING_STEPS[currentStep];
  const isLastStep = currentStep === ONBOARDING_STEPS.length - 1;

  return (
    <>
      {/* 背景遮罩 */}
      {hasStarted && (
        <div
          className="fixed inset-0 bg-black/50 z-40 pointer-events-none"
          style={{
            clipPath: step.target === 'body' ? 'none' : 'circle(200px at center)',
          }}
        />
      )}

      {/* 引导气泡 */}
      {hasStarted && (
        <div
          className="fixed bg-white rounded-xl shadow-2xl p-6 z-50 max-w-sm"
          style={{
            top: `${position.top}px`,
            left: `${position.left}px`,
            transform: 'translate(-50%, -100%)',
          }}
        >
          <div className="flex items-start justify-between mb-3">
            <h3 className="font-bold text-lg text-gray-900">{step.title}</h3>
            <button
              onClick={handleSkip}
              className="text-gray-400 hover:text-gray-600"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <p className="text-gray-600 text-sm mb-4">{step.description}</p>

          <div className="flex items-center justify-between">
            <div className="flex gap-1">
              {ONBOARDING_STEPS.map((_, idx) => (
                <div
                  key={idx}
                  className={`h-1 w-2 rounded-full ${
                    idx <= currentStep ? 'bg-blue-500' : 'bg-gray-300'
                  }`}
                />
              ))}
            </div>

            <button
              onClick={handleNext}
              className="flex items-center gap-2 px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg text-sm font-medium transition-all"
            >
              {isLastStep ? (
                <>
                  <CheckCircle className="w-4 h-4" />
                  完成
                </>
              ) : (
                <>
                  下一步
                  <ChevronRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* 初始提示 */}
      {!hasStarted && (
        <div className="fixed bottom-8 right-8 z-50 max-w-sm">
          <div className="bg-gradient-to-r from-blue-500 to-purple-600 rounded-xl shadow-2xl p-6 text-white">
            <h3 className="font-bold text-lg mb-2">👋 首次使用？</h3>
            <p className="text-sm mb-4 opacity-90">
              让我们通过交互式引导快速了解如何使用 LiquidationShield。
            </p>
            <div className="flex gap-3">
              <button
                onClick={handleStart}
                className="flex-1 px-4 py-2 bg-white text-blue-600 rounded-lg font-medium hover:bg-gray-100 transition-all"
              >
                开始引导
              </button>
              <button
                onClick={handleSkip}
                className="px-4 py-2 bg-white/20 hover:bg-white/30 rounded-lg font-medium transition-all"
              >
                跳过
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
