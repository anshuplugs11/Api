// Rate limiter
import { RateLimiterMemory } from "rate-limiter-flexible";

// Allow 20 requests per IP per minute
const rateLimiter = new RateLimiterMemory({
  points: 20,
  duration: 60,
});

export default async function handler(req, res) {
  try {
    // Identify user by IP
    const ip = req.headers["x-forwarded-for"] || req.socket.remoteAddress;
    await rateLimiter.consume(ip);

    const { username } = req.query;
    if (!username) {
      return res.status(400).json({ error: "Username is required" });
    }

    const url = `https://www.instagram.com/${username}/?__a=1&__d=dis`;

    const response = await fetch(url, {
      headers: { "User-Agent": "Mozilla/5.0" },
    });

    if (!response.ok) {
      return res.status(500).json({ error: "Failed to fetch profile" });
    }

    const data = await response.json();
    res.status(200).json(data);

  } catch (err) {
    if (err.msBeforeNext) {
      // Too many requests
      return res.status(429).json({
        error: "Rate limit exceeded. Try again later.",
        retry_after_seconds: Math.ceil(err.msBeforeNext / 1000),
      });
    }
    res.status(500).json({ error: "Server error" });
  }
}
