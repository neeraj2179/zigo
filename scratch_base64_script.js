const fs = require('fs');
const path = require('path');

const assetsDir = './assets/';

// Using ONLY the user's original map images
const icons = {
  'bike': 'map-2wheelar.png',
  'scooter': 'map-2Wheeler-scooter.png',
  'auto': '3-Wheeler-Auto.png',
  'truck': 'map-Truck.png',
};

let output = '// Auto-generated map icon base64 strings\n';
output += '// Using original asset images embedded as base64 for WebView rendering\n\n';
output += 'export const MapIcons: Record<string, string> = {\n';

for (const [key, filename] of Object.entries(icons)) {
  const filePath = path.join(assetsDir, filename);
  if (!fs.existsSync(filePath)) {
    console.error(`File not found: ${filePath}`);
    continue;
  }
  const base64 = fs.readFileSync(filePath).toString('base64');
  output += `  ${key}: 'data:image/png;base64,${base64}',\n`;
}

output += '};\n';

fs.writeFileSync('./src/constants/MapIconsBase64.ts', output);
console.log('Done! Generated MapIconsBase64.ts');
