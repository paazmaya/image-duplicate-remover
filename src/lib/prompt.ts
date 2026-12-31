import { createInterface } from 'node:readline/promises';
import type { Interface } from 'node:readline/promises';
import { stdin, stdout } from 'node:process';

import type { Prompt } from '../types.js';

let interface_: Interface | undefined;
const lines: string[] = [];
const waiters: Array<{
  resolve: (line: string) => void;
  reject: (error: Error) => void;
}> = [];

const ask = async (question: string): Promise<string> => {
  if (!interface_) {
    interface_ = createInterface({
      input: stdin,
      output: stdout
    });
    interface_.on('line', (line) => {
      const waiter = waiters.shift();
      if (waiter) {
        waiter.resolve(line);
      }
      else {
        lines.push(line);
      }
    });
    interface_.on('close', () => {
      const error = new Error('Input closed before an answer was received');
      for (const waiter of waiters.splice(0)) {
        waiter.reject(error);
      }
    });
  }

  stdout.write(question);
  const buffered = lines.shift();
  if (buffered !== undefined) {
    return buffered;
  }

  return new Promise((resolve, reject) => {
    waiters.push({ resolve, reject });
  });
};

export const terminalPrompt: Prompt = Object.assign(ask, {
  close: () => {
    interface_?.close();
    interface_ = undefined;
  }
});
