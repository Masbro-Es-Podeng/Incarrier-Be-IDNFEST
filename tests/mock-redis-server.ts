import { createServer, type Server, type Socket } from "node:net";

/**
 * Minimal RESP2 TCP Mock Redis Server for automated Vitest tests ONLY.
 * Executes the atomic sliding-window EVAL script semantics over real TCP sockets
 * so `ioredis` clients can be tested across independent store instances without external Redis.
 */
export function createMockRedisServer() {
  const zsets = new Map<string, Array<{ score: number; member: string }>>();
  let simulateError = false;
  let simulateDelayMs = 0;

  function parseRespCommands(buffer: string): { commands: string[][]; rest: string } {
    const commands: string[][] = [];
    let pos = 0;

    while (pos < buffer.length) {
      const start = pos;
      if (buffer[pos] !== "*") break;
      const lineEnd = buffer.indexOf("\r\n", pos);
      if (lineEnd === -1) break;
      const count = Number(buffer.slice(pos + 1, lineEnd));
      pos = lineEnd + 2;

      const args: string[] = [];
      let incomplete = false;
      for (let i = 0; i < count; i += 1) {
        if (pos >= buffer.length || buffer[pos] !== "$") {
          incomplete = true;
          break;
        }
        const lenEnd = buffer.indexOf("\r\n", pos);
        if (lenEnd === -1) {
          incomplete = true;
          break;
        }
        const byteLen = Number(buffer.slice(pos + 1, lenEnd));
        const valStart = lenEnd + 2;
        const valEnd = valStart + byteLen;
        if (valEnd + 2 > buffer.length) {
          incomplete = true;
          break;
        }
        args.push(buffer.slice(valStart, valEnd));
        pos = valEnd + 2;
      }

      if (incomplete) {
        pos = start;
        break;
      }
      commands.push(args);
    }

    return { commands, rest: buffer.slice(pos) };
  }

  function handleCommand(args: string[]): string {
    const cmd = (args[0] ?? "").toUpperCase();

    if (cmd === "QUIT") return "+OK\r\n";
    if (cmd === "CLIENT" || cmd === "HELLO") return "+OK\r\n";
    if (cmd === "INFO") {
      const body = "# Server\r\nredis_version:7.2.0\r\nloading:0\r\n";
      return `$${Buffer.byteLength(body, "utf8")}\r\n${body}\r\n`;
    }

    if (simulateError) {
      return "-ERR simulated Redis outage\r\n";
    }

    if (cmd === "PING") {
      return "+PONG\r\n";
    }

    if (cmd === "EVAL") {
      // EVAL script numkeys key now window limit member
      const key = args[3] ?? "";
      const now = Number(args[4] ?? Date.now());
      const windowMs = Number(args[5] ?? 60_000);
      const limit = Number(args[6] ?? 10);
      const member = args[7] ?? `${now}`;

      const cutoff = now - windowMs;
      const list = (zsets.get(key) ?? []).filter((entry) => entry.score > cutoff);

      if (list.length >= limit) {
        zsets.set(key, list);
        const oldest = list[0]?.score ?? now;
        const retryMs = Math.max(1, oldest + windowMs - now);
        return `*3\r\n:0\r\n:0\r\n:${Math.trunc(retryMs)}\r\n`;
      }

      list.push({ score: now, member });
      list.sort((a, b) => a.score - b.score);
      zsets.set(key, list);
      const remaining = Math.max(0, limit - list.length);
      return `*3\r\n:1\r\n:${remaining}\r\n:0\r\n`;
    }

    return "+OK\r\n";
  }

  const sockets = new Set<Socket>();
  const server: Server = createServer((socket) => {
    sockets.add(socket);
    let pending = "";

    socket.on("data", (chunk) => {
      pending += chunk.toString("utf8");
      const { commands, rest } = parseRespCommands(pending);
      pending = rest;

      for (const cmd of commands) {
        const send = () => {
          if (socket.destroyed) return;
          const reply = handleCommand(cmd);
          socket.write(reply);
          if ((cmd[0] ?? "").toUpperCase() === "QUIT") {
            socket.end();
          }
        };
        if (simulateDelayMs > 0) {
          setTimeout(send, simulateDelayMs);
        } else {
          send();
        }
      }
    });

    socket.on("close", () => {
      sockets.delete(socket);
    });
  });

  return {
    server,
    setError(next: boolean) {
      simulateError = next;
    },
    setDelayMs(ms: number) {
      simulateDelayMs = ms;
    },
    clear() {
      zsets.clear();
    },
    async listen(): Promise<string> {
      await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
      const addr = server.address();
      if (!addr || typeof addr === "string") {
        throw new Error("Failed to bind mock Redis server.");
      }
      return `redis://127.0.0.1:${addr.port}`;
    },
    async close(): Promise<void> {
      for (const s of sockets) s.destroy();
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  };
}
