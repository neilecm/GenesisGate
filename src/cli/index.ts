#!/usr/bin/env node

import { Command } from 'commander';
import { runIndexCommand } from '../indexer/index';
import { runEncodeCommand } from '../encoder/index';
import { runRenderCommand } from '../renderer/index';

const program = new Command();

program
  .name('channel0')
  .description('Channel-0: Hidden communication layer over the web')
  .version('1.0.0');

program
  .command('index')
  .description('Crawl and index web pages for encoding')
  .option('--config <file>', 'JSON file containing crawl config {seedUrls: [...], maxConcurrency: N, ...}')
  .action(async (options) => {
    try {
      await runIndexCommand(options.config);
    } catch (error) {
      console.error('Error:', (error as Error).message);
      process.exit(1);
    }
  });

program
  .command('encode')
  .description('Encode a plaintext message into a seed file')
  .requiredOption('--input <file>', 'Input text file')
  .requiredOption('--output <file>', 'Output seed file path')
  .action(async (options) => {
    try {
      await runEncodeCommand(options.input, options.output);
    } catch (error) {
      console.error('Error:', (error as Error).message);
      process.exit(1);
    }
  });

program
  .command('render')
  .description('Render a seed file back into text')
  .requiredOption('--seed <file>', 'Input seed file')
  .option('--output <file>', 'Output file (default: stdout)')
  .action(async (options) => {
    try {
      await runRenderCommand(options.seed, options.output);
    } catch (error) {
      console.error('Error:', (error as Error).message);
      process.exit(1);
    }
  });

program.parse();
