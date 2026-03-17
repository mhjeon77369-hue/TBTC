import { useState } from 'react';
import { Share2, Copy, Check, Twitter, MessageCircle, Link2 } from 'lucide-react';

interface ShareRewardProps {
  userAddress: string;
  healthFactor: number;
  riskLevel: string;
}

export function ShareReward({ userAddress, healthFactor, riskLevel }: ShareRewardProps) {
  const [copied, setCopied] = useState(false);
  const [showModal, setShowModal] = useState(false);

  const referralLink = `https://liquidationshield.io?ref=${userAddress}`;
  const shareText = `我用 LiquidationShield 保护了我的 DeFi 资产！健康因子: ${healthFactor.toFixed(2)}, 风险等级: ${riskLevel}。加入我们吧！`;

  const handleCopy = () => {
    navigator.clipboard.writeText(referralLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleTwitterShare = () => {
    const url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(referralLink)}`;
    window.open(url, '_blank');
  };

  const handleTelegramShare = () => {
    const url = `https://t.me/share/url?url=${encodeURIComponent(referralLink)}&text=${encodeURIComponent(shareText)}`;
    window.open(url, '_blank');
  };

  const handleWhatsAppShare = () => {
    const url = `https://wa.me/?text=${encodeURIComponent(shareText + ' ' + referralLink)}`;
    window.open(url, '_blank');
  };

  return (
    <>
      <button
        onClick={() => setShowModal(true)}
        className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 rounded-lg text-white font-medium transition-all"
      >
        <Share2 className="w-4 h-4" />
        分享赚奖励
      </button>

      {showModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-gray-900 rounded-2xl p-8 max-w-md w-full border border-white/10">
            <h3 className="text-2xl font-bold mb-2 text-white">分享赚奖励</h3>
            <p className="text-gray-400 mb-6">邀请朋友使用 LiquidationShield，每成功邀请 1 人获得 50 积分！</p>

            {/* Referral Link */}
            <div className="mb-6">
              <label className="text-sm text-gray-400 mb-2 block">您的推荐链接</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={referralLink}
                  readOnly
                  className="flex-1 px-3 py-2 bg-white/5 border border-white/10 rounded-lg text-white text-sm"
                />
                <button
                  onClick={handleCopy}
                  className="px-3 py-2 bg-white/10 hover:bg-white/20 rounded-lg transition-all"
                >
                  {copied ? (
                    <Check className="w-4 h-4 text-green-400" />
                  ) : (
                    <Copy className="w-4 h-4 text-gray-400" />
                  )}
                </button>
              </div>
            </div>

            {/* Share Buttons */}
            <div className="space-y-3 mb-6">
              <button
                onClick={handleTwitterShare}
                className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-[#1DA1F2] hover:bg-[#1a8cd8] rounded-lg text-white font-medium transition-all"
              >
                <Twitter className="w-4 h-4" />
                分享到 Twitter
              </button>

              <button
                onClick={handleTelegramShare}
                className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-[#0088cc] hover:bg-[#0077b5] rounded-lg text-white font-medium transition-all"
              >
                <MessageCircle className="w-4 h-4" />
                分享到 Telegram
              </button>

              <button
                onClick={handleWhatsAppShare}
                className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-[#25D366] hover:bg-[#20ba5a] rounded-lg text-white font-medium transition-all"
              >
                <MessageCircle className="w-4 h-4" />
                分享到 WhatsApp
              </button>
            </div>

            {/* Rewards Info */}
            <div className="bg-white/5 border border-white/10 rounded-lg p-4 mb-6">
              <h4 className="font-semibold text-white mb-3">奖励规则</h4>
              <ul className="space-y-2 text-sm text-gray-400">
                <li>✓ 邀请 1 人：+50 积分</li>
                <li>✓ 邀请 5 人：+300 积分 + 青铜徽章</li>
                <li>✓ 邀请 10 人：+1000 积分 + 白银徽章</li>
                <li>✓ 邀请 20 人：+3000 积分 + 黄金徽章</li>
              </ul>
            </div>

            {/* Close Button */}
            <button
              onClick={() => setShowModal(false)}
              className="w-full px-4 py-2 bg-white/10 hover:bg-white/20 rounded-lg text-white font-medium transition-all"
            >
              关闭
            </button>
          </div>
        </div>
      )}
    </>
  );
}
