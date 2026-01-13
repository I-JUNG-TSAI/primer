import React, { useState, useMemo } from 'react';
import { Calculator, Dna, FlaskConical, CircleDollarSign, Info, Trash2, Plus, Minus, ShoppingCart, Copy, CheckCircle, FileText, X } from 'lucide-react';

// === 定價數據庫 ===
const PRICING_DATA = {
  "100nm": {
    label: "100 nmole (Yield: 2 ODs)",
    basePrice: 13.0,
    mods: {
      fivePrime: [
        { id: 'none', name: '無 (None)', price: 0 },
        { id: 'biotin', name: "5' Biotin", price: 1950 },
        { id: 'fam', name: "5' FAM", price: 1950 },
        { id: 'dig', name: "5' Digoxigenin", price: 3900 }
      ],
      threePrime: [
        { id: 'none', name: '無 (None)', price: 0 },
        { id: 'biotin', name: "3' Biotin", price: 1950 },
        { id: 'fam', name: "3' FAM", price: 1950 },
        { id: 'dig', name: "3' Digoxigenin", price: 4550 }
      ],
      internal: {
        id: 'fam',
        name: "Internal 6-FAM dT",
        price: 5200
      }
    }
  },
  "200nm": {
    label: "200 nmole (Yield: 5 ODs)",
    basePrice: 22.75,
    mods: {
      fivePrime: [
        { id: 'none', name: '無 (None)', price: 0 },
        { id: 'biotin', name: "5' Biotin", price: 2600 },
        { id: 'fam', name: "5' FAM", price: 2600 },
        { id: 'dig', name: "5' Digoxigenin", price: 5200 }
      ],
      threePrime: [
        { id: 'none', name: '無 (None)', price: 0 },
        { id: 'biotin', name: "3' Biotin", price: 2600 },
        { id: 'fam', name: "3' FAM", price: 2600 },
        { id: 'dig', name: "3' Digoxigenin", price: 5850 }
      ],
      internal: {
        id: 'fam',
        name: "Internal 6-FAM dT",
        price: 7150
      }
    }
  }
};

const App = () => {
  // === 狀態管理 ===
  const [scale, setScale] = useState('100nm');
  const [sequenceName, setSequenceName] = useState('');
  const [sequence, setSequence] = useState('ATCC');
  const [mod5, setMod5] = useState('none');
  const [mod3, setMod3] = useState('none');
  const [internalCount, setInternalCount] = useState(0);
  
  // 購物車狀態
  const [cart, setCart] = useState([]);
  
  // 結帳 Modal 狀態
  const [showCheckoutModal, setShowCheckoutModal] = useState(false);
  const [checkoutText, setCheckoutText] = useState("");
  const [copySuccess, setCopySuccess] = useState(false);

  // === 處理序列輸入 ===
  const handleSequenceChange = (e) => {
    const raw = e.target.value;
    const clean = raw.toUpperCase().replace(/[^ACGTU]/g, '');
    setSequence(clean);
  };

  // === 計算邏輯 ===
  const calculation = useMemo(() => {
    const currentPricing = PRICING_DATA[scale];
    const length = sequence.length;
    
    // 1. 鹼基費用
    const baseCost = length * currentPricing.basePrice;

    // 2. 5' 修飾費用
    const mod5Obj = currentPricing.mods.fivePrime.find(m => m.id === mod5);
    const mod5Cost = mod5Obj ? mod5Obj.price : 0;

    // 3. 3' 修飾費用
    const mod3Obj = currentPricing.mods.threePrime.find(m => m.id === mod3);
    const mod3Cost = mod3Obj ? mod3Obj.price : 0;

    // 4. 內部修飾費用
    const internalUnitCost = currentPricing.mods.internal.price;
    const internalCost = internalCount * internalUnitCost;

    // 總價
    const total = baseCost + mod5Cost + mod3Cost + internalCost;

    return {
      currentPricing,
      length,
      baseCost,
      mod5Obj,
      mod3Obj,
      internalUnitCost,
      internalCost,
      total
    };
  }, [scale, sequence, mod5, mod3, internalCount]);

  // === 格式化金額 ===
  const fmt = (num) => new Intl.NumberFormat('zh-TW', { style: 'currency', currency: 'TWD', minimumFractionDigits: 0 }).format(num);

  // === 購物車功能 ===
  const addToCart = () => {
    if (sequence.length === 0) {
      // 這裡可以用簡單的提示，或者不動作
      return;
    }

    const newItem = {
      id: Date.now(),
      scaleName: scale === '100nm' ? '100 nmole' : '200 nmole',
      name: sequenceName.trim() || `Primer-${cart.length + 1}`,
      sequence: sequence,
      length: calculation.length,
      mod5: calculation.mod5Obj.name !== '無 (None)' ? calculation.mod5Obj.name : null,
      mod3: calculation.mod3Obj.name !== '無 (None)' ? calculation.mod3Obj.name : null,
      internalCount: internalCount,
      internalName: calculation.currentPricing.mods.internal.name,
      totalPrice: calculation.total
    };

    setCart([...cart, newItem]);
    setSequenceName('');
  };

  const removeFromCart = (id) => {
    setCart(cart.filter(item => item.id !== id));
  };

  const calculateCartTotal = () => {
    return cart.reduce((sum, item) => sum + item.totalPrice, 0);
  };

  // === 複製功能實作 (包含 Fallback) ===
  const copyToClipboard = (text) => {
    // 建立一個隱藏的 textarea 來執行複製命令，這是最穩定的跨瀏覽器/iframe 解法
    const textArea = document.createElement("textarea");
    textArea.value = text;
    
    // 確保 textarea 不會影響畫面佈局
    textArea.style.position = "fixed";
    textArea.style.left = "-9999px";
    textArea.style.top = "0";
    
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();

    try {
      const successful = document.execCommand('copy');
      setCopySuccess(successful);
    } catch (err) {
      console.error('Copy failed', err);
      setCopySuccess(false);
    }

    document.body.removeChild(textArea);
  };

  const handleCheckout = () => {
    if (cart.length === 0) return;

    // 格式化輸出內容
    let textToCopy = "=== Primer 訂購清單 ===\n\n";
    
    cart.forEach((item, index) => {
        let mods = [];
        if (item.mod5) mods.push(`5':${item.mod5}`);
        if (item.mod3) mods.push(`3':${item.mod3}`);
        if (item.internalCount > 0) mods.push(`Int:${item.internalName} x${item.internalCount}`);
        const modsStr = mods.length > 0 ? mods.join(", ") : "無修飾";

        textToCopy += `#${index + 1} [${item.name}]\n`;
        textToCopy += `序列: ${item.sequence}\n`;
        textToCopy += `規格: ${item.scaleName}\n`;
        textToCopy += `修飾: ${modsStr}\n`;
        textToCopy += `價格: ${fmt(item.totalPrice)}\n`;
        textToCopy += "------------------------\n";
    });

    textToCopy += `\n總計金額: ${fmt(calculateCartTotal())}`;
    
    setCheckoutText(textToCopy);
    setShowCheckoutModal(true);
    
    // 自動執行複製
    copyToClipboard(textToCopy);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans selection:bg-blue-100 p-4 md:p-8 relative">
      
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <header className="mb-8 flex items-center space-x-3 border-b border-slate-200 pb-4">
          <div className="bg-blue-600 text-white p-2 rounded-lg shadow-lg shadow-blue-200">
            <Dna size={28} />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Primer 價格計算器</h1>
            <p className="text-slate-500 text-sm">合成費用計算與訂單整理</p>
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* 左側：控制面板 */}
          <div className="lg:col-span-7 space-y-6">
            
            {/* 1. 規格選擇 */}
            <section className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 relative overflow-hidden">
              <div className="absolute top-0 right-0 p-4 opacity-10">
                <FlaskConical size={64} />
              </div>
              <h2 className="text-lg font-semibold mb-4 flex items-center">
                <span className="bg-slate-100 text-slate-600 w-6 h-6 rounded-full flex items-center justify-center text-xs mr-2">1</span>
                選擇合成規格 (Scale)
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {Object.keys(PRICING_DATA).map((key) => {
                  const data = PRICING_DATA[key];
                  const isSelected = scale === key;
                  return (
                    <button
                      key={key}
                      onClick={() => setScale(key)}
                      className={`
                        relative flex flex-col items-start p-4 rounded-lg border-2 transition-all duration-200 text-left
                        ${isSelected 
                          ? 'border-blue-500 bg-blue-50 text-blue-700 shadow-md' 
                          : 'border-slate-100 hover:border-slate-300 bg-slate-50 text-slate-600'}
                      `}
                    >
                      <span className="font-bold text-lg">{data.label.split('(')[0]}</span>
                      <span className="text-sm opacity-80">產量: {data.label.split('Yield: ')[1].replace(')', '')}</span>
                      <span className="mt-2 text-xs font-semibold bg-white/50 px-2 py-1 rounded">
                        單價: ${data.basePrice}/base
                      </span>
                      {isSelected && (
                        <div className="absolute top-3 right-3 text-blue-500">
                          <CheckCircle size={20} />
                        </div>
                      )}
                    </button>
                  )
                })}
              </div>
            </section>

            {/* 2. 序列與名稱輸入 */}
            <section className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
              <h2 className="text-lg font-semibold mb-4 flex items-center">
                <span className="bg-slate-100 text-slate-600 w-6 h-6 rounded-full flex items-center justify-center text-xs mr-2">2</span>
                輸入序列資訊
              </h2>
              
              <div className="space-y-4">
                  {/* 序列名稱 */}
                  <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1 flex items-center">
                          <FileText size={16} className="mr-1 text-slate-500" />
                          序列名稱 (Name)
                      </label>
                      <input
                        type="text"
                        value={sequenceName}
                        onChange={(e) => setSequenceName(e.target.value)}
                        placeholder="例如: F-Primer-1 (選填)"
                        className="w-full p-2 border border-slate-300 rounded focus:ring-2 focus:ring-blue-500 outline-none"
                      />
                  </div>

                  {/* 序列內容 */}
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">序列內容 (Sequence)</label>
                    <div className="relative">
                        <textarea
                        value={sequence}
                        onChange={handleSequenceChange}
                        placeholder="請輸入序列 (例如: ATCCG...)"
                        className="w-full p-4 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none font-mono text-lg uppercase min-h-[120px]"
                        />
                        <div className="absolute bottom-4 right-4 text-xs font-mono bg-slate-100 px-2 py-1 rounded text-slate-500">
                        {calculation.length} bp
                        </div>
                    </div>
                    <p className="text-xs text-slate-400 mt-2 flex items-center">
                        <Info size={12} className="mr-1" />
                        系統會自動過濾非 A, T, C, G, U 的字元。
                    </p>
                  </div>
              </div>
            </section>

            {/* 3. 修飾選擇 */}
            <section className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
              <h2 className="text-lg font-semibold mb-4 flex items-center">
                <span className="bg-slate-100 text-slate-600 w-6 h-6 rounded-full flex items-center justify-center text-xs mr-2">3</span>
                添加修飾 (Modifications)
              </h2>
              
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* 5' Mod */}
                    <div className="p-4 bg-slate-50 rounded-lg border border-slate-100">
                      <label className="block text-sm font-medium text-slate-700 mb-2">5' 端修飾</label>
                      <select 
                        value={mod5} 
                        onChange={(e) => setMod5(e.target.value)}
                        className="w-full p-2 border border-slate-300 rounded focus:ring-2 focus:ring-blue-500 outline-none"
                      >
                        {calculation.currentPricing.mods.fivePrime.map(m => (
                          <option key={m.id} value={m.id}>
                            {m.name} {m.price > 0 ? `(+${fmt(m.price)})` : ''}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* 3' Mod */}
                    <div className="p-4 bg-slate-50 rounded-lg border border-slate-100">
                      <label className="block text-sm font-medium text-slate-700 mb-2">3' 端修飾</label>
                      <select 
                        value={mod3} 
                        onChange={(e) => setMod3(e.target.value)}
                        className="w-full p-2 border border-slate-300 rounded focus:ring-2 focus:ring-blue-500 outline-none"
                      >
                        {calculation.currentPricing.mods.threePrime.map(m => (
                          <option key={m.id} value={m.id}>
                            {m.name} {m.price > 0 ? `(+${fmt(m.price)})` : ''}
                          </option>
                        ))}
                      </select>
                    </div>
                </div>

                {/* Internal Mod */}
                <div className="p-4 bg-slate-50 rounded-lg border border-slate-100 flex items-center justify-between">
                  <div>
                    <span className="block text-sm font-medium text-slate-700">內部修飾 (Internal)</span>
                    <span className="text-xs text-slate-500">{calculation.currentPricing.mods.internal.name}</span>
                    <div className="text-xs font-semibold text-blue-600 mt-1">+{fmt(calculation.currentPricing.mods.internal.price)} / 個</div>
                  </div>
                  <div className="flex items-center space-x-3">
                    <button 
                      onClick={() => setInternalCount(Math.max(0, internalCount - 1))}
                      className="p-2 rounded-full bg-white border border-slate-200 hover:bg-slate-100 text-slate-600 transition-colors"
                      disabled={internalCount === 0}
                    >
                      <Minus size={16} />
                    </button>
                    <span className="font-mono text-lg w-8 text-center">{internalCount}</span>
                    <button 
                      onClick={() => setInternalCount(internalCount + 1)}
                      className="p-2 rounded-full bg-blue-600 border border-blue-600 hover:bg-blue-700 text-white shadow-sm transition-colors"
                    >
                      <Plus size={16} />
                    </button>
                  </div>
                </div>

              </div>
            </section>
          </div>

          {/* 右側：報價單與購物車 */}
          <div className="lg:col-span-5 space-y-6">
            
            {/* 單項費用預估 (Sticky) */}
            <div className="bg-white rounded-xl shadow-lg border border-slate-200 overflow-hidden">
              <div className="bg-slate-900 text-white p-4 flex items-center justify-between">
                <h3 className="font-semibold flex items-center">
                  <Calculator size={18} className="mr-2" />
                  當前計算
                </h3>
                <span className="text-xs bg-slate-800 px-2 py-1 rounded border border-slate-700">
                  {scale === '100nm' ? '100 nmole' : '200 nmole'}
                </span>
              </div>
              
              <div className="p-6 space-y-4">
                {/* 顯示名稱 (如果有的話) */}
                {sequenceName && (
                    <div className="pb-2 border-b border-dashed border-slate-200">
                        <div className="text-xs text-slate-400 mb-1">名稱</div>
                        <div className="font-bold text-slate-800">{sequenceName}</div>
                    </div>
                )}

                {/* 費用明細 */}
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-slate-500">序列 ({calculation.length}bp)</span>
                    <span className="font-mono">{fmt(calculation.baseCost)}</span>
                  </div>
                  {calculation.mod5Obj.price > 0 && (
                     <div className="flex justify-between text-indigo-700">
                       <span>5' {calculation.mod5Obj.name}</span>
                       <span className="font-mono">{fmt(calculation.mod5Cost)}</span>
                     </div>
                  )}
                  {calculation.mod3Obj.price > 0 && (
                     <div className="flex justify-between text-indigo-700">
                       <span>3' {calculation.mod3Obj.name}</span>
                       <span className="font-mono">{fmt(calculation.mod3Cost)}</span>
                     </div>
                  )}
                  {calculation.internalCost > 0 && (
                     <div className="flex justify-between text-teal-700">
                       <span>Internal x{internalCount}</span>
                       <span className="font-mono">{fmt(calculation.internalCost)}</span>
                     </div>
                  )}
                </div>

                <div className="border-t border-slate-100 pt-3 flex justify-between items-end">
                    <span className="font-bold text-slate-700">單價小計</span>
                    <span className="text-2xl font-bold text-blue-600">{fmt(calculation.total)}</span>
                </div>

                <button 
                  onClick={addToCart}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 px-4 rounded-lg transition-colors flex items-center justify-center space-x-2 shadow-md hover:shadow-lg active:scale-[0.98] transform"
                >
                  <Plus size={18} />
                  <span>加入購物車</span>
                </button>
              </div>
            </div>

            {/* 購物車列表 */}
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden flex flex-col h-[500px]">
              <div className="bg-slate-100 p-4 border-b border-slate-200 flex justify-between items-center">
                <h3 className="font-semibold flex items-center text-slate-700">
                  <ShoppingCart size={18} className="mr-2" />
                  購物車 ({cart.length})
                </h3>
                {cart.length > 0 && (
                    <span className="text-sm font-bold text-blue-600">
                        Total: {fmt(calculateCartTotal())}
                    </span>
                )}
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {cart.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-slate-400 space-y-2">
                        <ShoppingCart size={48} className="opacity-20" />
                        <p>購物車是空的</p>
                    </div>
                ) : (
                    cart.map((item, idx) => (
                        <div key={item.id} className="bg-slate-50 border border-slate-200 rounded-lg p-3 relative group hover:border-blue-300 transition-colors">
                            <button 
                                onClick={() => removeFromCart(item.id)}
                                className="absolute top-2 right-2 p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded transition-colors opacity-0 group-hover:opacity-100"
                                title="移除"
                            >
                                <Trash2 size={16} />
                            </button>
                            
                            <div className="mb-1">
                                <div className="flex items-center">
                                    <span className="bg-slate-200 text-slate-600 text-xs font-bold px-1.5 py-0.5 rounded mr-2">#{idx + 1}</span>
                                    <span className="font-bold text-slate-800 text-sm">{item.name}</span>
                                </div>
                                <div className="font-mono text-xs text-slate-500 break-all pl-8 mt-1">{item.sequence}</div>
                            </div>
                            
                            <div className="text-xs text-slate-500 space-y-1 mb-2 pl-8">
                                <div className="flex justify-between">
                                    <span>規格: {item.scaleName}</span>
                                    <span>{item.length} bp</span>
                                </div>
                                {(item.mod5 || item.mod3 || item.internalCount > 0) && (
                                    <div className="flex flex-wrap gap-1">
                                        {item.mod5 && <span className="bg-indigo-50 text-indigo-700 px-1 rounded border border-indigo-100">5': {item.mod5}</span>}
                                        {item.mod3 && <span className="bg-indigo-50 text-indigo-700 px-1 rounded border border-indigo-100">3': {item.mod3}</span>}
                                        {item.internalCount > 0 && <span className="bg-teal-50 text-teal-700 px-1 rounded border border-teal-100">Int: {item.internalName} x{item.internalCount}</span>}
                                    </div>
                                )}
                            </div>
                            
                            <div className="text-right font-bold text-slate-700 border-t border-slate-200 pt-1 mt-1">
                                {fmt(item.totalPrice)}
                            </div>
                        </div>
                    ))
                )}
              </div>

              {/* 結帳區 */}
              <div className="p-4 border-t border-slate-200 bg-slate-50">
                <button 
                    onClick={handleCheckout}
                    disabled={cart.length === 0}
                    className={`
                        w-full py-3 px-4 rounded-lg font-medium flex items-center justify-center space-x-2 transition-all
                        ${cart.length === 0 
                            ? 'bg-slate-200 text-slate-400 cursor-not-allowed' 
                            : 'bg-green-600 hover:bg-green-700 text-white shadow-md hover:shadow-lg active:scale-[0.98]'}
                    `}
                >
                    <Copy size={18} />
                    <span>結帳複製 (Checkout)</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 結帳成功 Modal */}
      {showCheckoutModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-4 bg-slate-100 border-b border-slate-200 flex justify-between items-center">
              <h3 className="font-bold text-lg text-slate-800 flex items-center">
                {copySuccess ? (
                    <>
                        <CheckCircle className="text-green-500 mr-2" size={20} />
                        複製成功！
                    </>
                ) : (
                    <>
                        <Copy className="text-slate-500 mr-2" size={20} />
                        訂單內容
                    </>
                )}
              </h3>
              <button 
                onClick={() => setShowCheckoutModal(false)}
                className="text-slate-400 hover:text-slate-600 transition-colors p-1"
              >
                <X size={24} />
              </button>
            </div>
            
            <div className="p-4 overflow-y-auto flex-1 bg-slate-50">
                <div className="bg-white border border-slate-200 rounded-lg p-3 font-mono text-sm whitespace-pre-wrap text-slate-700 shadow-inner h-64 overflow-y-auto">
                    {checkoutText}
                </div>
            </div>

            <div className="p-4 border-t border-slate-200 bg-white text-right">
                <p className="text-xs text-slate-400 mb-2 text-center">
                    {copySuccess ? "內容已自動複製到剪貼簿" : "請手動複製上方內容"}
                </p>
                <button 
                    onClick={() => setShowCheckoutModal(false)}
                    className="w-full bg-slate-800 hover:bg-slate-900 text-white font-medium py-2 rounded-lg transition-colors"
                >
                    關閉視窗
                </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default App;