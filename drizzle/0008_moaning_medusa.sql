ALTER TABLE `accounts` ADD `avatar` text DEFAULT '0-0-0' NOT NULL;--> statement-breakpoint
ALTER TABLE `requests` ADD `expiresAt` integer;