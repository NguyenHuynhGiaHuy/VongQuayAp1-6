/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Winner } from '../types';

/**
 * Appends a winner's record to the specified Google Sheet.
 * Bulletproof fallback strategy to find the right sheet name.
 */
export async function appendWinnerToSheet(
  accessToken: string,
  spreadsheetId: string,
  winner: Omit<Winner, 'sheetSynced'>,
  sheetTabName?: string
): Promise<{ success: boolean; error?: string; targetSheet?: string }> {
  const rowValues = [
    winner.id,
    winner.fullName,
    winner.phoneNumber,
    winner.email || 'N/A',
    winner.prize,
    winner.timestamp,
    'Chưa trao quà', // Status
    winner.notes || ''
  ];

  // List of candidate sheet names to try, starting with the configured tab name first!
  const targetTab = sheetTabName || 'Trúng thưởng';
  const sheetNames = Array.from(new Set([targetTab, 'Trúng thưởng', 'Sheet1', 'Trang tính 1', ''])).filter(Boolean);

  for (const sheetName of sheetNames) {
    const range = sheetName ? `'${sheetName}'!A:H` : 'A:H';
    const url = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(range)}:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`;

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          range,
          majorDimension: 'ROWS',
          values: [rowValues],
        }),
      });

      if (response.ok) {
        return { success: true, targetSheet: sheetName || 'Trang mặc định' };
      }

      const resData = await response.json().catch(() => ({}));
      console.warn(`Failed appending to sheet [${sheetName}]:`, resData);

      // If it's a authorization error, don't try other sheets, fail fast
      if (response.status === 401 || response.status === 403) {
        return {
          success: false,
          error: `Không có quyền truy cập Google Sheets (Mã lỗi: ${response.status}). Vui lòng kiểm tra quyền tài khoản.`,
        };
      }
    } catch (err: any) {
      console.error(`Network error writing to sheet [${sheetName}]:`, err);
    }
  }

  return {
    success: false,
    error: 'Không thể ghi nhận dữ liệu vào bất kỳ sheet nào trong file. Vui lòng kiểm tra liên kết bảng tính hoặc quyền chia sẻ.',
  };
}

/**
 * Optional helper to initialize header row if the sheet is completely empty.
 * We can append headers if they don't exist by reading the sheet first.
 */
export async function initializeSheetHeadersIfNeeded(
  accessToken: string,
  spreadsheetId: string,
  sheetName: string = 'Trúng thưởng'
): Promise<boolean> {
  const checkUrl = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/'${encodeURIComponent(sheetName)}'!A1:H1`;

  try {
    const response = await fetch(checkUrl, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    if (response.status === 404) {
      // Need to create sheet tab first
      const createSheetUrl = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}:batchUpdate`;
      await fetch(createSheetUrl, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          requests: [
            {
              addSheet: {
                properties: {
                  title: sheetName,
                  gridProperties: { rowCount: 1000, columnCount: 10 },
                },
              },
            },
          ],
        }),
      });
    }

    // Now, write headers anyway if they are not there
    const headers = [
      'Mã Trúng Thưởng',
      'Họ Và Tên',
      'Số Điện Thoại',
      'Email',
      'Món Quà Trúng',
      'Thời Gian Trúng',
      'Trạng Thái',
      'Ghi Chú',
    ];

    const writeUrl = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/'${encodeURIComponent(sheetName)}'!A1:H1?valueInputOption=USER_ENTERED`;
    await fetch(writeUrl, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        range: `'${sheetName}'!A1:H1`,
        majorDimension: 'ROWS',
        values: [headers],
      }),
    });

    return true;
  } catch (err) {
    console.error('Error initializing headers:', err);
    return false;
  }
}
