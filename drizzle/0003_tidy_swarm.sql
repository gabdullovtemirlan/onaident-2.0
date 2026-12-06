ALTER TABLE `clinics` ADD `city` text DEFAULT 'Астана' NOT NULL;--> statement-breakpoint
ALTER TABLE `doctors` ADD `city` text DEFAULT 'Астана' NOT NULL;--> statement-breakpoint
ALTER TABLE `requests` ADD `city` text DEFAULT 'Астана' NOT NULL;