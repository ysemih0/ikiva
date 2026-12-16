// Stand-in for the "cloudflare:workers" module when the Worker runs on Node.
// The Room Durable Object is replaced by the socket hub in node.mjs; only the base class must exist.
export class DurableObject {
  constructor(ctx, env) {
    this.ctx = ctx;
    this.env = env;
  }
}
