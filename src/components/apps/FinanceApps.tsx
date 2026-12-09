import React, { useEffect, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, Briefcase, Gift, Landmark, TrendingUp } from 'lucide-react';
import { apiFetch } from '../../utils/api';
import { calculatePaperPortfolioMetrics, formatNgn, formatUsd } from '../../utils/ecosystemLogic';
import type {
  BankState,
  BusinessOrder,
  BusinessProduct,
  MarketTicker,
  TradingPosition,
} from '../../types/unidentified';

/* ================= BANK & VIRTUAL WALLET ================= */
export function BankApp({
  bank,
  onBankUpdated,
}: {
  bank: BankState;
  onBankUpdated: (next: BankState) => void;
}) {
  const [recipient, setRecipient] = useState('');
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [ledgerFilter, setLedgerFilter] = useState<'all' | 'sandbox_bank' | 'virtual_wallet'>('all');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function handleTransfer(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setBusy(true);
    try {
      const res = await apiFetch<{ bank: BankState }>('/api/bank/transfer', {
        method: 'POST',
        body: JSON.stringify({ recipient, amount: Number(amount), note }),
      });
      onBankUpdated(res.bank);
      setRecipient('');
      setAmount('');
      setNote('');
      setSuccess('Sandbox ledger transfer recorded.');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Transfer failed.');
    } finally {
      setBusy(false);
    }
  }

  async function handleClaimDaily() {
    setError(null);
    setSuccess(null);
    setBusy(true);
    try {
      const res = await apiFetch<{ bank: BankState; reward: number }>('/api/wallet/claim-daily', {
        method: 'POST',
      });
      onBankUpdated(res.bank);
      setSuccess(`Claimed +${res.reward} U-Coins into your Virtual Rewards Wallet.`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not claim reward.');
    } finally {
      setBusy(false);
    }
  }

  const visibleTx = bank.transactions.filter(
    (t) => ledgerFilter === 'all' || t.ledger === ledgerFilter
  );

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Sandbox Bank Account */}
        <div className="rounded-3xl p-6 bg-gradient-to-br from-slate-900 via-zinc-950 to-black border border-blue-500/25 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-blue-300 text-xs font-semibold">
              <Landmark className="w-4 h-4" />
              <span>BANK LEDGER (SANDBOX)</span>
            </div>
            <span className="text-[11px] text-zinc-400">Licensed partner required for live rails</span>
          </div>
          <div className="text-3xl sm:text-4xl font-bold font-mono tabular-nums text-white">
            {formatNgn(bank.sandboxBalanceNgn)}
          </div>
          <p className="text-xs text-zinc-400">
            Simulated ledger balance strictly separated from virtual game rewards.
          </p>
        </div>

        {/* Virtual Money Wallet */}
        <div className="rounded-3xl p-6 bg-gradient-to-br from-amber-950/60 via-zinc-950 to-black border border-amber-500/30 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-amber-300 text-xs font-semibold">
              <Gift className="w-4 h-4" />
              <span>VIRTUAL REWARDS WALLET</span>
            </div>
            <span className="text-xs text-zinc-400 tabular-nums">
              Streak: {bank.dailyStreak} Days
            </span>
          </div>
          <div className="flex flex-wrap items-baseline gap-4">
            <div className="text-3xl font-bold font-mono tabular-nums text-white">
              {bank.virtualCoins.toLocaleString()} U-Coins
            </div>
            <div className="text-sm font-mono tabular-nums text-amber-300">
              Bonus Credit: {formatNgn(bank.virtualBonusNgn)}
            </div>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={handleClaimDaily}
            className="min-h-[42px] px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-black text-xs font-bold"
          >
            Claim Daily U-Coins Reward
          </button>
        </div>
      </div>

      {error && (
        <div role="alert" className="p-3.5 rounded-xl bg-red-950/70 border border-red-500/40 text-red-200 text-sm">
          {error}
        </div>
      )}
      {success && (
        <div className="p-3.5 rounded-xl bg-emerald-950/70 border border-emerald-500/40 text-emerald-200 text-sm">
          {success}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form onSubmit={handleTransfer} className="lg:col-span-5 u-glass rounded-3xl p-6 space-y-4 h-fit">
          <h3 className="text-base font-bold">Sandbox Ledger Transfer</h3>
          <div>
            <label htmlFor="tx-recipient" className="block text-xs text-zinc-400 mb-1">
              Recipient Name or Account
            </label>
            <input
              id="tx-recipient"
              type="text"
              required
              value={recipient}
              onChange={(e) => setRecipient(e.target.value)}
              placeholder="e.g. Daniel Adeyemi"
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-black/40 border border-white/15 text-sm"
            />
          </div>
          <div>
            <label htmlFor="tx-amount" className="block text-xs text-zinc-400 mb-1">
              Amount (NGN)
            </label>
            <input
              id="tx-amount"
              type="number"
              min="1"
              step="0.01"
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="5000"
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-black/40 border border-white/15 text-sm font-mono"
            />
          </div>
          <div>
            <label htmlFor="tx-note" className="block text-xs text-zinc-400 mb-1">
              Reference Note (Optional)
            </label>
            <input
              id="tx-note"
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Studio invoice"
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-black/40 border border-white/15 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={busy}
            className="w-full min-h-[46px] rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-sm"
          >
            {busy ? 'Processing...' : 'Send Sandbox Transfer'}
          </button>
        </form>

        <div className="lg:col-span-7 u-glass rounded-3xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-base font-bold">Transaction History</h3>
            <div className="flex gap-1.5">
              {(
                [
                  ['all', 'All'],
                  ['sandbox_bank', 'Bank'],
                  ['virtual_wallet', 'Virtual'],
                ] as const
              ).map(([k, label]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setLedgerFilter(k)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium ${
                    ledgerFilter === k ? 'bg-red-600 text-white' : 'bg-white/5 text-zinc-400'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2.5">
            {visibleTx.map((tx) => (
              <div
                key={tx.id}
                className="p-3.5 rounded-2xl bg-black/30 border border-white/10 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      tx.type === 'credit'
                        ? 'bg-emerald-500/15 text-emerald-400'
                        : 'bg-red-500/15 text-red-400'
                    }`}
                  >
                    {tx.type === 'credit' ? (
                      <ArrowDownLeft className="w-4 h-4" />
                    ) : (
                      <ArrowUpRight className="w-4 h-4" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-medium truncate">{tx.title}</div>
                    <div className="text-xs text-zinc-400 truncate">
                      {tx.counterparty} · {tx.reference}
                    </div>
                  </div>
                </div>
                <div
                  className={`font-mono text-sm font-bold tabular-nums shrink-0 ${
                    tx.type === 'credit' ? 'text-emerald-400' : 'text-zinc-200'
                  }`}
                >
                  {tx.type === 'credit' ? '+' : '-'}
                  {tx.currency === 'NGN' ? formatNgn(tx.amount) : `${tx.amount} U`}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ================= BUSINESS ================= */
export function BusinessApp() {
  const [products, setProducts] = useState<BusinessProduct[]>([]);
  const [orders, setOrders] = useState<BusinessOrder[]>([]);
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Apparel');
  const [priceNgn, setPriceNgn] = useState('');

  useEffect(() => {
    apiFetch<{ products: BusinessProduct[]; orders: BusinessOrder[] }>('/api/business')
      .then((res) => {
        setProducts(res.products);
        setOrders(res.orders);
      })
      .catch(() => {});
  }, []);

  async function addProduct(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !priceNgn) return;
    const res = await apiFetch<{ products: BusinessProduct[] }>('/api/business/products', {
      method: 'POST',
      body: JSON.stringify({ name, category, priceNgn: Number(priceNgn), stock: 25 }),
    });
    setProducts(res.products);
    setName('');
    setPriceNgn('');
  }

  async function updateOrderStatus(orderId: string, status: BusinessOrder['status']) {
    const res = await apiFetch<{ orders: BusinessOrder[] }>(`/api/business/orders/${orderId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    setOrders(res.orders);
  }

  const totalRevenue = products.reduce((sum, p) => sum + p.priceNgn * p.salesCount, 0);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="u-glass rounded-2xl p-5">
          <div className="text-xs text-zinc-400">Estimated Store Revenue</div>
          <div className="text-2xl font-bold font-mono tabular-nums mt-1">
            {formatNgn(totalRevenue)}
          </div>
        </div>
        <div className="u-glass rounded-2xl p-5">
          <div className="text-xs text-zinc-400">Active Products</div>
          <div className="text-2xl font-bold font-mono tabular-nums mt-1">{products.length}</div>
        </div>
        <div className="u-glass rounded-2xl p-5">
          <div className="text-xs text-zinc-400">Open Orders</div>
          <div className="text-2xl font-bold font-mono tabular-nums mt-1">
            {orders.filter((o) => o.status !== 'fulfilled').length}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 space-y-5">
          <form onSubmit={addProduct} className="u-glass rounded-3xl p-5 space-y-3">
            <h3 className="text-sm font-bold flex items-center gap-2">
              <Briefcase className="w-4 h-4 text-sky-400" />
              <span>Add Product Listing</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Product name"
                className="min-h-[42px] px-3 rounded-xl bg-black/40 border border-white/15 text-sm"
              />
              <input
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="Category"
                className="min-h-[42px] px-3 rounded-xl bg-black/40 border border-white/15 text-sm"
              />
              <input
                type="number"
                required
                value={priceNgn}
                onChange={(e) => setPriceNgn(e.target.value)}
                placeholder="Price (NGN)"
                className="min-h-[42px] px-3 rounded-xl bg-black/40 border border-white/15 text-sm font-mono"
              />
            </div>
            <button
              type="submit"
              className="min-h-[40px] px-4 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold"
            >
              Publish Listing
            </button>
          </form>

          <div className="u-glass rounded-3xl p-5 space-y-3">
            <h3 className="text-sm font-bold">Store Catalog</h3>
            {products.map((p) => (
              <div
                key={p.id}
                className="p-3.5 rounded-2xl bg-black/30 border border-white/10 flex items-center justify-between"
              >
                <div>
                  <div className="font-semibold text-sm">{p.name}</div>
                  <div className="text-xs text-zinc-400">
                    {p.category} · Stock: {p.stock} · {p.salesCount} sold
                  </div>
                </div>
                <div className="font-mono text-sm font-bold tabular-nums">
                  {formatNgn(p.priceNgn)}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-6 u-glass rounded-3xl p-5 space-y-3 h-fit">
          <h3 className="text-sm font-bold">Customer Orders</h3>
          {orders.map((ord) => (
            <div
              key={ord.id}
              className="p-4 rounded-2xl bg-black/30 border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div>
                <div className="text-sm font-semibold">
                  {ord.id} · {ord.customerName}
                </div>
                <div className="text-xs text-zinc-400 mt-0.5">
                  {ord.productName} · {formatNgn(ord.amountNgn)}
                </div>
              </div>
              <select
                aria-label={`Order status for ${ord.id}`}
                value={ord.status}
                onChange={(e) =>
                  updateOrderStatus(ord.id, e.target.value as BusinessOrder['status'])
                }
                className="min-h-[38px] px-3 rounded-xl bg-zinc-900 border border-white/15 text-xs font-medium"
              >
                <option value="pending">Pending</option>
                <option value="processing">Processing</option>
                <option value="fulfilled">Fulfilled</option>
              </select>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ================= TRADING SIMULATOR ================= */
export function TradingApp() {
  const [tickers, setTickers] = useState<MarketTicker[]>([]);
  const [positions, setPositions] = useState<TradingPosition[]>([]);
  const [selectedSymbol, setSelectedSymbol] = useState('BTC');
  const [side, setSide] = useState<'buy' | 'sell'>('buy');
  const [quantity, setQuantity] = useState('0.25');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<{ tickers: MarketTicker[]; positions: TradingPosition[] }>('/api/trading')
      .then((res) => {
        setTickers(res.tickers);
        setPositions(res.positions);
      })
      .catch(() => {});
  }, []);

  const currentTicker = tickers.find((t) => t.symbol === selectedSymbol) || tickers[0] || null;
  const metrics = calculatePaperPortfolioMetrics(positions, tickers);

  async function placeOrder(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      const res = await apiFetch<{ positions: TradingPosition[] }>('/api/trading/order', {
        method: 'POST',
        body: JSON.stringify({ symbol: selectedSymbol, side, quantity: Number(quantity) }),
      });
      setPositions(res.positions);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Order failed.');
    }
  }

  return (
    <div className="space-y-6">
      <div className="p-4 rounded-2xl bg-emerald-950/35 border border-emerald-500/30 text-xs text-emerald-200 flex flex-wrap items-center justify-between gap-2">
        <span>
          Educational Paper Trading Simulator — Real-money brokerage execution requires a licensed securities partner and age/KYC eligibility.
        </span>
        <span className="font-mono font-semibold tabular-nums">
          Simulated Exposure: {formatUsd(metrics.totalExposureUsd)} · PnL:{' '}
          {metrics.unrealizedPnlUsd >= 0 ? '+' : ''}
          {formatUsd(metrics.unrealizedPnlUsd)}
        </span>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {tickers.map((t) => (
          <button
            key={t.symbol}
            type="button"
            onClick={() => setSelectedSymbol(t.symbol)}
            className={`p-4 rounded-2xl border text-left transition-colors ${
              selectedSymbol === t.symbol
                ? 'bg-emerald-600/15 border-emerald-500/50'
                : 'u-glass hover:border-white/25'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="font-bold text-sm">{t.symbol}</span>
              <span
                className={`text-xs font-mono tabular-nums ${
                  t.changePct24h >= 0 ? 'text-emerald-400' : 'text-red-400'
                }`}
              >
                {t.changePct24h >= 0 ? '+' : ''}
                {t.changePct24h}%
              </span>
            </div>
            <div className="text-lg font-bold font-mono tabular-nums mt-1">
              {formatUsd(t.priceUsd)}
            </div>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 u-glass rounded-3xl p-6 space-y-4">
          {currentTicker && (
            <>
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-bold flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-emerald-400" />
                    <span>{currentTicker.name}</span>
                  </h3>
                  <div className="text-2xl font-bold font-mono tabular-nums mt-1">
                    {formatUsd(currentTicker.priceUsd)}
                  </div>
                </div>
              </div>

              {/* Clean SVG Price Chart */}
              <svg viewBox="0 0 600 180" className="w-full h-44" role="img" aria-label="Price chart">
                {(() => {
                  const pts = currentTicker.history;
                  const min = Math.min(...pts);
                  const max = Math.max(...pts);
                  const range = max - min || 1;
                  const coords = pts.map((v, i) => {
                    const x = (i / Math.max(1, pts.length - 1)) * 580 + 10;
                    const y = 160 - ((v - min) / range) * 130;
                    return `${x},${y}`;
                  });
                  return (
                    <polyline
                      fill="none"
                      stroke="#10b981"
                      strokeWidth="3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      points={coords.join(' ')}
                    />
                  );
                })()}
              </svg>
            </>
          )}
        </div>

        <div className="lg:col-span-5 space-y-5">
          <form onSubmit={placeOrder} className="u-glass rounded-3xl p-6 space-y-4">
            <h3 className="text-base font-bold">Simulated Order Ticket ({selectedSymbol})</h3>
            {error && (
              <div className="p-2.5 rounded-xl bg-red-950/70 text-red-200 text-xs">{error}</div>
            )}
            <div className="grid grid-cols-2 gap-2">
              {(['buy', 'sell'] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSide(s)}
                  className={`min-h-[42px] rounded-xl text-xs font-bold uppercase ${
                    side === s
                      ? s === 'buy'
                        ? 'bg-emerald-600 text-white'
                        : 'bg-red-600 text-white'
                      : 'bg-white/5 text-zinc-400'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
            <input
              type="number"
              step="0.01"
              min="0.01"
              required
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-black/40 border border-white/15 font-mono text-sm"
            />
            <button
              type="submit"
              className="w-full min-h-[46px] rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm"
            >
              Place Simulated {side.toUpperCase()} Order
            </button>
          </form>

          <div className="u-glass rounded-3xl p-5 space-y-2.5">
            <h4 className="text-sm font-bold">Open Simulated Positions</h4>
            {positions.map((pos) => (
              <div
                key={pos.id}
                className="p-3 rounded-xl bg-black/30 border border-white/10 flex items-center justify-between text-xs"
              >
                <div>
                  <span className="font-bold">{pos.symbol}</span> ·{' '}
                  <span className={pos.side === 'buy' ? 'text-emerald-400' : 'text-red-400'}>
                    {pos.side.toUpperCase()}
                  </span>{' '}
                  {pos.quantity}
                </div>
                <div className="font-mono tabular-nums">@ {formatUsd(pos.entryPriceUsd)}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
