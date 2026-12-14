import { IncomingMessage, ServerResponse } from 'node:http';
import { Duplex } from 'node:stream';
import type { Socket } from 'node:net';
import { app } from '../../index.js';

export interface InjectedResponse {
  status: number;
  headers: Record<string, number | string | string[] | undefined>;
  text: string;
  json(): unknown;
}

class MockSocket extends Duplex {
  public remoteAddress = '127.0.0.1';
  public encrypted = false;
  private readonly chunks: Buffer[] = [];

  override _read(): void {
    // Incoming body is pushed directly onto IncomingMessage
  }

  override _write(
    chunk: Buffer | string,
    encoding: BufferEncoding,
    callback: (error?: Error | null) => void
  ): void {
    this.chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk, encoding));
    callback();
  }
}

export function injectRequest(
  path: string,
  options: {
    method?: string;
    headers?: Record<string, string>;
    body?: unknown;
  } = {}
): Promise<InjectedResponse> {
  return new Promise((resolve, reject) => {
    const socket = new MockSocket();
    const req = new IncomingMessage(socket as unknown as Socket);
    req.method = options.method || 'GET';
    req.url = path;

    const normalizedHeaders: Record<string, string> = {
      host: 'localhost:3000'
    };
    if (options.headers) {
      for (const [k, v] of Object.entries(options.headers)) {
        normalizedHeaders[k.toLowerCase()] = v;
      }
    }

    let rawBody: Buffer | null = null;
    if (options.body !== undefined) {
      const jsonStr = typeof options.body === 'string' ? options.body : JSON.stringify(options.body);
      rawBody = Buffer.from(jsonStr, 'utf8');
      if (!normalizedHeaders['content-type']) {
        normalizedHeaders['content-type'] = 'application/json';
      }
      normalizedHeaders['content-length'] = String(rawBody.length);
    }

    req.headers = normalizedHeaders;

    const res = new ServerResponse(req);
    res.assignSocket(socket as unknown as Socket);

    const bodyChunks: Buffer[] = [];
    const origWrite = res.write.bind(res);
    const origEnd = res.end.bind(res);

    res.write = ((chunk: unknown, ...rest: unknown[]) => {
      if (chunk) {
        bodyChunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)));
      }
      return (origWrite as (...args: unknown[]) => boolean)(chunk, ...rest);
    }) as typeof res.write;

    res.end = ((chunk?: unknown, ...rest: unknown[]) => {
      if (chunk && typeof chunk !== 'function') {
        bodyChunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)));
      }
      return (origEnd as (...args: unknown[]) => ServerResponse)(chunk, ...rest);
    }) as typeof res.end;

    res.on('finish', () => {
      const text = Buffer.concat(bodyChunks).toString('utf8');
      resolve({
        status: res.statusCode,
        headers: res.getHeaders(),
        text,
        json() {
          return JSON.parse(text) as unknown;
        }
      });
    });

    res.on('error', reject);

    if (rawBody) {
      req.push(rawBody);
    }
    req.push(null);

    (app as unknown as (request: IncomingMessage, response: ServerResponse) => void)(req, res);
  });
}
