import { InteractionResponseType } from "discord-api-types/v10"
import dc from "../../../handlers/dc.js";
import { formatMora } from "../../../handlers/profileTheme.js";

const insert = (column, data, block) => {
  for (let row = data.length - 1; row > 0; row--) { // bottom to up
    const rowArr = [...data[row]]; // This ensures emojis are properly divided since emojis can take up more space than one
    if (rowArr[column] === '⬛') {
      rowArr[column] = block;          // place block here
      data[row] = rowArr.join('');
      return [data, row];
    }
  }
  
  return [data, -1];
};


const checkWinner = (data, row, col) => {
    
  const board = data.map(row => [...row]);
  
  const directions = [
      [0, 1],   // horizontal
      [1, 0],   // vertical
      [1, 1],   // diagonal down right
      [1, -1],  // diagonal down left
  ];
  const target = board[row][col];
  if (target === "⬛") return false;

  for (const [dr, dc] of directions) {
      let count = 1;
      for (let d = 1; d < 4; ++d) { // check positive direction
          const r = row + dr * d, c = col + dc * d;
          if (r < 0 || c < 0 || r >= board.length || c >= board[0].length) break;
          if (board[r][c] !== target) break;
          count++;
      }
      for (let d = 1; d < 4; ++d) { // check negative direction
          const r = row - dr * d, c = col - dc * d;
          if (r < 0 || c < 0 || r >= board.length || c >= board[0].length) break;
          if (board[r][c] !== target) break;
          count++;
      }
      if (count >= 4) return true;
  }
  return false;
}

const isBoardFull = (data) => {
  const topRow = [...(data[1] || "")];
  return topRow.length > 0 && !topRow.includes("⬛");
}

// Move the wager from loser to winner. Negative balances are allowed.
const settle = async (winner, loser, bet, gameId) => {
  if (bet <= 0) return 0

  // Only pay out once per game message, even if a winning click races.
  if (gameId) {
    const claim = await redis.set(`connect4:paid:${gameId}`, "1", { nx: true, ex: 86400 })
    if (!claim) return 0
  }

  await redis.hincrby(loser, "mora", -bet)
  await redis.hincrby(winner, "mora", bet)
  return bet
}

export default async({ args, message, user }) => {

    const player = user.id
    const host = args[2]
    const friend = args[3]
    const embed = message.embeds[0]
    let { components } = message
    const column = parseInt(args[4], 10);
    const bet = Math.max(0, Math.floor(Number(args[5]) || 0))

    const fields = embed.fields || []
    const turnField = fields.find(f => f.name.includes("Turn")) || fields.find(f => f.name.includes("Winner")) || fields[0]
    const betField = fields.find(f => f.name.includes("Bet"))

    if (!turnField || typeof turnField.value !== "string" || typeof embed.description !== "string") {
      return {
        type: InteractionResponseType.ChannelMessageWithSource,
        data: {
          content: `This game's threads have frayed beyond repair — start a new one. 🌫️`,
          flags: 64
        }
      }
    }

    let turn = turnField.value.replace(/[<@!>]/g, "")

    if(turn != player) {
      return {
        type: InteractionResponseType.ChannelMessageWithSource,
        data: {
          content: `Its not your turn!!! 👎`,
          flags: 64
        }
      }
    }

    if(args[4] == "resign") {
      const winner = player == host ? friend : host

      components = dc.disableComponents(components)
      turnField.name = `👑 Winner`
      turnField.value = `<@${winner}> as <@${player}> ran away 🏃🥀.`

      await settle(winner, player, bet, message.id)
      if (betField && bet > 0)
        betField.value = `**${formatMora(bet)}** Mora → <@${winner}>`

      return {
        type: InteractionResponseType.UpdateMessage,
        data: {
            embeds: [embed],
            components
        }
    }
    }

    let data = embed.description.split("\n")

    if (!Number.isInteger(column) || column < 0 || column > 6) {
      return {
        type: InteractionResponseType.ChannelMessageWithSource,
        data: {
          content: `That is not a valid column 😭.`,
          flags: 64
        }
      }
    }
    
    const [newData, row] = insert(column, data, player == host ? "🟩" : "🟥")
    data = newData

    if(row === -1) {
      return {
        type: InteractionResponseType.ChannelMessageWithSource,
        data: {
          content: `Where are you even trying to put it 😭.`,
          flags: 64
        }
      }
    }

    embed.description = data.join("\n")

    if(checkWinner(data, row, column)) {
      const winner = player
      const loser = player == host ? friend : host

      components = dc.disableComponents(components)
      turnField.name = `👑 Winner`
      turnField.value = `<@${winner}>`

      await settle(winner, loser, bet, message.id)
      if (betField && bet > 0)
        betField.value = `**${formatMora(bet)}** Mora → <@${winner}>`
    } else if (isBoardFull(data)) {
      components = dc.disableComponents(components)
      turnField.name = `🤝 Draw`
      turnField.value = `The board is full — no victor.`

      if (betField && bet > 0)
        betField.value = `**${formatMora(bet)}** each • no Mora exchanged`
    } else {
      if(turn == host) 
        turn = friend;
      else 
        turn = host

      turnField.value = `<@${turn}>`
    }

    return {
        type: InteractionResponseType.UpdateMessage,
        data: {
            embeds: [embed],
            components
        }
    }

}
