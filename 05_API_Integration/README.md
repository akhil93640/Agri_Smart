# 05_API_Integration

**Status:** Stage 6 software integration implemented; live status endpoint verified over Wi-Fi.

See [API_Contract.md](API_Contract.md) for the ESP32 REST/JSON routes, payloads, and response codes. The dashboard client is in [`04_Website/app.js`](../04_Website/app.js); its ESP32 base URL is configurable at the top of that file.

The read-only status endpoint at `http://10.155.122.243/api/status` returned HTTP 200 with all expected fields during verification. The ESP32 response included `Access-Control-Allow-Origin: *`. Pump-control endpoints are wired into the dashboard but were not activated during verification; physical wiring and hardware integration testing remain pending.
