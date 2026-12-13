import { ActionRowBuilder, ButtonBuilder } from "@discordjs/builders"
import { ButtonStyle, InteractionResponseType } from "discord-api-types/v10"
import { formatMora } from "../../../handlers/profileTheme.js"

export default async({ args, message, user }) => {
    if(user.id == args[2]) {
        return {
            type: InteractionResponseType.ChannelMessageWithSource,
            data: {
                content: "Its not an invitation if you try forcing them 🥀.",
                flags: 64
            }
        }
    } else if (user.id == args[3]) {
        const bet = Math.max(0, Math.floor(Number(args[4]) || 0))

        if (bet > 0) {
            const [hostMora, friendMora] = await Promise.all([
                redis.hget(args[2], "mora"),
                redis.hget(args[3], "mora")
            ])

            const hostBalance = Number(hostMora) || 0
            const friendBalance = Number(friendMora) || 0

            if (hostBalance < bet) {
                return {
                    type: InteractionResponseType.ChannelMessageWithSource,
                    data: {
                        content: `🌫️ The host's coffers can no longer cover the **${formatMora(bet)} Mora** wager. Ask them to send a new challenge.`,
                        flags: 64
                    }
                }
            }

            if (friendBalance < bet) {
                return {
                    type: InteractionResponseType.ChannelMessageWithSource,
                    data: {
                        content: `Alas, thou holdest only **${formatMora(friendBalance)} Mora**, yet the wager is **${formatMora(bet)}**.`,
                        flags: 64
                    }
                }
            }
        }

        const embed = message.embeds[0]
        
        const emojis = [...`🍇🍊🍅🥭🍐🍉🫐`]

        embed.description = [
             emojis.join(""),
            `⬛⬛⬛⬛⬛⬛⬛`,
            `⬛⬛⬛⬛⬛⬛⬛`,
            `⬛⬛⬛⬛⬛⬛⬛`,
            `⬛⬛⬛⬛⬛⬛⬛`,
            `⬛⬛⬛⬛⬛⬛⬛`,
            `⬛⬛⬛⬛⬛⬛⬛`
        ].join("\n")

        embed.fields = [
            {name: "💠 Turn", value: `<@${args[2]}>`, inline: true},
            {name: "💰 Bet", value: bet > 0 ? `**${formatMora(bet)}** Mora each` : "**Free play**", inline: true}
        ]

        const row1 = new ActionRowBuilder()
        const row2 = new ActionRowBuilder()

        for(let i = 0; i < 7; i++) {
            const btn = new ButtonBuilder()
                .setEmoji({ name: emojis[i] })
                .setCustomId(`connect4|play|${args[2]}|${args[3]}|${i}|${bet}`)
                .setStyle(ButtonStyle.Primary)

            if(i < 4) {
                row1.addComponents(btn)
            } else {
                row2.addComponents(btn)
            }
        }

        const resign = new ButtonBuilder()
            .setCustomId(`connect4|play|${args[2]}|${args[3]}|resign|${bet}`)
            .setEmoji({ name: `🏃` })
            .setStyle(ButtonStyle.Danger)

        row2.addComponents(resign)

        return {
            type: InteractionResponseType.UpdateMessage,
            data: {
                embeds: [embed],
                components: [row1.toJSON(), row2.toJSON()]
            }
        }
    }
}
