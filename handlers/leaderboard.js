// Keeps the `leaderboard` sorted set in sync with a user's stored Mora.

/**
 * Set (or clear) a user's leaderboard score.
 * @param {string} userId
 * @param {number|string} mora
 */
export async function setLeaderboardScore(userId, mora) {
    const score = Number(mora) || 0;

    if (score > 0)
        await redis.zadd("leaderboard", { score, member: userId });
    else
        await redis.zrem("leaderboard", userId);

    return score;
}
