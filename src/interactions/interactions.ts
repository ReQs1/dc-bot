import { type ChatInputCommandInteraction } from "discord.js";
import type { Config } from "../config.js";

import { handleSeed } from "./seed.js";
import { handleSubmit } from "./submit.js";
import { handleReview } from "./review.js";
import { handleStatus } from "./status.js";
import { handleSkip } from "./skip.js";
import { getProfile } from "./profile.js";
import { handleLeaderboard } from "./leaderboard.js";

export const getInteractionResponse = async (
  interaction: ChatInputCommandInteraction,
  config: Config,
) => {
  switch (interaction.commandName) {
    case "seed":
      await handleSeed(interaction, config);
      break;
    case "submit":
      await handleSubmit(interaction);
      break;
    case "approve":
      await handleReview(interaction, config, "COMPLETED");
      break;
    case "reject":
      await handleReview(interaction, config, "REJECTED");
      break;
    case "status":
      await handleStatus(interaction);
      break;
    case "skip":
      await handleSkip(interaction);
      break;
    case "profile":
      getProfile(interaction);
      break;
    case "leaderboard":
      await handleLeaderboard(interaction);
      break;
  }
};
