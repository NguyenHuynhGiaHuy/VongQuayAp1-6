/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Winner {
  id: string;
  fullName: string;
  phoneNumber: string;
  email?: string;
  prize: string;
  timestamp: string;
  sheetSynced: boolean;
  notes?: string;
}

export interface PrizeItem {
  id: string;
  name: string;
  color: string;
  textColor: string;
  probability: number; // probability value out of 100
}
