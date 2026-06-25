/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { initializeApp, getApp, getApps } from 'firebase/app';
import { getAuth, signInWithPopup, GoogleAuthProvider, onAuthStateChanged, User, signOut } from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

let app: any = null;
let auth: any = null;

try {
  app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
  auth = getAuth(app);
} catch (e) {
  console.error('Firebase initialization error (possibly blocked by iframe/sandbox restrictions):', e);
}

export { auth };

const provider = new GoogleAuthProvider();
provider.addScope('https://www.googleapis.com/auth/drive.file');
provider.addScope('https://www.googleapis.com/auth/spreadsheets');

let cachedAccessToken: string | null = null;
let isSigningIn = false;

export const initGoogleAuth = (
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: () => void
) => {
  if (!auth) {
    if (onAuthFailure) onAuthFailure();
    return () => {};
  }
  return onAuthStateChanged(auth, async (user) => {
    if (user) {
      if (cachedAccessToken) {
        if (onAuthSuccess) onAuthSuccess(user, cachedAccessToken);
      } else {
        if (onAuthFailure) onAuthFailure();
      }
    } else {
      cachedAccessToken = null;
      if (onAuthFailure) onAuthFailure();
    }
  });
};

export const googleSignIn = async () => {
  if (!auth) {
    throw new Error('গুগল সাইন-ইন সচল নয়। ব্রাউজার সিকিউরিটি পলিসি বা আইফ্রেম ব্লকের কারণে এটি হতে পারে। অনুগ্রহ করে নতুন ট্যাবে অ্যাপটি ওপেন করে চেষ্টা করুন।');
  }
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('গুগল অ্যাকাউন্ট থেকে অ্যাক্সেস টোকেন পাওয়া যায়নি।');
    }
    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } catch (error) {
    console.error('Sign in error:', error);
    throw error;
  } finally {
    isSigningIn = false;
  }
};

export const googleSignOut = async () => {
  if (!auth) return;
  await signOut(auth);
  cachedAccessToken = null;
};

export const getCachedAccessToken = () => cachedAccessToken;

// Google Sheets REST API Integrations

export const createSpreadsheet = async (token: string, title: string): Promise<{ spreadsheetId: string; spreadsheetUrl: string }> => {
  const res = await fetch('https://sheets.googleapis.com/v4/spreadsheets', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      properties: {
        title: title,
      },
    }),
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.error?.message || 'নতুন গুগল শিট তৈরি করতে ব্যর্থ হয়েছে।');
  }

  const data = await res.json();
  return {
    spreadsheetId: data.spreadsheetId,
    spreadsheetUrl: data.spreadsheetUrl,
  };
};

export const getSpreadsheetSheets = async (token: string, spreadsheetId: string): Promise<string[]> => {
  const res = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}?fields=sheets.properties.title`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.error?.message || 'স্প্রেডশীটের বিবরণ দেখতে ব্যর্থ হয়েছে। আইডিটি সঠিক কিনা পরীক্ষা করুন।');
  }

  const data = await res.json();
  return (data.sheets || []).map((s: any) => s.properties?.title || '').filter(Boolean);
};

export const addSheetTab = async (token: string, spreadsheetId: string, sheetTitle: string): Promise<void> => {
  const res = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}:batchUpdate`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      requests: [
        {
          addSheet: {
            properties: {
              title: sheetTitle,
            },
          },
        },
      ],
    }),
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.error?.message || `নতুন ট্যাব (${sheetTitle}) তৈরি করতে ব্যর্থ হয়েছে।`);
  }
};

export const clearSheetValues = async (token: string, spreadsheetId: string, range: string): Promise<void> => {
  const res = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(range)}:clear`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.error?.message || 'শীটের পূর্বের ডেটা মুছতে ব্যর্থ হয়েছে।');
  }
};

export const writeSheetValues = async (token: string, spreadsheetId: string, range: string, values: any[][]): Promise<void> => {
  const res = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(range)}?valueInputOption=USER_ENTERED`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      values: values,
    }),
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.error?.message || 'শীটে ডেটা লিখতে ব্যর্থ হয়েছে।');
  }
};

export const readSheetValues = async (token: string, spreadsheetId: string, range: string): Promise<any[][]> => {
  const res = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(range)}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.error?.message || 'শীট থেকে ডেটা পড়তে ব্যর্থ হয়েছে।');
  }

  const data = await res.json();
  return data.values || [];
};

// Export fully-formed dataset to a Google Sheet (Creating the tab if not present, clearing, and overwriting)
export const syncDatasetToGoogleSheet = async (
  token: string,
  spreadsheetId: string,
  sheetTitle: string,
  headers: string[],
  rows: any[][]
): Promise<void> => {
  // 1. Check if tab exists
  const existingSheets = await getSpreadsheetSheets(token, spreadsheetId);
  const tabExists = existingSheets.some(title => title.toLowerCase() === sheetTitle.toLowerCase());

  // 2. Create tab if not exists
  if (!tabExists) {
    await addSheetTab(token, spreadsheetId, sheetTitle);
  }

  // 3. Clear existing values to prevent leftover rows
  await clearSheetValues(token, spreadsheetId, sheetTitle);

  // 4. Overwrite values (include headers as first row)
  const fullValues = [headers, ...rows];
  await writeSheetValues(token, spreadsheetId, `${sheetTitle}!A1`, fullValues);
};
