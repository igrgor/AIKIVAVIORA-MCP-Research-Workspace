const COIN_IDS: Record<string, string> = {
  bitcoin: "bitcoin",
  биткоин: "bitcoin",
  btc: "bitcoin",
  ethereum: "ethereum",
  эфириум: "ethereum",
  eth: "ethereum",
  solana: "solana",
  солана: "solana",
  sol: "solana",
  xrp: "ripple",
  ripple: "ripple",
  рипл: "ripple",
  bnb: "binancecoin",
  binance: "binancecoin",
  dogecoin: "dogecoin",
  doge: "dogecoin",
  cardano: "cardano",
  ada: "cardano",
  avalanche: "avalanche-2",
  avax: "avalanche-2",
  polygon: "matic-network",
  matic: "matic-network",
  polkadot: "polkadot",
  dot: "polkadot",
  chainlink: "chainlink",
  link: "chainlink",
  litecoin: "litecoin",
  ltc: "litecoin",
  uniswap: "uniswap",
  uni: "uniswap",
  shiba: "shiba-inu",
  shib: "shiba-inu",
  ton: "the-open-network",
  toncoin: "the-open-network",
  usdt: "tether",
  tether: "tether",
  usdc: "usd-coin",
  pepe: "pepe",
};

export interface RouterDecision {
  useTavily: boolean;
  useCoinGecko: boolean;
  coinIds: string[];
  queryType: "price" | "top" | "news" | "comparison" | "analysis" | "general";
  tavilyQuery: string;
  isInvestmentQuery: boolean;
}

export function classifyQuery(message: string): RouterDecision {
  const lower = message.toLowerCase();

  const foundCoins: string[] = [];
  for (const [keyword, coinId] of Object.entries(COIN_IDS)) {
    if (lower.includes(keyword) && !foundCoins.includes(coinId)) {
      foundCoins.push(coinId);
    }
  }

  const topKeywords = ["топ", "top", "лучш", "рейтинг", "список", "рынок", "капитализация", "ranking", "market"];
  const priceKeywords = ["цена", "курс", "стоимость", "price", "цены", "сколько стоит"];
  const newsKeywords = ["новост", "news", "событ", "обновлен", "слух", "анонс", "последн", "свеж"];
  const compKeywords = ["сравн", "против", "compare", "vs", "или", "лучше", "или", "разниц"];
  const analysisKeywords = ["почему", "причина", "вырос", "упал", "анализ", "обзор", "explain", "why", "тренд"];
  const investmentKeywords = ["купить", "продать", "стоит ли", "инвестир", "buy", "sell", "invest", "вложить", "портфель"];

  const isTop = topKeywords.some((k) => lower.includes(k));
  const isPrice = priceKeywords.some((k) => lower.includes(k));
  const isNews = newsKeywords.some((k) => lower.includes(k));
  const isComparison = compKeywords.some((k) => lower.includes(k));
  const isAnalysis = analysisKeywords.some((k) => lower.includes(k));
  const isInvestment = investmentKeywords.some((k) => lower.includes(k));

  let queryType: RouterDecision["queryType"] = "general";
  if (isTop) queryType = "top";
  else if (isComparison) queryType = "comparison";
  else if (isAnalysis) queryType = "analysis";
  else if (isPrice && foundCoins.length > 0) queryType = "price";
  else if (isNews) queryType = "news";

  let useTavily = false;
  let useCoinGecko = false;

  if (isTop || queryType === "price" || isComparison) useCoinGecko = true;
  if (foundCoins.length > 0 && queryType !== "news") useCoinGecko = true;
  if (isNews || isAnalysis || queryType === "general") useTavily = true;
  if (isInvestment) { useTavily = true; useCoinGecko = true; }
  if (queryType === "comparison") { useTavily = true; useCoinGecko = true; }
  if (!useTavily && !useCoinGecko) { useTavily = true; useCoinGecko = true; }

  const coinName = foundCoins[0]
    ? Object.entries(COIN_IDS).find(([, v]) => v === foundCoins[0])?.[0] || foundCoins[0]
    : "криптовалют";

  const tavilyQuery =
    isTop ? "cryptocurrency market top coins today news"
    : isAnalysis ? `${coinName} cryptocurrency price reason analysis today`
    : isComparison ? `${foundCoins.map((c) => c).join(" vs ")} cryptocurrency comparison 2024`
    : foundCoins.length > 0 ? `${coinName} cryptocurrency news today`
    : `cryptocurrency market news today`;

  return {
    useTavily,
    useCoinGecko,
    coinIds: foundCoins,
    queryType,
    tavilyQuery,
    isInvestmentQuery: isInvestment,
  };
}
