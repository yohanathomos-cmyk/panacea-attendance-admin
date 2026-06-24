/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API: Generate notice with Gemini API
  app.post('/api/gemini/generate-notice', async (req, res) => {
    try {
      const { prompt, tone = 'professional', format = 'notice' } = req.body;
      if (!prompt) {
        return res.status(400).json({ error: 'বার্তা বা টপিক দেওয়া আবশ্যক!' });
      }

      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        return res.status(500).json({ error: 'Gemini API Key খুঁজে পাওয়া যায়নি! সেটিংস থেকে সিক্রেট কি যুক্ত করুন।' });
      }

      const ai = new GoogleGenAI({
        apiKey: apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      let systemInstruction = `You are a helpful and expert AI school administrative assistant for 'প্যানাসিয়া এডুকেয়ার হোম স্কুল' (Panacea Educare Home School).
Your job is to draft outstanding, warm, clear, polite, and grammatically perfect school notices or SMS notifications in fluent Bengali.
Ensure that the output matches the requested format and tone. Do not write generic or robotic replies.

If format is 'sms':
- Write a very concise, clean message (under 160 characters if possible) suitable for an SMS message to a parent.
- Use natural, friendly Bengali language.
- Include placeholders like [NAME], [ID], or [CLASS] if helpful, or keep it general.

If format is 'notice':
- Write a structured, formal school notice.
- Include a polite greeting (যেমন: প্রিয় অভিভাবক/সুধী, আসসালামু আলাইকুম), a clear body explaining the subject, and a professional closing (যেমন: বিনীত, প্রধান শিক্ষক, প্যানাসিয়া এডুকেয়ার হোম স্কুল).
- Use spacing and clear bullet points if there are details like time/date.`;

      if (tone === 'friendly') {
        systemInstruction += '\nUse a highly encouraging, friendly, and celebratory tone.';
      } else if (tone === 'urgent') {
        systemInstruction += '\nUse an urgent but polite and respectful tone to emphasize importance.';
      } else {
        systemInstruction += '\nUse a standard professional, official, and dignified tone.';
      }

      const response = await ai.models.generateContent({
        model: 'gemini-3.5-flash',
        contents: `Draft a school message based on the following topic/prompt:
Topic: "${prompt}"
Format: ${format === 'sms' ? 'Short SMS message' : 'Detailed structured school notice'}
Tone: ${tone}`,
        config: {
          systemInstruction,
          temperature: 0.7,
        },
      });

      const text = response.text || '';
      res.json({ text });
    } catch (error: any) {
      console.error('Gemini API Error:', error);
      res.status(500).json({ error: error.message || 'AI লেখার সময় ত্রুটি ঘটেছে।' });
    }
  });

  // Vite middleware for development vs static build in production
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();
