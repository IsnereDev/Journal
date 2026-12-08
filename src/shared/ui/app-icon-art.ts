const APP_ICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
<defs>
<linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
<stop offset="0" stop-color="#fbbf77"/><stop offset="1" stop-color="#f97362"/>
</linearGradient>
<filter id="shadow" x="-30%" y="-30%" width="160%" height="160%">
<feDropShadow dx="0" dy="3" stdDeviation="3" flood-color="#8a3b2e" flood-opacity=".3"/>
</filter>
</defs>
<rect width="100" height="100" fill="url(#bg)"/>
<path filter="url(#shadow)" d="M13 34 Q32 27 50 33 Q68 27 87 34 V79 Q68 72 50 78 Q32 72 13 79 Z" fill="#f3dcc4"/>
<path d="M16 31 Q33 24 49 30 V74 Q33 68 16 75 Z" fill="#fff"/>
<path d="M84 31 Q67 24 51 30 V74 Q67 68 84 75 Z" fill="#fff"/>
<circle cx="26" cy="40" r="4.2" fill="#0e7490"/>
<path d="M24 40.2 L25.6 41.8 L28.3 38.6" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M33 40 H42 M22 50 H42 M22 58 H38" stroke="#ecd9c4" stroke-width="2.6" stroke-linecap="round"/>
<path d="M57 42 H67 M57 50 H66 M57 58 H64" stroke="#ecd9c4" stroke-width="2.6" stroke-linecap="round"/>
<path d="M71 27 H78 V52 L74.5 48.5 L71 52 Z" fill="#0e7490"/>
</svg>`;

export const APP_ICON_DATA_URI = `data:image/svg+xml,${encodeURIComponent(APP_ICON_SVG)}`;
