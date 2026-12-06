ALTER TABLE `doctors` ADD `removed` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `doctors` ADD `portrait` text;--> statement-breakpoint
ALTER TABLE `doctors` ADD `photoVersion` text;--> statement-breakpoint
ALTER TABLE `doctors` ADD `education` text;--> statement-breakpoint
ALTER TABLE `doctors` ADD `experience` integer;