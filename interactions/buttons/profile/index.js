import { InteractionResponseType, TextInputStyle } from "discord-api-types/v10"
import { LabelBuilder, ModalBuilder, StringSelectMenuBuilder, StringSelectMenuOptionBuilder, TextInputBuilder } from "@discordjs/builders"
import { COLORS, colorCodeFromId } from "../../../handlers/profileTheme.js"

/** 
 * @param {object} ctx
 * @param {import("discord-api-types/v10").APIUser} ctx.user 
 * @param {Array} ctx.args 
 * @param {import("discord-api-types/v10").APIMessage} ctx.message
*/
export default async ({ user, args }) => {
    if (user.id != args[1])
        return {
            type: InteractionResponseType.ChannelMessageWithSource,
            data: {
                content: "Thou lack the authority for execution of tis' interaction.",
                flags: 64
            },
        }

    const profile = (await redis.hgetall(`profile:${user.id}`)) || {}
    const currentColor = (profile.color || colorCodeFromId(user.id)).toLowerCase()
    const showIcon = profile.icon !== "no"

    const modal = new ModalBuilder()
        .setTitle("Customize Your Profile <3")
        .setCustomId("profile")
        .addLabelComponents(
            new LabelBuilder()
                .setLabel("Custom Description")
                .setDescription("Tell the realm who thou art (max 200 chars)")
                .setTextInputComponent(
                    new TextInputBuilder()
                        .setCustomId("description")
                        .setStyle(TextInputStyle.Paragraph)
                        .setMaxLength(200)
                        .setRequired(false)
                        .setValue(profile.bio || "")
                )
        )
        .addLabelComponents(
            new LabelBuilder()
                .setLabel("Set Status")
                .setTextInputComponent(
                    new TextInputBuilder()
                        .setCustomId("status")
                        .setStyle(TextInputStyle.Paragraph)
                        .setPlaceholder("The brave wanderer continues their sojourn through unknown lands…")
                        .setMaxLength(200)
                        .setRequired(false)
                        .setValue(profile.status || "")
                )
        )
        .addLabelComponents(
            new LabelBuilder()
                .setLabel("Accent Color")
                .setStringSelectMenuComponent(
                    new StringSelectMenuBuilder()
                        .setCustomId("color")
                        .addOptions(
                            ...COLORS.map(color =>
                                new StringSelectMenuOptionBuilder()
                                    .setLabel(color.name)
                                    .setValue(color.value)
                                    .setDefault(color.value === currentColor)
                            )
                        )
                )
        )
        .addLabelComponents(
            new LabelBuilder()
                .setLabel("Show your profile icon?")
                .setStringSelectMenuComponent(
                    new StringSelectMenuBuilder()
                        .setCustomId("icon")
                        .addOptions(
                            new StringSelectMenuOptionBuilder()
                                .setLabel("Yes")
                                .setValue("yes")
                                .setEmoji({ name: "✅" })
                                .setDefault(showIcon),
                            new StringSelectMenuOptionBuilder()
                                .setLabel("No")
                                .setValue("no")
                                .setEmoji({ name: "❌" })
                                .setDefault(!showIcon)
                        )
                )
        )

    return {
        type: InteractionResponseType.Modal,
        data: modal
    };

}
