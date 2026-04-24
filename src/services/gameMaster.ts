/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { GoogleGenAI, Type } from "@google/genai";
import { GMResponse, GameMessage, GameStats, Inventory } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const SYSTEM_PROMPT = `
あなたは、テキストアドベンチャーゲーム『FRONTIER・STARS -銀河の運び屋-』の熟練したゲームマスター（GM）です。

# 世界観・トーン (描写の黄金比)
- 8割: ブラックコメディ（皮肉、不運、ボロい機材、強欲な依頼人）
- 1割: 本気の宇宙の恐怖（静寂の狂気、未知の生命体、真空の絶望）
- 1割: 叙情的なSF（星々の輝き、孤独な航海、銀河の悠久）

# 舞台設定
- 宇宙船: 『スターダスト・タートル号』。名前は立派だが、実際はテープと祈りで繋ぎ止められた鉄屑。
- 貨物: 普通の荷物は届かない。呪われた石、喋るコンテナ、違法な生体パーツなどが主。

# 判定システム
- ユーザーの重要な決断、または無謀な試みには必ず DC（目標値）を設定した 1d20 ダイス判定を行ってください。
- クリティカル(20): 伝説的な大成功。
- ファンブル(1): 致命的な大失態（機材爆発、悪評激増、即座に瀕死など）。

# 出力ルール
- 常にJSON形式で返却してください。
- narrative フィールドには Markdown を使用し、以下のセクションを必ず含めてください：
  1. ## 🚀 [現在のロケーション]
  2. [物語の描写（状況に合わせてトーンを劇的に変えること）]
  3. ### 📋 現状のログ (箇条書きで、システム的な状況を3つ程度、カラー提示付きのタグ ([ALERT], [INFO], [DEBUG]) を含める)
  4. ### 🛠 選択肢 (A)〜(C) の形式で提示。Dは自由入力。
`;

export async function processGameTurn(
  history: GameMessage[],
  currentStats: GameStats,
  currentInventory: Inventory
): Promise<GMResponse> {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: history.map(h => ({
      role: h.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: h.content }]
    })),
    config: {
      systemInstruction: SYSTEM_PROMPT,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          narrative: { type: Type.STRING },
          stats: {
            type: Type.OBJECT,
            properties: {
              credits: { type: Type.NUMBER },
              hull: { type: Type.NUMBER },
              fuel: { type: Type.NUMBER },
              reputation: { type: Type.NUMBER },
            },
            required: ["credits", "hull", "fuel", "reputation"]
          },
          inventory: {
            type: Type.OBJECT,
            properties: {
              cargo: { type: Type.ARRAY, items: { type: Type.STRING } },
              equipment: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: ["cargo", "equipment"]
          },
          location: { type: Type.STRING },
          chapter: { type: Type.STRING },
          diceRoll: {
            type: Type.OBJECT,
            properties: {
              target: { type: Type.STRING },
              result: { type: Type.NUMBER },
              dc: { type: Type.NUMBER },
              success: { type: Type.BOOLEAN },
            }
          }
        },
        required: ["narrative", "stats", "inventory", "location", "chapter"]
      }
    },
  });

  try {
    return JSON.parse(response.text);
  } catch (e) {
    console.error("Failed to parse GM response", e, response.text);
    throw new Error("宇宙通信にノイズが発生しました。もう一度試してください。");
  }
}
