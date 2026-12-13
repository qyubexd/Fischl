import { Redis } from "@upstash/redis";

const redis = Redis.fromEnv();

/**
 * Keep-alive endpoint so the Upstash free database does not archive from inactivity.
 * Must perform a real write (PING is unbilled and may not count as activity).
 *
 * @param {import('@vercel/node').VercelRequest} req
 * @param {import('@vercel/node').VercelResponse} res
 */
export default async function handler(req, res) {
  if (req.method !== "GET" && req.method !== "POST")
    return res.status(405).json({ error: "Method Not Allowed" });

  const auth = req.headers.authorization;
  if (!process.env.CRON_SECRET || auth !== `Bearer ${process.env.CRON_SECRET}`)
    return res.status(401).json({ error: "Unauthorized" });

  try {
    const count = await redis.incr("keepalive:count");
    await redis.set("keepalive:last", Date.now());

    return res.status(200).json({ ok: true, count });
  } catch (err) {
    return res.status(500).json({ ok: false, error: String(err) });
  }
}
