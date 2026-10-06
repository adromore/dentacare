export type TelegramUser = {
  /** Telegram user id as a string (ids exceed 32 bits). For private chats this is also the chat id. */
  id: string;
  firstName: string;
  lastName?: string;
  username?: string;
  languageCode?: string;
  photoUrl?: string;
  allowsWriteToPm?: boolean;
};

export function telegramDisplayName(user: Pick<TelegramUser, "firstName" | "lastName">) {
  return [user.firstName, user.lastName].filter(Boolean).join(" ");
}
