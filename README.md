# KirAnalytics

A standalone voice-first kirana store prototype for **India Runs on Voice**, Scaler × Flow. Team: Vanita Panda and Akshat Jain. Track: Livelihoods and small business.

## Run locally

With Docker and Docker Compose installed:

```sh
docker compose up --build
```

Open **http://localhost:8080**. No API keys, account or external datastore are needed to start. Alternatively, run `node server.mjs` with Node.js 22 or later.

## Demo flow

1. Start a voice session. Say **“Parle-G bada wala kitna bacha? Blinkit pe kitne ka hai?”**. When asked which size, say **“800 gram.”** The app reports 12 units, a ₹31 price and a ₹32 purchase cost.
2. Say **“32 kar do”**, then **“haan”** to save the price change.
3. Ask **“Kal kya mangwana hai?”**. Fortune is on the low-stock list. Say **“Fortune one-litre, aaru bottle add maadi”**, then confirm. The count becomes eight and Fortune drops off the list.
4. To try the correction flow, say **“Fortune one-litre 16 bottle add karo.”** Reply **“Nahi, chhe, solah nahi”**, then confirm. Say **“cancel”** to discard a pending change.

Select Hindi, Kannada, or English for speech recognition and spoken replies. Recognition and playback depend on the browser and installed voices. Use a compatible Chromium-based browser with microphone permission. Some browser speech services may need internet access. The command box accepts typed commands or text dictated using an external dictation tool such as Wispr Flow.

The store, competitor quotes and PIN code are seeded for the demo. The prototype displays labelled sample quotes and stores confirmed updates in the current browser. It does not connect to live Apify prices or submit supplier orders. To reset, clear this site's browser storage.

[Original hosted demo](https://app-6a8a2.7f650.app.bluehost.ai)

## Verify

```sh
node --test store.test.mjs
```
