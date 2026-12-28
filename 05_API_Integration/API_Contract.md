# AGRI SMART ESP32 REST/JSON API Contract

**Base URL:** `http://10.155.122.243`
**Transport:** HTTP over the local Wi-Fi network
**CORS:** ESP32 responds with `Access-Control-Allow-Origin: *`
**Request bodies/query parameters:** None

## Live status

### `GET /api/status`

Returns the current sensor, pump, mode, and safety state.

**HTTP 200 OK**

```json
{
  "moisture": 38,
  "temperature": 26.4,
  "humidity": 62.1,
  "pump": false,
  "autoMode": true,
  "emergencyStop": false,
  "sensorFault": false
}
```

| Field | Type | Meaning |
|---|---|---|
| `moisture` | number | Soil moisture percentage |
| `temperature` | number or `null` | Temperature in °C; `null` when unavailable |
| `humidity` | number or `null` | Relative humidity percentage; `null` when unavailable |
| `pump` | boolean | `true` when the pump is on |
| `autoMode` | boolean | `true` for AUTO, `false` for MANUAL |
| `emergencyStop` | boolean | Emergency stop is active |
| `sensorFault` | boolean | A sensor fault is active |

Temperature and humidity may be `null` when a sensor fault prevents a valid reading. The dashboard renders null readings as `--`.

## Pump and mode controls

These control routes use GET as implemented by the ESP32. They change device state.

### `GET /api/pump/on`

Requests pump ON and selects MANUAL mode.

**HTTP 200 OK**

```json
{
  "pump": true,
  "autoMode": false
}
```

**HTTP 403 Forbidden** when Emergency STOP blocks the request:

```json
{
  "error": "Emergency STOP active"
}
```

### `GET /api/pump/off`

Requests pump OFF and selects MANUAL mode. The dashboard also uses this route when the operator selects MANUAL mode.

**HTTP 200 OK**

```json
{
  "pump": false,
  "autoMode": false
}
```

### `GET /api/mode/auto`

Enables automatic irrigation mode.

**HTTP 200 OK**

```json
{
  "autoMode": true
}
```

## Dashboard integration and verification

The browser dashboard polls `/api/status` every two seconds. Its default base URL is configurable through `ESP32_BASE_URL` at the top of [`04_Website/app.js`](../04_Website/app.js). Failed or timed-out requests display a Disconnected status instead of simulated or stale live readings.

The live status endpoint was verified over Wi-Fi at the base URL above: HTTP 200, all seven status fields present, and CORS allow-origin `*`. Pump-control routes were not activated as part of this verification. Physical sensor/actuator wiring and end-to-end hardware tests remain pending.
