<p align="center">
  <img src="docs/banner.svg" alt="Airplane Radar" width="100%">
</p>

<p align="center">
  <img alt="Docker" src="https://img.shields.io/badge/docker-ready-2496ED?logo=docker&logoColor=white&labelColor=000000">
  <img alt="Python" src="https://img.shields.io/badge/python-3.12-3776AB?logo=python&logoColor=white&labelColor=000000">
  <img alt="License" src="https://img.shields.io/badge/license-MIT-00ff66?labelColor=000000">
</p>

A live ADS-B radar that runs in the browser. A small Python server fetches aircraft positions, airport runways, and track history. The front end draws a sweep scope on a canvas. No build step.

![Airplane Radar scope](docs/screenshot.png)

## Run it

```sh
docker compose up --build
```

Open <http://127.0.0.1:8000>. Stop it with `docker compose down`.

Without Docker:

```sh
python serve.py
```

Python 3.10 or newer. No packages to install.

The default view is JFK. Click SETTINGS to use the browser location, enter coordinates, change range, units, sweep speed, or poll interval. You can also pass coordinates in the URL:

```text
http://127.0.0.1:8000/?lat=51.4700&lon=-0.4543
```

## What it does

- Draws aircraft in range, with a fading sweep trail and labels.
- Click a track to see callsign, distance, altitude, and ground speed.
- Shows runway layouts for nearby airports and optional ground traffic.
- Caches API responses for four seconds and airport data for seven days.
- Serves a `/health` endpoint for container checks.

## How it fits together

```text
Browser (canvas + HUD)
        |
        | /api /track /airports /place
        v
serve.py (standard library)
        |
        +-- adsb.fi          aircraft positions
        +-- OpenSky          track history
        +-- OurAirports      airport and runway data
        +-- Nominatim        place name
```

The server exists because the data sources do not allow direct browser calls. It also keeps upstream rate limits and CORS out of the front end.

## Configuration

| Variable | Default | Purpose |
| --- | --- | --- |
| `RADAR_HOST` | `127.0.0.1` | Bind address. Compose sets `0.0.0.0`. |
| `RADAR_PORT` | `8000` | Port inside the container. |

The container runs as a non-root user with a read-only filesystem. `/tmp` is a named volume so airport data survives restarts.

## Development

```sh
python serve.py
```

Edit `index.html`, `serve.py`, or `tz.js`, then reload. The Docker build runs in CI on every push and pull request.

## Data

Aircraft positions come from [adsb.fi](https://opendata.adsb.fi). Track history comes from the [OpenSky Network](https://opensky-network.org). Airport and runway data comes from [OurAirports](https://ourairports.com/data/). Place names come from [OpenStreetMap](https://www.openstreetmap.org/copyright) through Nominatim.

ADS-B coverage is best effort. Do not use this for navigation.

## License

MIT. See [LICENSE](LICENSE).
