# KAYOGAR AI — Setup Guide

यह React + Node.js प्रोजेक्ट है। इसमें Prompt-to-Image और Image Editing दोनों हैं।

## जरूरी चीजें
- Node.js 20 या नया
- इंटरनेट
- Pollinations API secret key: https://enter.pollinations.ai/keys

**ध्यान दें:** Free API का अर्थ unlimited/free generations नहीं है। Provider के account balance, model permissions, rate limits और terms लागू होंगे। Secret key किसी के साथ साझा न करें।

## अपने कंप्यूटर पर चलाएँ
1. ZIP extract करें।
2. इस folder में terminal खोलें।
3. `npm install` चलाएँ।
4. `server` folder में `.env.example` की copy बनाकर उसका नाम `.env` रखें।
5. `server/.env` में अपनी key डालें:
   `POLLINATIONS_API_KEY=sk_your_secret_key`
6. Root folder में `npm run dev` चलाएँ।
7. Browser में `http://localhost:5173` खोलें।

## Production build
- `npm run build`
- Server deploy करें और `server/.env` में `POLLINATIONS_API_KEY` तथा `CLIENT_ORIGIN` सेट करें।
- Static client build `client/dist` को Express server serve करता है।
- HTTPS hosting इस्तेमाल करें। API key को कभी frontend `.env` या client code में न डालें।

## Android
यह responsive PWA-style web app है। इसे HTTPS पर deploy करके Android Chrome में खोलें और browser menu से "Add to Home screen" चुनें। Native APK बनाने के लिए Capacitor जैसे wrapper की अतिरिक्त configuration/build जरूरी होगी; यह ZIP अपने-आप APK नहीं है।

## API
- `POST /api/generate` — JSON `{ "prompt": "...", "model": "...", "size": "1024x1024" }`
- `POST /api/edit` — multipart form: `prompt`, `model`, `image`
- `GET /api/health` — server/key configuration status

## सुरक्षा और सीमाएँ
- Server पर basic rate limit लगा है और upload 10 MB तक सीमित है।
- Public deployment से पहले user authentication, per-user quotas, abuse monitoring, HTTPS, logging और provider billing controls जोड़ें।
- API provider कभी भी model names, pricing, permissions या endpoints बदल सकता है। Error आने पर provider docs देखें: https://gen.pollinations.ai/docs
- यह starter project है; production-grade multi-user unlimited service नहीं।
