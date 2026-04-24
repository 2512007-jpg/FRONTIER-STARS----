/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import ReactMarkdown from 'react-markdown';
import { 
  Rocket, 
  Coins, 
  Shield, 
  Fuel, 
  Skull, 
  Package, 
  Wrench, 
  Terminal, 
  Send,
  Loader2,
  ChevronRight,
  Info
} from 'lucide-react';
import { GameState, GameMessage, GameStats, GMResponse } from './types';
import { processGameTurn } from './services/gameMaster';
import { cn } from './lib/utils';

const INITIAL_STATS: GameStats = {
  credits: 500,
  hull: 100,
  fuel: 100,
  reputation: 0
};

export default function App() {
  const [gameState, setGameState] = useState<GameState>({
    stats: INITIAL_STATS,
    inventory: { cargo: [], equipment: ['使い古したレーザーピストル'] },
    location: '？？？',
    chapter: 'プロローグ',
    history: []
  });
  const [lastDiceRoll, setLastDiceRoll] = useState<GMResponse['diceRoll']>(null);
  const [userInput, setUserInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Auto-start game
  useEffect(() => {
    if (gameState.history.length === 0) {
      handleInitialStart();
    }
  }, []);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [gameState.history, isLoading]);

  const handleInitialStart = async () => {
    setIsLoading(true);
    try {
      const initialMessage: GameMessage = {
        role: 'user',
        content: 'ゲーム開始',
        timestamp: Date.now()
      };
      
      const response = await processGameTurn(
        [initialMessage],
        INITIAL_STATS,
        { cargo: [], equipment: [] }
      );

      setLastDiceRoll(response.diceRoll);
      setGameState(prev => ({
        ...prev,
        stats: response.stats,
        inventory: response.inventory,
        location: response.location,
        chapter: response.chapter,
        history: [{ role: 'assistant', content: response.narrative, timestamp: Date.now() }]
      }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'エラーが発生しました');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSendMessage = async (text?: string) => {
    const input = text || userInput;
    if (!input.trim() || isLoading || gameState.stats.hull <= 0) return;

    setUserInput('');
    setIsLoading(true);
    setError(null);
    setLastDiceRoll(null);

    const newUserMessage: GameMessage = {
      role: 'user',
      content: input,
      timestamp: Date.now()
    };

    const newHistory = [...gameState.history, newUserMessage];
    // Trim history to prevent prompt bloat while keeping context
    const trimmedHistory = newHistory.slice(-15);

    try {
      const response = await processGameTurn(
        trimmedHistory,
        gameState.stats,
        gameState.inventory
      );

      setLastDiceRoll(response.diceRoll);
      setGameState(prev => ({
        ...prev,
        stats: response.stats,
        inventory: response.inventory,
        location: response.location,
        chapter: response.chapter,
        history: [...newHistory, { role: 'assistant', content: response.narrative, timestamp: Date.now() }]
      }));
    } catch (err) {
      setError(err instanceof Error ? err.message : '宇宙通信に失敗しました');
    } finally {
      setIsLoading(false);
    }
  };

  const handleReset = () => {
    setGameState({
      stats: INITIAL_STATS,
      inventory: { cargo: [], equipment: ['使い古したレーザーピストル'] },
      location: '？？？',
      chapter: 'プロローグ',
      history: []
    });
    setLastDiceRoll(null);
    handleInitialStart();
  };

  // Helper to parse choices from narrative
  const parseChoices = (narrative: string) => {
    const lines = narrative.split('\n');
    const choices = lines
      .filter(l => /^[A-D]\)/.test(l.trim()))
      .map(l => l.trim());
    return choices;
  };

  const lastMessage = gameState.history[gameState.history.length - 1];
  const currentChoices = lastMessage?.role === 'assistant' ? parseChoices(lastMessage.content) : [];

  return (
    <div className="h-screen bg-zinc-950 text-zinc-300 flex flex-col font-sans overflow-hidden border-4 border-zinc-800">
      {/* Header Bar */}
      <header className="h-16 border-b border-zinc-800 flex items-center justify-between px-6 bg-zinc-900/50 flex-shrink-0">
        <div className="flex items-center gap-4">
          <div className="w-3 h-3 bg-orange-500 rounded-full animate-pulse"></div>
          <h1 className="text-xl font-black tracking-tighter text-zinc-100 uppercase">
            Frontier・Stars <span className="text-orange-500">- 銀河の運び屋 -</span>
          </h1>
        </div>
        <div className="flex items-center gap-6 font-mono text-xs">
          <div className="hidden sm:flex flex-col items-end">
            <span className="text-zinc-500 uppercase">System Status</span>
            <span className={cn("text-zinc-200", isLoading ? "animate-pulse text-orange-500" : "text-zinc-200")}>
              {isLoading ? "RECEIVING SIGNAL..." : "CONNECTION STABLE"}
            </span>
          </div>
          <div className="w-px h-8 bg-zinc-800 hidden sm:block"></div>
          <div className="flex flex-col items-end">
            <span className="text-zinc-500 uppercase">Sector</span>
            <span className="text-zinc-200 uppercase tracking-wider">{gameState.location || "UNKNOWN"}</span>
          </div>
        </div>
      </header>

      <main className="flex-1 flex overflow-hidden">
        {/* Left Panel: Narrative & Choices */}
        <section className="flex-1 flex flex-col border-r border-zinc-800 bg-black/20 overflow-hidden">
          <div 
            ref={scrollRef}
            className="flex-1 overflow-y-auto p-8 scroll-smooth"
          >
            <div className="max-w-3xl mx-auto space-y-12 pb-20">
              <AnimatePresence mode="popLayout">
                {gameState.history.map((msg, idx) => (
                  <motion.div
                    key={msg.timestamp + idx}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={cn(
                      msg.role === 'user' ? "pl-12 border-l border-zinc-800" : ""
                    )}
                  >
                    {msg.role === 'user' ? (
                      <div>
                        <div className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-2">Transmission</div>
                        <p className="text-zinc-400 font-mono italic">「{msg.content}」</p>
                      </div>
                    ) : (
                      <div className="prose prose-zinc prose-invert max-w-none">
                        <ReactMarkdown 
                          components={{
                            h2: ({node, ...props}) => (
                              <div className="mb-6">
                                <h2 className="text-2xl font-bold text-white flex items-center gap-2" {...props} />
                                <div className="h-px w-32 bg-orange-500 mt-2"></div>
                              </div>
                            ),
                            h3: ({node, children, ...props}) => {
                              const title = String(children);
                              if (title.includes('選択肢')) return null;
                              if (title.includes('現状のログ')) {
                                return <h3 className="text-[10px] font-bold text-zinc-500 uppercase tracking-[0.2em] mb-4 mt-8 flex items-center gap-2 before:w-1 before:h-1 before:bg-orange-500" {...props}>{children}</h3>;
                              }
                              return <h3 className="text-sm font-bold text-zinc-300 mt-6 mb-2" {...props}>{children}</h3>;
                            },
                            li: ({node, children, ...props}) => {
                              const text = React.Children.toArray(children).join('');
                              
                              if (/^[A-D]\)/.test(text.trim())) return null;

                              let colorClass = "text-zinc-400";
                              let icon = "•";
                              
                              if (text.includes('[ALERT]')) {
                                colorClass = "text-red-400";
                                icon = "⚠";
                              } else if (text.includes('[INFO]')) {
                                colorClass = "text-blue-400";
                                icon = "i";
                              } else if (text.includes('[DEBUG]')) {
                                colorClass = "text-zinc-500";
                                icon = "λ";
                              } else if (text.includes('[MISSION]')) {
                                colorClass = "text-orange-400";
                                icon = "◆";
                              } else if (text.includes('[SYSTEM]')) {
                                colorClass = "text-emerald-400";
                                icon = "⚙";
                              }
                              
                              return (
                                <li className={cn(
                                  "mb-1 font-mono text-[13px] list-none flex items-start gap-3 p-2 bg-zinc-900/30 border-l-2 border-transparent transition-all hover:bg-zinc-900/50 hover:border-zinc-700",
                                  colorClass.includes('red') ? "hover:border-red-500/50" : 
                                  colorClass.includes('blue') ? "hover:border-blue-500/50" : 
                                  colorClass.includes('orange') ? "hover:border-orange-500/50" : 
                                  colorClass.includes('emerald') ? "hover:border-emerald-500/50" : ""
                                )} {...props}>
                                  <span className={cn("opacity-60 font-bold w-4 flex-shrink-0 text-center")}>{icon}</span>
                                  <span className={colorClass}>{children}</span>
                                </li>
                              );
                            },
                            p: ({node, ...props}) => <p className="text-base leading-relaxed text-zinc-300/90 mb-6 italic font-serif selection:bg-orange-500 selection:text-black" {...props} />
                          }}
                        >
                          {msg.content}
                        </ReactMarkdown>
                      </div>
                    )}
                  </motion.div>
                ))}
              </AnimatePresence>

              {lastDiceRoll && (
                <motion.div 
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="bg-orange-500/10 border border-orange-500/30 rounded p-4 flex items-center justify-between"
                >
                  <div>
                    <span className="text-xs font-bold text-orange-500 uppercase">🎲 ダイス判定: {lastDiceRoll.target}</span>
                    <div className="text-xl font-bold text-white mt-1">
                      結果: <span className="text-orange-400">1d20 = {lastDiceRoll.result}</span> / <span className="text-zinc-500 text-sm font-normal">DC: {lastDiceRoll.dc}</span>
                    </div>
                  </div>
                  <div className={cn(
                    "px-4 py-1 font-black text-sm uppercase rounded",
                    lastDiceRoll.success ? "bg-orange-500 text-black" : "bg-red-500 text-white"
                  )}>
                    {lastDiceRoll.success ? "成功" : "失敗"}
                  </div>
                </motion.div>
              )}

              {isLoading && (
                <div className="flex items-center gap-3 text-orange-500 animate-pulse font-mono text-xs uppercase tracking-widest">
                   <Loader2 className="w-4 h-4 animate-spin" />
                   Decoding incoming data stream...
                </div>
              )}

              {error && (
                <div className="bg-red-500/10 border border-red-500/30 rounded p-4 text-red-500 font-mono text-xs">
                  [SYSTEM_ERROR]: {error}
                </div>
              )}
            </div>
          </div>

          {/* Choices Area */}
          <div className="p-6 bg-zinc-900/80 border-t border-zinc-800 flex-shrink-0 relative">
            {gameState.stats.hull <= 0 && (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="absolute inset-0 z-20 bg-black/90 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center"
              >
                <Skull className="w-16 h-16 text-red-500 mb-4 animate-bounce" />
                <h2 className="text-2xl font-black text-white uppercase tracking-tighter mb-2">Game Over</h2>
                <p className="text-zinc-500 text-sm mb-6">船は宇宙の藻屑となった。アンタの冒険もここまでだ。</p>
                <button 
                  onClick={handleReset}
                  className="px-8 py-3 bg-white text-black font-black uppercase text-sm rounded hover:bg-orange-500 transition-colors"
                >
                  新しい人生を始める
                </button>
              </motion.div>
            )}
            
            <div className="max-w-3xl mx-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
                {currentChoices.map((choice, i) => (
                  <button 
                    key={i}
                    onClick={() => handleSendMessage(choice)}
                    disabled={isLoading}
                    className="group flex items-start gap-4 p-4 rounded border border-zinc-700 hover:bg-zinc-800 hover:border-orange-500/50 transition-all text-left disabled:opacity-50"
                  >
                    <span className="bg-zinc-800 group-hover:bg-orange-500 group-hover:text-black text-orange-500 px-2 py-0.5 rounded font-bold transition-colors">
                      {choice.charAt(0)}
                    </span>
                    <div>
                      <div className="font-bold text-zinc-100 group-hover:text-white">{choice.slice(3)}</div>
                    </div>
                  </button>
                ))}
                
                {/* Manual Input Trigger or Placeholder */}
                <div className="relative group">
                  <form 
                    onSubmit={(e) => { e.preventDefault(); handleSendMessage(); }}
                    className="h-full"
                  >
                    <input 
                      type="text"
                      value={userInput}
                      onChange={(e) => setUserInput(e.target.value)}
                      placeholder="コマンドを入力..."
                      disabled={isLoading}
                      className="w-full h-full bg-zinc-800/30 border border-zinc-700 border-dashed rounded p-4 text-sm focus:outline-none focus:border-orange-500/50 transition-all text-zinc-300 placeholder:text-zinc-600 italic"
                    />
                    <button 
                      type="submit" 
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-zinc-600 hover:text-orange-500 transition-colors"
                      disabled={!userInput.trim() || isLoading}
                    >
                      <Send className="w-4 h-4" />
                    </button>
                  </form>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Right Panel: Status & Inventory */}
        <aside className="w-80 flex flex-col bg-zinc-900/30 border-l border-zinc-800 overflow-y-auto">
          {/* Statistics */}
          <div className="p-6 border-b border-zinc-800">
            <h3 className="text-xs font-bold text-zinc-500 uppercase tracking-widest mb-6">📊 船長ステータス</h3>
            
            <div className="space-y-6">
              <div>
                <div className="flex justify-between text-xs mb-2">
                  <span className="text-zinc-400">船体強度</span>
                  <span className="text-blue-400 font-mono">{gameState.stats.hull}%</span>
                </div>
                <div className="h-2 bg-zinc-800 rounded-full overflow-hidden">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${gameState.stats.hull}%` }}
                    className={cn("h-full transition-colors", gameState.stats.hull < 30 ? "bg-red-500" : "bg-blue-500")} 
                  />
                </div>
              </div>
              
              <div>
                <div className="flex justify-between text-xs mb-2">
                  <span className="text-zinc-400">燃料残量</span>
                  <span className="text-orange-400 font-mono">{gameState.stats.fuel}%</span>
                </div>
                <div className="h-2 bg-zinc-800 rounded-full overflow-hidden">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${gameState.stats.fuel}%` }}
                    className="h-full bg-orange-500" 
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="bg-zinc-800/50 p-3 rounded border border-zinc-700">
                  <div className="text-[10px] text-zinc-500 uppercase">クレジット</div>
                  <div className="text-lg font-bold text-white font-mono">
                    {gameState.stats.credits.toLocaleString()} <span className="text-[10px] text-zinc-400 font-normal uppercase">cr</span>
                  </div>
                </div>
                <div className="bg-zinc-800/50 p-3 rounded border border-zinc-700">
                  <div className="text-[10px] text-zinc-500 uppercase">悪評</div>
                  <div className="text-lg font-bold text-red-500 font-mono">{gameState.stats.reputation}</div>
                </div>
              </div>
            </div>
          </div>

          {/* Inventory */}
          <div className="p-6 flex-1 flex flex-col">
            <h3 className="text-xs font-bold text-zinc-500 uppercase tracking-widest mb-4">📦 インベントリ</h3>
            
            <div className="space-y-4">
              <div>
                <div className="text-[10px] text-zinc-500 uppercase mb-2">運送中の荷物</div>
                <div className="space-y-2">
                  {gameState.inventory.cargo.length > 0 ? gameState.inventory.cargo.map((item, i) => (
                    <div key={i} className="bg-zinc-800/30 p-2 rounded border border-zinc-800 flex gap-3">
                      <div className="w-10 h-10 bg-zinc-800 border border-zinc-700 rounded flex items-center justify-center text-lg">📦</div>
                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-bold truncate">{item}</div>
                        <div className="text-[10px] text-zinc-500 uppercase tracking-tighter">Certified Cargo</div>
                      </div>
                    </div>
                  )) : (
                    <div className="text-[10px] text-zinc-600 font-mono italic">NO CARGO ON BOARD</div>
                  )}
                </div>
              </div>

              <div>
                <div className="text-[10px] text-zinc-500 uppercase mb-2">個人装備</div>
                <div className="space-y-2">
                  {gameState.inventory.equipment.map((item, i) => (
                    <div key={i} className="bg-zinc-800/30 p-2 rounded border border-zinc-800 flex gap-3">
                      <div className="w-10 h-10 bg-zinc-800 border border-zinc-700 rounded flex items-center justify-center text-lg">🔧</div>
                      <div>
                        <div className="text-xs font-bold">{item}</div>
                        <div className="text-[10px] text-zinc-500 uppercase tracking-tighter font-mono italic">Primary Slot</div>
                      </div>
                    </div>
                  ))}
                  <div className="bg-zinc-800/10 p-2 rounded border border-zinc-800 border-dashed flex gap-3 opacity-30">
                    <div className="w-10 h-10 border border-zinc-800 rounded border-dashed"></div>
                    <div className="flex items-center text-[10px] text-zinc-600 font-mono uppercase">Empty Slot</div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Footer Controls */}
          <div className="p-4 bg-zinc-950 border-t border-zinc-800 grid grid-cols-3 gap-2 flex-shrink-0">
            <button className="p-2 text-[10px] bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 hover:border-zinc-700 rounded uppercase font-bold text-zinc-500 hover:text-zinc-300 transition-colors">Map</button>
            <button className="p-2 text-[10px] bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 hover:border-zinc-700 rounded uppercase font-bold text-zinc-500 hover:text-zinc-300 transition-colors">Log</button>
            <button className="p-2 text-[10px] bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 hover:border-zinc-700 rounded uppercase font-bold text-zinc-500 hover:text-zinc-300 transition-colors">Config</button>
          </div>
        </aside>
      </main>
    </div>
  );
}
