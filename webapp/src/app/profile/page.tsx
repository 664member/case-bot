"use client";
import { useEffect, useState } from "react";
import { api, ApiInventoryItem, ApiProfile, ApiPromoInfo } from "@/lib/api";
import { haptic } from "@/lib/telegram";

const rarityLine: Record<string, string> = {
  Consumer: "bg-zinc-400",
  Industrial: "bg-sky-400",
  "Mil-Spec": "bg-blue-500",
  Restricted: "bg-purple-500",
  Classified: "bg-pink-500",
  Covert: "bg-red-500",
  "Rare Special": "bg-amber-400",
  Contraband: "bg-orange-500",
  Common: "bg-zinc-400",
  Rare: "bg-blue-500",
  Epic: "bg-purple-500",
  Legendary: "bg-amber-400",
};

export default function Profile() {
  const [p, setP] = useState<ApiProfile | null>(null);
  const [items, setItems] = useState<ApiInventoryItem[]>([]);
  const [promo, setPromo] = useState<ApiPromoInfo | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sellingId, setSellingId] = useState<number | null>(null);
  
  // Состояния для активации промокода
  const [inputCode, setInputCode] = useState("");
  const [activatingPromo, setActivatingPromo] = useState(false);
  const [copied, setCopied] = useState(false);

  const loadAll = async () => {
    try {
      const [prof, inv, pr] = await Promise.all([
        api.getProfile(),
        api.getInventory(),
        api.getPromo()
      ]);
      setP(prof);
      setItems(inv);
      setPromo(pr);
    } catch (e: any) {
      setError(e.message);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const sellItem = async (id: number) => {
    setSellingId(id);
    try {
      const res = await api.sellItem(id);
      haptic("success");
      setP((prev) => (prev ? { ...prev, balance: res.new_balance } : prev));
      setItems((arr) => arr.filter((it) => it.id !== id));
    } catch (e: any) {
      haptic("error");
      alert(e.message);
    } finally {
      setSellingId(null);
    }
  };

  const handleActivatePromo = async () => {
    if (!inputCode.trim()) return;
    setActivatingPromo(true);
    try {
      const res = await api.activatePromo(inputCode.trim());
      haptic("success");
      alert(res.message);
      setInputCode("");
      await loadAll(); // Обновляем баланс и счетчик приглашенных
    } catch (e: any) {
      haptic("error");
      alert(e.message);
    } finally {
      setActivatingPromo(false);
    }
  };

  const copyPromo = () => {
    if (!promo) return;
    
    // Способ 1: современный API (если сработает)
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(promo.code).catch(() => {
        fallbackCopy(promo.code);
      });
    } else {
      fallbackCopy(promo.code);
    }
  };

  const fallbackCopy = (text: string) => {
    const textArea = document.createElement("textarea");
    textArea.value = text;
    textArea.style.position = "fixed";
    textArea.style.left = "-9999px";
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();
    try {
      document.execCommand("copy");
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      alert("Не удалось скопировать. Ваш код: " + text);
    }
    document.body.removeChild(textArea);
  };

  return (
    <main className="min-h-screen p-4 flex flex-col gap-3 pb-32">
      <h1 className="text-2xl font-bold">👤 {p?.first_name ?? "Профиль"}</h1>
      {error && <div className="text-red-400 text-sm">Ошибка: {error}</div>}

      {/* Блок с балансом и статой */}
      <div className="bg-[#131824] rounded-lg p-4 space-y-2 text-sm">
        <div>Username: @{p?.username ?? "—"}</div>
        <div>Баланс: <span className="text-amber-400">{p?.balance ?? "..."} 🪙</span></div>
        <div>Streak: {p?.streak ?? 0} дней</div>
        <div className="flex justify-between pt-2 border-t border-zinc-800">
          <span className="text-zinc-400">Открыто кейсов:</span>
          <span className="text-amber-400 font-bold">{p?.total_cases_opened ?? 0}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-zinc-400">Любимый кейс:</span>
          <span className="text-zinc-100">{p?.favorite_case ?? "—"}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-zinc-400">Самый дорогой дроп:</span>
          <span className="text-amber-400 font-bold text-right">
            {p?.best_drop_name ?? "—"} {p?.best_drop_price ? `(${p.best_drop_price} 🪙)` : ""}
          </span>
        </div>
      </div>

      {/* Блок промокодов (между личной инфой и инвентарём) */}
      <div className="bg-[#131824] rounded-lg p-4 flex flex-col gap-3">
        <div className="text-sm font-bold">👥 Промокоды</div>
        
        {/* Свой промокод */}
        {promo && (
          <div className="flex flex-col gap-1">
            <div className="text-xs text-zinc-400">Ваш код (приглашено: {promo.invited_count} чел.)</div>
            <div className="flex gap-2">
              <div className="flex-1 bg-black/40 rounded px-3 py-2 text-center text-lg font-mono tracking-widest text-amber-400 font-bold">
                {promo.code}
              </div>
              <button
                onClick={copyPromo}
                className="bg-zinc-800 px-4 rounded-lg text-sm font-bold active:scale-95 transition-transform"
              >
                {copied ? "✅" : "📋"}
              </button>
            </div>
          </div>
        )}

        {/* Активация чужого */}
        <div className="flex flex-col gap-1 mt-1">
          <div className="text-xs text-zinc-400">Активировать чужой код</div>
          <div className="flex gap-2">
            <input
              type="text"
              value={inputCode}
              onChange={(e) => setInputCode(e.target.value.toUpperCase())}
              placeholder="Введите код"
              className="flex-1 bg-black/40 rounded px-3 py-2 text-sm text-white border border-zinc-700 focus:border-amber-400 outline-none"
            />
            <button
              onClick={handleActivatePromo}
              disabled={activatingPromo || !inputCode.trim()}
              className="bg-gradient-to-r from-purple-600 to-blue-600 px-4 rounded-lg text-sm font-bold active:scale-95 transition-transform disabled:opacity-50"
            >
              {activatingPromo ? "..." : "Ввод"}
            </button>
          </div>
        </div>
      </div>

      {/* Инвентарь */}
      <h2 className="text-lg font-bold mt-2">🎒 Инвентарь ({items.length})</h2>
      {items.length === 0 && (
        <div className="bg-[#131824] rounded-lg p-4 text-zinc-500 text-sm">Пока пусто — открой кейс.</div>
      )}
      <div className="grid grid-cols-2 gap-3">
        {items.map((it) => {
          const line = rarityLine[it.rarity] || rarityLine.Consumer;
          return (
            <div key={it.id} className="bg-[#131824] border border-zinc-800/80 rounded-lg overflow-hidden flex flex-col">
              <div className="relative h-28 flex items-center justify-center p-2">
                {it.image_url ? (
                  <img src={it.image_url} alt={it.name} className="w-full h-full object-contain" />
                ) : (
                  <div className="text-3xl opacity-20">?</div>
                )}
                <div className="absolute top-1 right-2 text-[10px] text-zinc-400 font-mono">
                  {it.quality ?? ""}{it.is_stattrak ? " ★ST" : ""}
                </div>
              </div>
              <div className="px-2 pb-2 flex flex-col gap-1">
                <div className="text-xs font-bold text-zinc-100 truncate">{it.name}</div>
                <div className="text-[10px] text-zinc-500 uppercase">{it.rarity}</div>
                <button
                  onClick={() => sellItem(it.id)}
                  disabled={sellingId === it.id}
                  className="mt-1 w-full bg-amber-600 hover:bg-amber-500 rounded text-xs font-bold py-1 active:scale-95 transition-transform disabled:opacity-50"
                >
                  {sellingId === it.id ? "..." : `Продать за ${it.sell_price ?? 0} 🪙`}
                </button>
              </div>
              <div className={`h-1 w-full ${line}`} />
            </div>
          );
        })}
      </div>
    </main>
  );
}