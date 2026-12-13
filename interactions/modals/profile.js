export default {
  ephemeral: true,
  run: async ({ values, user }) => {

    const updates = {}

    if (values.description !== undefined) updates.bio = String(values.description).trim()
    if (values.status !== undefined) updates.status = String(values.status).trim()
    if (values.icon !== undefined) updates.icon = values.icon === "yes" ? "yes" : "no"
    if (values.color !== undefined) updates.color = String(values.color)

    if (Object.keys(updates).length > 0)
      await redis.hset(`profile:${user.id}`, updates)

    return {
      content: `✨ Thy profile hath been rewritten, <@${user.id}>. Use **/profile** to behold it.`
    };
  },
};
