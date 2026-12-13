import { InteractionType, InteractionResponseType, ButtonStyle } from "discord-api-types/v10";

import dc from "../handlers/dc.js";
import { ActionRowBuilder, ButtonBuilder, codeBlock, EmbedBuilder } from "@discordjs/builders";
import nacl from "tweetnacl";
import InteractionHandler from "../handlers/InteractionHandler.js";
import { get } from "@vercel/edge-config";


export const config = {
  api: {
    bodyParser: false
  }
}

function verifySignature(body, signature, timestamp) {
  if (!signature || !timestamp) return false;

  return nacl.sign.detached.verify(
    Buffer.from(timestamp + body),
    Buffer.from(signature, "hex"),
    Buffer.from(process.env.DISCORD_PUBLIC_KEY, "hex")
  );
}

/** @param {import('@vercel/node').VercelRequest} req */
function getRawBody(req) {
  return new Promise((resolve, reject) => {
    let data = ""

    req.on("data", chunk => data += chunk)
    req.on("end", () => resolve(data))
    req.on("error", err => reject(err))
  })
}


/**
 * @param {import('@vercel/node').VercelRequest} req
 * @param {import('@vercel/node').VercelResponse} res
 */
export default async function handler(req, res) {
  if (req.method !== "POST") 
    return res.status(405).send("Method Not Allowed")

  const signature = req.headers["x-signature-ed25519"];
  const timestamp = req.headers["x-signature-timestamp"];
  const rawBody = await getRawBody(req);

  if (!verifySignature(rawBody, signature, timestamp)) {
    return res.status(401).end("Invalid Signature");
  }

  /** @type {import("discord-api-types/v10").APIInteraction} body */
  const body = JSON.parse(rawBody); 
  const user = body.user ?? body.member?.user ?? null;

  try {

    switch (body.type) {
      case InteractionType.Ping:
        return res.status(200).json({ type: InteractionResponseType.Pong })
        break;
      
      case InteractionType.ApplicationCommand:
        return res.status(200).json(await InteractionHandler.commands(body, user))
        break;
      
      case InteractionType.MessageComponent:
        res.status(200).json(await InteractionHandler.components(body, user))
        break;

      case InteractionType.ModalSubmit:
        res.status(200).json(await InteractionHandler.modals(body, user))
        break;

      default: 
        res.status(200).json({ content: "Tis' interaction rests unknown!" })
        break;
    }

  } catch (error) {
    /** @type {Error} */
    const err = /** @type {any} */ (error);

    const errorBlock = codeBlock("javascript", (err.stack || err.toString()).slice(0, 1900))

    const embed = new EmbedBuilder()
      .setAuthor({ name: dc.displayName(user), iconURL: dc.avatarURL(user) })
      .setTitle(err.name)
      .setColor(dc.getRandomColor())
      .setDescription(err.message + errorBlock)
      .setTimestamp()

    const mention = user?.id ? `<@${user.id}>` : "Unknown Traveler"
    await dc.sendMessage({ content: mention, embeds: [embed] }, await get("reports-channel-ID"))
        
    return res.status(200).json({
      type: InteractionResponseType.ChannelMessageWithSource,
      data: {
        content: "Tis' interaction has failed, an automatic report has been sent!",
        components: [
          new ActionRowBuilder()
            .addComponents(
              new ButtonBuilder()
                .setStyle(ButtonStyle.Link)
                .setEmoji({ name: "🔗" })
                .setLabel("View Report")
                .setURL(await get("reports-channel-invite"))
            )
        ],
        flags: 64
      }
    })
  }
}
