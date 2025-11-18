import { renderSeed } from './renderSeed';

export async function runRenderCommand(seedPath: string, outputPath?: string): Promise<void> {
  const text = await renderSeed(seedPath);
  if (outputPath) {
    const fs = require('fs');
    fs.writeFileSync(outputPath, text);
  } else {
    console.log(text);
  }
}
