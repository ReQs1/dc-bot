import { MessageFlags, type ChatInputCommandInteraction } from "discord.js";
import { db } from "../db/index.js";
import { usersTable } from "../db/schema.js";
import { eq } from "drizzle-orm";
import { getDateString, rollNewItem } from "../utils.js";

export const handleSkip = async (interaction: ChatInputCommandInteraction) => {
  interaction.deferReply({ flags: MessageFlags.Ephemeral });

  const callerId = interaction.user.id;

  try {
    const [currSkips] = await db
      .select({
        skips: usersTable.skips,
      })
      .from(usersTable)
      .where(eq(usersTable.id, callerId))
      .limit(1);

    if (!currSkips) {
      interaction.editReply("You don't have player's profile.");
      return;
    }

    const { skips: currSkipsCount } = currSkips;

    if (currSkipsCount === 0) {
      interaction.editReply("You don't have any skips left.");
      return;
    }

    db.transaction(async (tx) => {
      await tx
        .update(usersTable)
        .set({ skips: currSkipsCount - 1 })
        .where(eq(usersTable.id, callerId));

      const newItem = await rollNewItem(callerId, getDateString(new Date()));

      if (!newItem) {
        interaction.editReply("No items available to roll.");
        return;
      }

      interaction.editReply(`You rolled: ${newItem.name}`);
    });
  } catch (e) {
    console.error(e);
    interaction.editReply("An error occurred while rolling.");
  }
};
