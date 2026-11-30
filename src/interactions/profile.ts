import { EmbedBuilder, MessageFlags, type ChatInputCommandInteraction } from "discord.js";
import { db } from "../db/index.js";
import { usersTable } from "../db/schema.js";
import { count, eq, gt } from "drizzle-orm";

export async function getProfile(interaction: ChatInputCommandInteraction) {
  const callerId = interaction.user.id;

  await interaction.deferReply({
    flags: MessageFlags.Ephemeral,
  });

  try {
    const [profile] = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.id, callerId))
      .limit(1);

    if (!profile) {
      await interaction.editReply("You don't have a profile yet. Wait for the daily cron.");
      return;
    }

    const [usersAhead] = await db
      .select({ count: count() })
      .from(usersTable)
      .where(gt(usersTable.points, profile.points));
    if (!usersAhead) {
      throw new Error("Rank query returned no result.");
    }

    const rank = usersAhead.count + 1;

    await interaction.editReply({
      embeds: [
        new EmbedBuilder()
          .setColor(0x5865f2)
          .setAuthor({
            name: `${interaction.user.username}'s profile`,
            iconURL: interaction.user.displayAvatarURL(),
          })
          .addFields(
            { name: "Rank", value: `#${rank}` },
            { name: "Points", value: String(profile.points), inline: true },
            { name: "Strikes", value: String(profile.strikes), inline: true },
            { name: "Skips", value: String(profile.skips), inline: true },
          ),
      ],
    });
  } catch (error) {
    console.error(error);
    await interaction.editReply("An error occurred while fetching your profile.");
  }
}
