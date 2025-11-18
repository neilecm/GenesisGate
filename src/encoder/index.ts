import { encodeText } from './encodeText';

export async function runEncodeCommand(inputPath: string, outputPath: string): Promise<void> {
  await encodeText(inputPath, outputPath);
}
