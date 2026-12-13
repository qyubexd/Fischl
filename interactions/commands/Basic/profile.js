import { SlashCommandBuilder, EmbedBuilder, ButtonBuilder, ActionRowBuilder } from "@discordjs/builders"
import { ButtonStyle } from "discord-api-types/v10";
import images from "../../../cache/images.js"
import {
    resolveColor,
    defaultStatus,
    defaultBio,
    moraTitle,
    ozNote,
    formatMora
} from "../../../handlers/profileTheme.js"
import { setLeaderboardScore } from "../../../handlers/leaderboard.js"

export default {
    data: new SlashCommandBuilder()
        .setName("profile")
        .setDescription("Gaze upon the illustrious record of a traveler.")
        .addUserOption(opt =>
            opt.setName("traveler")
               .setDescription("Whose noble deeds shall be revealed?")
        )
        .toJSON(),
    ephemeral: false,
    async run({ data, user, dc }) {

        const travelerOption = data.options?.find(opt => opt.name === "traveler")
        const targetId = travelerOption?.value || user.id
        const targetUser = data?.resolved?.users?.[targetId] || (travelerOption ? null : user)

        if (!targetUser)
            return { content: "🌫️ *The mists part, but no such soul can be found…*" }

        const profileKey = `profile:${targetId}`

        // Record first sighting so "Traveler since" is meaningful; never overwrite.
        await redis.hsetnx(profileKey, "createdAt", String(Date.now()))

        const [profile, moraRaw] = await Promise.all([
            redis.hgetall(profileKey),
            redis.hget(targetId, "mora"),
        ])

        const saved = profile || {}
        const mora = Number(moraRaw) || 0

        // Refresh the viewed user's score so their rank is accurate, then read it.
        await setLeaderboardScore(targetId, mora)
        let rank = null
        const index = await redis.zrevrank("leaderboard", targetId)
        if (index !== null && index !== undefined) rank = index + 1

        const displayName = dc.displayName(targetUser)
        const avatarURL = dc.avatarURL(targetUser)
        const createdAt = Number(saved.createdAt) || Date.now()

        const bio = (saved.bio || "").trim() || defaultBio(displayName)
        const status = (saved.status || "").trim() || defaultStatus(targetId)
        const showIcon = saved.icon !== "no"

        const embed = new EmbedBuilder()
            .setColor(resolveColor(saved.color, targetId))
            .setAuthor({ name: displayName, iconURL: avatarURL })
            .setDescription(`${bio}\n\n-# ${ozNote(mora, rank)}`)
            .addFields(
                { name: "💰 Mora", value: `**${formatMora(mora)}**`, inline: true },
                { name: "🏆 Rank", value: rank ? `**#${rank}**` : "*Unranked*", inline: true },
                { name: "🎖️ Title", value: moraTitle(mora), inline: true },
                { name: "📅 Traveler since", value: `<t:${Math.floor(createdAt / 1000)}:R>`, inline: true },
                { name: "✨ Status", value: status }
            )
            .setFooter({ text: "Prinzessin der Verurteilung · Oz", iconURL: images.random("square") })
            .setTimestamp()

        if (showIcon) embed.setThumbnail(avatarURL)

        const components = []
        if (targetId == user.id) {
            const button = new ButtonBuilder()
                .setCustomId(`profile|${user.id}`)
                .setEmoji({ name: "📝" })
                .setLabel("Edit")
                .setStyle(ButtonStyle.Primary)

            components.push(new ActionRowBuilder().addComponents(button))
        }

        return {
            embeds: [embed],
            components
        }
    }
}
