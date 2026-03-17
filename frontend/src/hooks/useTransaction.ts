import { useState } from 'react';
import { ethers } from 'ethers';

interface TransactionResult {
  hash: string;
  status: 'pending' | 'success' | 'failed';
  message: string;
}

export function useTransaction() {
  const [txLoading, setTxLoading] = useState(false);
  const [txError, setTxError] = useState('');

  const executeTransaction = async (
    strategyId: string,
    strategyData: any
  ): Promise<TransactionResult | null> => {
    setTxLoading(true);
    setTxError('');

    try {
      if (!window.ethereum) {
        throw new Error('MetaMask not found');
      }

      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      const userAddress = await signer.getAddress();

      // Call backend to get transaction data
      const txDataRes = await fetch('http://localhost:3000/api/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userAddress,
          strategyId,
          strategyData
        })
      });

      if (!txDataRes.ok) {
        throw new Error('Failed to prepare transaction');
      }

      const { data: txData } = await txDataRes.json();

      // Sign and send transaction
      const tx = await signer.sendTransaction({
        to: txData.to,
        data: txData.data,
        value: txData.value || '0'
      });

      const receipt = await tx.wait();

      return {
        hash: tx.hash,
        status: receipt?.status === 1 ? 'success' : 'failed',
        message: receipt?.status === 1 ? 'Transaction successful' : 'Transaction failed'
      };
    } catch (err: any) {
      const message = err.message || 'Transaction failed';
      setTxError(message);
      return {
        hash: '',
        status: 'failed',
        message
      };
    } finally {
      setTxLoading(false);
    }
  };

  return { executeTransaction, txLoading, txError };
}
