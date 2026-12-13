import { InteractionResponseType } from "discord-api-types/v10"
import dc from "../../../handlers/dc.js"

export default async({ args, message, user }) => {
    
    const embed = message.embeds[0]

    if(user.id == args[2]) {
        embed.description += `\nWoops, NEVERMIND!. **${dc.displayName(user)}** doesn't wanna play with ya.`

        
    } else if(user.id == args[3]) {
        embed.description = `Uh oh... **${dc.displayName(user)}** doesn't wanna play with you...`
    }

    return {
        type: InteractionResponseType.UpdateMessage,
        data: {
            embeds: [embed],
            components: dc.disableComponents(message.components)
        }
    }
}