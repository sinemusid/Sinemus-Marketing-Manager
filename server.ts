import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

function getValidGeminiApiKey(): string | null {
  const raw = process.env.GEMINI_API_KEY?.trim() || '';
  if (!raw || raw === 'MY_GEMINI_API_KEY') return null;
  return raw;
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '256kb' }));

  // Server-side Gemini AI Insights endpoint (API key never leaves server)
  app.post('/api/ai-insights', async (req, res) => {
    const summary = req.body?.summary;
    if (!summary || typeof summary !== 'object' || Array.isArray(summary)) {
      res.status(400).json({
        ok: false,
        reason: 'invalid_request',
        error: 'Payload ringkasan data dashboard tidak valid.',
      });
      return;
    }

    const apiKey = getValidGeminiApiKey();
    if (!apiKey) {
      res.status(200).json({
        ok: false,
        reason: 'missing_api_key',
        error: 'GEMINI_API_KEY belum tersedia di environment server.',
      });
      return;
    }

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const summaryJson = JSON.stringify(summary).slice(0, 14000);

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: [
          'Berdasarkan ringkasan data marketing & sales live berikut, hasilkan 4 hingga 5 saran & rekomendasi taktis strategis (di luar hitungan matematis gap dasar) yang langsung dapat dieksekusi tim:',
          summaryJson,
        ].join('\n\n'),
        config: {
          systemInstruction:
            'Anda adalah analis growth marketing & sales senior untuk produk digital Komik Khoas (Sinemus). ' +
            'Tugas Anda adalah mengisi sub-bagian "Saran & Rekomendasi Taktis AI" yang berisi strategi lapangan dan taktik kreatif/distribusi di luar hitungan matematis target gap (jangan sekadar mengulang rumus sisa pendaftar atau sisa views). ' +
            'Fokus pada taktik konkret seperti: pemanfaatan Link Sticker IG Story & pin komentar, strategi format Reels/Carousel & Collab Post, optimasi broadcast WhatsApp & jaringan komunitas PERSIS/PPI di jam puncak, aktivasi audiens Bandung Raya untuk event offline, serta perbaikan atribusi kanal/formulir. ' +
            'Gunakan bahasa Indonesia profesional, grounded pada angka aktual dari JSON (jangan mengarang angka, bulatkan persentase maksimal 1-2 desimal). ' +
            'Prioritas wajib salah satu dari: "Kritis", "Tinggi", atau "Peluang". ' +
            'Kategori wajib salah satu dari: "Konten", "Funnel", "Komunitas & Wilayah", atau "Kualitas Data". ' +
            'Setiap item wajib memiliki 1-2 langkah konkret pada actionItems.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              findings: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    priority: {
                      type: Type.STRING,
                      enum: ['Kritis', 'Tinggi', 'Peluang'],
                    },
                    category: {
                      type: Type.STRING,
                      enum: ['Konten', 'Funnel', 'Komunitas & Wilayah', 'Kualitas Data'],
                    },
                    finding: { type: Type.STRING },
                    actionItems: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                  },
                  required: ['id', 'priority', 'category', 'finding', 'actionItems'],
                },
              },
            },
            required: ['findings'],
          },
        },
      });

      const rawText = (response.text ?? '').trim();
      const parsed = JSON.parse(rawText) as { findings?: unknown[] };

      if (!Array.isArray(parsed.findings) || parsed.findings.length === 0) {
        res.status(200).json({
          ok: false,
          reason: 'api_error',
          error: 'Respons Gemini tidak berisi daftar temuan yang valid.',
        });
        return;
      }

      res.status(200).json({
        ok: true,
        source: 'gemini',
        generatedAt: new Date().toISOString(),
        findings: parsed.findings.slice(0, 7),
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Gagal menghubungi Gemini API.';
      res.status(200).json({
        ok: false,
        reason: 'api_error',
        error: message,
      });
    }
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
