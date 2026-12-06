import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder,
  MessageFlags,
  type ButtonInteraction,
  type ChatInputCommandInteraction,
} from "discord.js";
import { asc, count, desc } from "drizzle-orm";
import { db } from "../db/index.js";
import { usersTable } from "../db/schema.js";

const PAGE_SIZE = 10;

async function makeLeaderboardPage(page: number, ownerId: string) {
  const [countResult] = await db.select({ total: count() }).from(usersTable);
  const total = countResult?.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const currentPage = Math.min(Math.max(page, 0), pageCount - 1);

  const pageUsers = await db
    .select()
    .from(usersTable)
    .orderBy(desc(usersTable.points), asc(usersTable.id))
    .limit(PAGE_SIZE)
    .offset(currentPage * PAGE_SIZE);

  const description = pageUsers.length
    ? pageUsers
        .map(
          (user, index) =>
            `**${currentPage * PAGE_SIZE + index + 1}.** <@${user.id}> — ${user.points} points`,
        )
        .join("\n")
    : "No users on the leaderboard yet.";

  const embed = new EmbedBuilder()
    .setColor(0x5865f2)
    .setTitle("Leaderboard")
    .setDescription(description)
    .setFooter({ text: `Page ${currentPage + 1} of ${pageCount}` });

  const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder()
      .setCustomId(`leaderboard:${ownerId}:previous:${Math.max(0, currentPage - 1)}`)
      .setLabel("Previous")
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(currentPage === 0),
    new ButtonBuilder()
      .setCustomId(`leaderboard:${ownerId}:next:${Math.min(currentPage + 1, pageCount - 1)}`)
      .setLabel("Next")
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(currentPage >= pageCount - 1),
    new ButtonBuilder()
      .setCustomId(`leaderboard:${ownerId}:delete`)
      .setLabel("Delete")
      .setEmoji("🗑️")
      .setStyle(ButtonStyle.Danger),
  );

  return { embeds: [embed], components: [row] };
}

export async function handleLeaderboard(interaction: ChatInputCommandInteraction) {
  await interaction.deferReply();

  try {
    await interaction.editReply(await makeLeaderboardPage(0, interaction.user.id));
  } catch (error) {
    console.error("Failed to fetch leaderboard:", error);
    await interaction.editReply("An error occurred while fetching the leaderboard.");
  }
}

export async function handleLeaderboardButton(interaction: ButtonInteraction) {
  const [scope, ownerId, action, pageValue] = interaction.customId.split(":");
  if (scope !== "leaderboard") return;

  if (ownerId !== interaction.user.id) {
    await interaction.reply({
      content: "Only the person who opened this leaderboard can use these buttons.",
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  if (action === "delete") {
    try {
      await interaction.deferUpdate();
      await interaction.message.delete();
    } catch (error) {
      console.error("Failed to delete leaderboard message:", error);
    }
    return;
  }

  if (action !== "previous" && action !== "next") return;

  const page = Number(pageValue);
  if (!Number.isInteger(page) || page < 0) {
    await interaction.reply({
      content: "That leaderboard page is invalid.",
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  try {
    await interaction.deferUpdate();
    await interaction.editReply(await makeLeaderboardPage(page, ownerId));
  } catch (error) {
    console.error("Failed to update leaderboard page:", error);
    await interaction.followUp({
      content: "An error occurred while updating the leaderboard.",
      flags: MessageFlags.Ephemeral,
    });
  }
}
