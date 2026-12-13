import { 
    SlashCommandBuilder, 
    ActionRowBuilder, 
    ButtonBuilder, 
    EmbedBuilder 
} from "@discordjs/builders"
import { ApplicationCommandOptionType, ButtonStyle } from "discord-api-types/v10";
import { formatMora } from "../../../handlers/profileTheme.js";

export default {
  data: new SlashCommandBuilder()
    .setName("connect4")
    .setDescription("Play a game of connect 4 with a friend :3")
    .addUserOption(opt => opt
      .setName("friend")
      .setDescription("Whooo doo youu wanna playy with?!!")
      .setRequired(true)
    )
    .addIntegerOption(opt => opt
      .setName("bet")
      .setDescription("Mora each player wagers — winner takes it. Leave empty to play for free.")
      .setMinValue(0)
      .setRequired(false)
    )
    .toJSON(),
  ephemeral: false,
  /**
 * @param {object} ctx
 * @param {import("discord-api-types/v10").APIChatInputApplicationCommandInteractionData} ctx.data
 * @param {import("discord-api-types/v10").APIUser} ctx.user
 */
  async run({ data, user, dc }) {

    const option = data.options?.find(opt => opt.name === "friend")
    const targetId = option?.type === ApplicationCommandOptionType.User ? option.value : null;

    const friend = data?.resolved?.users?.[targetId]

    if(!friend) { 
        return { content: "Unable to find the targetted friend :(" }
    }

    if(friend.bot) {
      return { content: "How lonely were you to even think of playing with bots 😭." }
    }

    if (friend.id === user.id) {
      return { content: "Thou cannot challenge thyself to a duel… the mists would grow bored." }
    }

    const bet = Math.max(0, Math.floor(Number(data.options?.find(opt => opt.name === "bet")?.value) || 0))
    const balance = Number(await redis.hget(user.id, "mora")) || 0

    if (bet > balance) {
      return { content: `Alas, thy coffers hold only **${formatMora(balance)} Mora**, yet thou wagered **${formatMora(bet)}**.` }
    }

    const invite = new EmbedBuilder()
        .setAuthor({ name: dc.displayName(user), iconURL: dc.avatarURL(user) })
        .setFooter({ text: dc.displayName(friend), iconURL: dc.avatarURL(friend) })
        .setColor(dc.getRandomColor())
        .setTitle("Connect 4")
        .setDescription(`**${dc.displayName(friend)}**, Would you like to have a game of connect 4 with **${dc.displayName(user)}**??`)
        .addFields({
            name: "💰 Bet",
            value: bet > 0 ? `**${formatMora(bet)}** Mora each` : "**Free play**",
            inline: true
        })
        .setTimestamp()
    
    const accept = new ButtonBuilder()
        .setEmoji({ name: "✅" })
        .setCustomId(`connect4|accept|${user.id}|${targetId}|${bet}`)
        .setLabel("Accept")
        .setStyle(ButtonStyle.Success)
    
    const refuse = new ButtonBuilder()
        .setEmoji({ name: "❌" })
        .setCustomId(`connect4|refuse|${user.id}|${targetId}|${bet}`)
        .setLabel("Refuse")
        .setStyle(ButtonStyle.Danger)

    const row = new ActionRowBuilder()
        .addComponents(accept, refuse)

    return { content: `<@${targetId}>!!`, embeds: [invite.toJSON()], components: [row.toJSON()] }
  }
}