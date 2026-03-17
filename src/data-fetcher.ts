import axios from 'axios';
import { AAVE_V3_SUBGRAPH, VENUS_SUBGRAPH } from './config';
import { UserPosition, BorrowedReserve, Collateral } from './types';

/**
 * 从 TheGraph 获取用户在 Aave V3 的头寸
 */
export async function fetchAavePositions(userAddress: string): Promise<UserPosition | null> {
  const query = `
    query {
      users(where: { id: "${userAddress.toLowerCase()}" }) {
        id
        borrowedReserves {
          currentVariableDebt
          reserve {
            symbol
            decimals
            id
          }
        }
        collaterals {
          reserve {
            symbol
            decimals
            id
          }
          underlyingBalance
        }
      }
    }
  `;

  try {
    const response = await axios.post(AAVE_V3_SUBGRAPH, { query });
    const users = response.data.data?.users;

    if (!users || users.length === 0) {
      return null;
    }

    const user = users[0];
    const borrowedReserves: BorrowedReserve[] = (user.borrowedReserves || []).map((br: any) => ({
      symbol: br.reserve.symbol,
      decimals: br.reserve.decimals,
      amount: br.currentVariableDebt,
      amountUSD: 0, // 稍后计算
    }));

    const collaterals: Collateral[] = (user.collaterals || []).map((c: any) => ({
      symbol: c.reserve.symbol,
      decimals: c.reserve.decimals,
      amount: c.underlyingBalance,
      amountUSD: 0, // 稍后计算
    }));

    return {
      userAddress,
      protocol: 'aave',
      borrowedReserves,
      collaterals,
    };
  } catch (error) {
    console.error('Error fetching Aave positions:', error);
    return null;
  }
}

/**
 * 从 TheGraph 获取用户在 Venus 的头寸
 */
export async function fetchVenusPositions(userAddress: string): Promise<UserPosition | null> {
  const query = `
    query {
      users(where: { id: "${userAddress.toLowerCase()}" }) {
        id
        borrowedReserves {
          currentVariableDebt
          reserve {
            symbol
            decimals
            id
          }
        }
        collaterals {
          reserve {
            symbol
            decimals
            id
          }
          underlyingBalance
        }
      }
    }
  `;

  try {
    const response = await axios.post(VENUS_SUBGRAPH, { query });
    const users = response.data.data?.users;

    if (!users || users.length === 0) {
      return null;
    }

    const user = users[0];
    const borrowedReserves: BorrowedReserve[] = (user.borrowedReserves || []).map((br: any) => ({
      symbol: br.reserve.symbol,
      decimals: br.reserve.decimals,
      amount: br.currentVariableDebt,
      amountUSD: 0,
    }));

    const collaterals: Collateral[] = (user.collaterals || []).map((c: any) => ({
      symbol: c.reserve.symbol,
      decimals: c.reserve.decimals,
      amount: c.underlyingBalance,
      amountUSD: 0,
    }));

    return {
      userAddress,
      protocol: 'venus',
      borrowedReserves,
      collaterals,
    };
  } catch (error) {
    console.error('Error fetching Venus positions:', error);
    return null;
  }
}

/**
 * 获取所有用户头寸（Aave + Venus）
 */
export async function fetchAllUserPositions(userAddress: string): Promise<UserPosition[]> {
  const positions: UserPosition[] = [];

  const aavePos = await fetchAavePositions(userAddress);
  if (aavePos) positions.push(aavePos);

  const venusPos = await fetchVenusPositions(userAddress);
  if (venusPos) positions.push(venusPos);

  return positions;
}
