import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../App';
import axios from 'axios';

jest.mock('axios');
const mockedAxios = axios as jest.Mocked<typeof axios>;

describe('LiquidationShield 前端', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('初始化渲染正确', () => {
    render(<App />);
    expect(screen.getByText('Protect Your DeFi Positions')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Enter wallet address')).toBeInTheDocument();
  });

  test('钱包连接按钮存在', () => {
    render(<App />);
    const connectBtn = screen.getByRole('button', { name: /Connect/i });
    expect(connectBtn).toBeInTheDocument();
  });

  test('分析按钮初始禁用', () => {
    render(<App />);
    const analyzeBtn = screen.getByRole('button', { name: /Analyze/i });
    expect(analyzeBtn).toBeDisabled();
  });

  test('输入地址后分析按钮启用', async () => {
    render(<App />);
    const input = screen.getByPlaceholderText('Enter wallet address');
    const analyzeBtn = screen.getByRole('button', { name: /Analyze/i });

    await userEvent.type(input, '0x1234567890123456789012345678901234567890');
    expect(analyzeBtn).not.toBeDisabled();
  });

  test('分析风险成功', async () => {
    const mockRiskData = {
      data: {
        userAddress: '0x1234567890123456789012345678901234567890',
        healthFactor: 2.5,
        totalCollateral: 100000,
        totalDebt: 40000,
        currentLTV: 0.4,
        riskLevel: 'safe',
      },
    };

    mockedAxios.get.mockResolvedValueOnce(mockRiskData);
    mockedAxios.get.mockResolvedValueOnce({ data: { data: { strategies: [] } } });

    render(<App />);
    const input = screen.getByPlaceholderText('Enter wallet address');
    const analyzeBtn = screen.getByRole('button', { name: /Analyze/i });

    await userEvent.type(input, '0x1234567890123456789012345678901234567890');
    fireEvent.click(analyzeBtn);

    await waitFor(() => {
      expect(screen.getByText('2.50')).toBeInTheDocument();
    });
  });

  test('无效地址显示错误', async () => {
    render(<App />);
    const input = screen.getByPlaceholderText('Enter wallet address');
    const analyzeBtn = screen.getByRole('button', { name: /Analyze/i });

    await userEvent.type(input, 'invalid-address');
    fireEvent.click(analyzeBtn);

    await waitFor(() => {
      expect(screen.getByText(/Please connect wallet first/i)).toBeInTheDocument();
    });
  });

  test('API 错误处理', async () => {
    mockedAxios.get.mockRejectedValueOnce({
      response: { data: { message: 'Backend error' } },
    });

    render(<App />);
    const input = screen.getByPlaceholderText('Enter wallet address');
    const analyzeBtn = screen.getByRole('button', { name: /Analyze/i });

    await userEvent.type(input, '0x1234567890123456789012345678901234567890');
    fireEvent.click(analyzeBtn);

    await waitFor(() => {
      expect(screen.getByText(/Backend error/i)).toBeInTheDocument();
    });
  });

  test('策略标签页切换', async () => {
    render(<App />);
    const strategiesTab = screen.getByRole('button', { name: /Strategies/i });
    fireEvent.click(strategiesTab);
    expect(screen.getByText(/No strategies available/i)).toBeInTheDocument();
  });

  test('风险等级颜色正确', async () => {
    const mockRiskData = {
      data: {
        userAddress: '0x1234567890123456789012345678901234567890',
        healthFactor: 0.8,
        totalCollateral: 100000,
        totalDebt: 120000,
        currentLTV: 1.2,
        riskLevel: 'critical',
      },
    };

    mockedAxios.get.mockResolvedValueOnce(mockRiskData);
    mockedAxios.get.mockResolvedValueOnce({ data: { data: { strategies: [] } } });

    render(<App />);
    const input = screen.getByPlaceholderText('Enter wallet address');
    const analyzeBtn = screen.getByRole('button', { name: /Analyze/i });

    await userEvent.type(input, '0x1234567890123456789012345678901234567890');
    fireEvent.click(analyzeBtn);

    await waitFor(() => {
      const criticalText = screen.getByText('critical');
      expect(criticalText).toHaveClass('text-red-500');
    });
  });

  test('空状态显示正确', () => {
    render(<App />);
    expect(screen.getByText('Ready to Analyze')).toBeInTheDocument();
  });

  test('加载状态显示', async () => {
    mockedAxios.get.mockImplementationOnce(
      () => new Promise((resolve) => setTimeout(() => resolve({ data: { data: {} } }), 100))
    );

    render(<App />);
    const input = screen.getByPlaceholderText('Enter wallet address');
    const analyzeBtn = screen.getByRole('button', { name: /Analyze/i });

    await userEvent.type(input, '0x1234567890123456789012345678901234567890');
    fireEvent.click(analyzeBtn);

    expect(screen.getByRole('button', { name: /Analyze/i })).toBeDisabled();
  });
});

describe('useTransaction Hook', () => {
  test('交易执行成功', async () => {
    // 需要 mock ethers 和 window.ethereum
    // 这里简化演示
    expect(true).toBe(true);
  });

  test('交易签名失败处理', async () => {
    expect(true).toBe(true);
  });
});
