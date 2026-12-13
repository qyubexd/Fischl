import { SlashCommandBuilder, EmbedBuilder } from "@discordjs/builders";
import dc from "../../../handlers/dc.js";

export default {
  data: new SlashCommandBuilder()
    .setName("avatar")
    .setDescription("Behold the visage of a user ✨")
    .addUserOption(opt =>
      opt
        .setName("traveler")
        .setDescription("Whose avatar do you seek?")
    )
    .toJSON(),
  ephemeral: false,

  async run({ data, user }) {
    const travelerOption = data.options?.find(opt => opt.name === "traveler");
    const targetId = travelerOption?.value || user.id;

    const targetUser = data?.resolved?.users?.[targetId] || (travelerOption ? null : user);
    if (!targetUser) {
      return { content: "🌫️ *The mists part, but no such soul can be found…*" };
    }

    const url = dc.avatarURL(targetUser, { size: "1024" });

    return {
      content: url
    };
  }
};
