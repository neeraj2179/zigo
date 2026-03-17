/**
 * Ola Maps (Krutrim) REST API Service
 * Docs: https://maps.olakrutrim.com/docs
 * Base: https://api.olamaps.io
 */

import { OLA_MAPS_API_KEY, OLA_MAPS_BASE_URL } from '../constants/mapConfig';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface OlaPlacePrediction {
    place_id: string;
    description: string;        // Full address string
    structured_formatting: {
        main_text: string;       // Place name / main label
        secondary_text: string;  // Area / city
    };
    geometry?: {
        location: {
            lat: number;
            lng: number;
        };
    };
}

export interface OlaReverseGeocodeResult {
    name: string;
    formatted_address: string;
    geometry: {
        location: {
            lat: number;
            lng: number;
        };
    };
}

// ─── Places Autocomplete ──────────────────────────────────────────────────────
// GET /places/v1/autocomplete?input=<query>&api_key=<key>
// Returns real-time place suggestions as the user types.

export async function searchPlaces(input: string): Promise<OlaPlacePrediction[]> {
    if (!input || input.trim().length < 2) return [];

    try {
        const url = `${OLA_MAPS_BASE_URL}/places/v1/autocomplete?input=${encodeURIComponent(input.trim())}&api_key=${OLA_MAPS_API_KEY}`;
        const res = await fetch(url, {
            headers: {
                'X-Request-Id': `zigo-${Date.now()}`,
            },
        });

        if (!res.ok) {
            console.warn('[OlaMaps] autocomplete error:', res.status, await res.text());
            return [];
        }

        const data = await res.json();
        // Response shape: { predictions: OlaPlacePrediction[] }
        return data?.predictions ?? [];
    } catch (err) {
        console.error('[OlaMaps] searchPlaces failed:', err);
        return [];
    }
}

// ─── Place Details (coordinates for a place_id) ───────────────────────────────
// GET /places/v1/details?place_id=<id>&api_key=<key>

export async function getPlaceDetails(placeId: string): Promise<{ lat: number; lng: number } | null> {
    try {
        const url = `${OLA_MAPS_BASE_URL}/places/v1/details?place_id=${encodeURIComponent(placeId)}&api_key=${OLA_MAPS_API_KEY}`;
        const res = await fetch(url, {
            headers: { 'X-Request-Id': `zigo-${Date.now()}` },
        });

        if (!res.ok) return null;
        const data = await res.json();
        const loc = data?.result?.geometry?.location;
        if (loc?.lat && loc?.lng) return { lat: loc.lat, lng: loc.lng };
        return null;
    } catch (err) {
        console.error('[OlaMaps] getPlaceDetails failed:', err);
        return null;
    }
}

// ─── Reverse Geocoding ────────────────────────────────────────────────────────
// GET /places/v1/reverse-geocode?latlng=<lat>,<lng>&api_key=<key>
// Converts GPS coordinates → human-readable address

export async function reverseGeocode(
    lat: number,
    lng: number
): Promise<{ name: string; address: string } | null> {
    try {
        const url = `${OLA_MAPS_BASE_URL}/places/v1/reverse-geocode?latlng=${lat},${lng}&api_key=${OLA_MAPS_API_KEY}`;
        const res = await fetch(url, {
            headers: { 'X-Request-Id': `zigo-${Date.now()}` },
        });

        if (!res.ok) return null;
        const data = await res.json();
        // Response shape: { results: OlaReverseGeocodeResult[] }
        const first: OlaReverseGeocodeResult = data?.results?.[0];
        if (!first) return null;
        return {
            name: first.name || first.formatted_address,
            address: first.formatted_address,
        };
    } catch (err) {
        console.error('[OlaMaps] reverseGeocode failed:', err);
        return null;
    }
}

// ─── Static Map URL ───────────────────────────────────────────────────────────
// GET /tiles/v1/styles/default/static/<lng>,<lat>,<zoom>/<width>x<height>.png
// Returns a URL for a static map image centered at the given coords.

export function getStaticMapUrl(lat: number, lng: number, zoom = 15, width = 600, height = 400): string {
    return (
        `${OLA_MAPS_BASE_URL}/tiles/v1/styles/default/static/${lng},${lat},${zoom}/${width}x${height}.png` +
        `?api_key=${OLA_MAPS_API_KEY}&marker=icon:small-red-cutout|${lng},${lat}`
    );
}
