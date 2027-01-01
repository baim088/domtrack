import { z } from "zod";
import { todayISO } from "@/lib/format";
import type { TransactionType } from "@/types/database.types";

export const AI_DAILY_LIMIT = 20;

export interface AiTransactionDraft {
  type: TransactionType;
  title: string;
  amount: number;
  transaction_date: string;
  account_id: string;
  category_id: string;
  note: string;
}

export interface AiQuickAddResult {
  draft?: AiTransactionDraft;
  remainingToday?: number;
  error?: string;
}

const GEMINI_MODELS = ["gemini-2.5-flash-lite", "gemini-2.5-flash"] as const;
const HAS_AMOUNT_HINT_REGEX =
  /\d|\b(goceng|ceban|cepek|seceng|gopek|seribu|sejuta|seratus|ribu|juta|ratus)\b/i;

const aiRawSchema = z.object({
  type: z.enum(["income", "expense"]),
  title: z.string().trim().max(120).default(""),
  amount: z.coerce.number().finite().min(0).max(999_999_999_999),
  transaction_date: z.string().trim().optional().default(""),
  account_id: z.string().trim().optional().default(""),
  category_id: z.string().trim().optional().default(""),
  note: z.string().trim().max(500).optional().default(""),
});

const dailyUsageMap = new Map<string, number>();

function getUsageKey(userId: string, dateISO: string): string {
  return `${userId}:${dateISO}`;
}

function pruneOldUsageKeys(today: string) {
  if (dailyUsageMap.size <= 500) return;
  for (const key of dailyUsageMap.keys()) {
    if (!key.endsWith(`:${today}`)) {
      dailyUsageMap.delete(key);
    }
  }
}

function shiftDaysISO(isoDate: string, deltaDays: number): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, "0")}-${String(
    dt.getUTCDate()
  ).padStart(2, "0")}`;
}

export function isAiQuickAddEnabled(): boolean {
  return Boolean(process.env.GEMINI_API_KEY?.trim());
}

export function getAiRemainingToday(userId: string): number {
  const today = todayISO();
  const used = dailyUsageMap.get(getUsageKey(userId, today)) ?? 0;
  return Math.max(0, AI_DAILY_LIMIT - used);
}

export async function parseTransactionWithGemini(params: {
  text: string;
  userId: string;
  accounts: Array<{ id: string; name: string; type: string }>;
  categories: Array<{ id: string; name: string; type: TransactionType }>;
}): Promise<AiQuickAddResult> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return { error: "Fitur Catat Cepat AI belum diaktifkan di server ini." };
  }

  const text = params.text.trim();
  if (text.length < 3) {
    return { error: "Ketik kalimat transaksi singkat dulu, ya. Contoh: beli kopi 28rb gopay." };
  }
  if (text.length > 240) {
    return { error: "Kalimat terlalu panjang (maksimal 240 karakter)." };
  }
  if (params.accounts.length === 0) {
    return { error: "Buat minimal satu dompet aktif terlebih dulu, ya." };
  }
  if (params.categories.length === 0) {
    return { error: "Buat minimal satu kategori aktif terlebih dulu, ya." };
  }

  const today = todayISO();
  pruneOldUsageKeys(today);
  const usageKey = getUsageKey(params.userId, today);
  const usedToday = dailyUsageMap.get(usageKey) ?? 0;

  if (!HAS_AMOUNT_HINT_REGEX.test(text)) {
    return {
      remainingToday: Math.max(0, AI_DAILY_LIMIT - usedToday),
      error:
        "Nominal uang belum tertulis nih. Sertakan angkanya dulu, contoh: beli kopi 28rb gopay.",
    };
  }

  if (usedToday >= AI_DAILY_LIMIT) {
    return {
      remainingToday: 0,
      error: `Batas Catat Cepat AI hari ini (${AI_DAILY_LIMIT}x) sudah tercapai. Kamu tetap bisa catat manual lewat tombol Tambah Transaksi, ya.`,
    };
  }

  const yesterday = shiftDaysISO(today, -1);
  const twoDaysAgo = shiftDaysISO(today, -2);

  const systemInstruction = [
    "Kamu adalah parser transaksi keuangan pribadi Bahasa Indonesia untuk aplikasi DomTrack.",
    "Tugasmu mengubah 1 kalimat transaksi santai pengguna menjadi JSON terstruktur yang akurat.",
    `Tanggal hari ini (WIB): ${today}. Kemarin: ${yesterday}. Dua hari lalu: ${twoDaysAgo}.`,
    "Aturan wajib:",
    "- Pahami singkatan nominal Indonesia: rb/ribu/k = x1000, jt/juta = x1000000, goceng = 5000, ceban = 10000, cepek = 100000. Contoh: '28rb' -> 28000, '1.5jt' atau '1,5 jt' -> 1500000.",
    "- Jika tidak ada nominal uang yang jelas di kalimat, isi amount = 0.",
    "- Tentukan type: 'income' (gaji, bonus, dapat uang, transfer masuk, freelance, cashback, jual) atau 'expense' (beli, bayar, makan, ngopi, jajan, bensin, parkir, topup, tagihan, dll). Default 'expense' jika ragu.",
    "- Pilih account_id yang paling cocok dari daftar dompet pengguna berdasarkan nama/jenisnya. Jika tidak disebut, pilih dompet pertama.",
    "- Pilih category_id yang paling cocok dari daftar kategori pengguna dan WAJIB memiliki type yang sama dengan type transaksi.",
    "- Buat title singkat, rapi, natural dalam Bahasa Indonesia (contoh: 'Es Kopi Susu', 'Isi Bensin Pertamax', 'Gaji Bulanan').",
    "- Isi transaction_date format YYYY-MM-DD (default tanggal hari ini jika waktu tidak disebut).",
    "- Isi note hanya bila ada detail tambahan penting, jika tidak kosongkan ''.",
  ].join("\n");

  const userPrompt = JSON.stringify({
    kalimat_pengguna: text,
    dompet_aktif: params.accounts,
    kategori_aktif: params.categories,
  });

  const requestBody = {
    system_instruction: {
      parts: [{ text: systemInstruction }],
    },
    contents: [
      {
        role: "user",
        parts: [{ text: userPrompt }],
      },
    ],
    generationConfig: {
      temperature: 0.1,
      responseMimeType: "application/json",
      responseSchema: {
        type: "OBJECT",
        properties: {
          type: { type: "STRING", enum: ["income", "expense"] },
          title: { type: "STRING" },
          amount: { type: "NUMBER" },
          transaction_date: { type: "STRING" },
          account_id: { type: "STRING" },
          category_id: { type: "STRING" },
          note: { type: "STRING" },
        },
        required: [
          "type",
          "title",
          "amount",
          "transaction_date",
          "account_id",
          "category_id",
          "note",
        ],
      },
    },
  };

  let rawJsonText: string | null = null;
  let lastStatus = 0;

  for (const model of GEMINI_MODELS) {
    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": apiKey,
          },
          body: JSON.stringify(requestBody),
          signal: AbortSignal.timeout(12000),
          cache: "no-store",
        }
      );

      lastStatus = response.status;
      if (response.status === 404) {
        continue;
      }

      if (!response.ok) {
        if (response.status === 429) {
          return {
            remainingToday: Math.max(0, AI_DAILY_LIMIT - usedToday),
            error: "Layanan AI sedang ramai. Tunggu sebentar lalu coba lagi, atau catat manual dulu, ya.",
          };
        }
        break;
      }

      const payload = (await response.json()) as {
        candidates?: Array<{
          content?: { parts?: Array<{ text?: string }> };
        }>;
      };
      rawJsonText = payload.candidates?.[0]?.content?.parts?.[0]?.text ?? null;
      if (rawJsonText) break;
    } catch {
      return {
        remainingToday: Math.max(0, AI_DAILY_LIMIT - usedToday),
        error: "Koneksi ke layanan AI sedang lambat. Coba lagi sebentar atau catat manual dulu, ya.",
      };
    }
  }

  if (!rawJsonText) {
    if (lastStatus === 401 || lastStatus === 403) {
      return {
        error: "Konfigurasi kunci AI belum valid. Periksa GEMINI_API_KEY di pengaturan server, ya.",
      };
    }
    return {
      remainingToday: Math.max(0, AI_DAILY_LIMIT - usedToday),
      error: "Yah, kalimat transaksi belum berhasil dibaca AI. Coba tulis lebih jelas atau catat manual, ya.",
    };
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawJsonText);
  } catch {
    return {
      remainingToday: Math.max(0, AI_DAILY_LIMIT - usedToday),
      error: "Respons AI belum bisa diproses. Coba ulangi sekali lagi, ya.",
    };
  }

  const validated = aiRawSchema.safeParse(parsedJson);
  if (!validated.success) {
    return {
      remainingToday: Math.max(0, AI_DAILY_LIMIT - usedToday),
      error: "Format hasil AI belum sesuai. Coba ketik ulang lebih singkat, ya.",
    };
  }

  const nextUsed = usedToday + 1;
  dailyUsageMap.set(usageKey, nextUsed);
  const remainingToday = Math.max(0, AI_DAILY_LIMIT - nextUsed);

  const data = validated.data;
  const roundedAmount = Math.round(data.amount);
  if (roundedAmount <= 0) {
    return {
      remainingToday,
      error: "Nominal uang belum terbaca nih. Coba sertakan angkanya, contoh: beli kopi 28rb gopay.",
    };
  }

  const matchedAccount =
    params.accounts.find((a) => a.id === data.account_id) ?? params.accounts[0];

  const matchingCategories = params.categories.filter((c) => c.type === data.type);
  const fallbackCategory = matchingCategories[0] ?? params.categories[0];
  const matchedCategory =
    matchingCategories.find((c) => c.id === data.category_id) ?? fallbackCategory;

  const finalType: TransactionType = matchedCategory.type;
  const validDate = /^\d{4}-\d{2}-\d{2}$/.test(data.transaction_date)
    ? data.transaction_date
    : today;

  return {
    remainingToday,
    draft: {
      type: finalType,
      title: data.title || text.slice(0, 60),
      amount: roundedAmount,
      transaction_date: validDate,
      account_id: matchedAccount.id,
      category_id: matchedCategory.id,
      note: data.note ?? "",
    },
  };
}
