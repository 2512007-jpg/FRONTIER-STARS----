/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface GameStats {
  credits: number;
  hull: number;
  fuel: number;
  reputation: number;
}

export interface Inventory {
  cargo: string[];
  equipment: string[];
}

export interface GameState {
  stats: GameStats;
  inventory: Inventory;
  location: string;
  chapter: string;
  history: GameMessage[];
}

export interface GameMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
}

export interface GMResponse {
  narrative: string;
  stats: GameStats;
  inventory: Inventory;
  location: string;
  chapter: string;
  diceRoll?: {
    target: string;
    result: number;
    dc: number;
    success: boolean;
  };
}
