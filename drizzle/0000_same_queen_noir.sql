CREATE TABLE `clinics` (
	`id` text PRIMARY KEY NOT NULL,
	`owner` text NOT NULL,
	`name` text NOT NULL,
	`address` text NOT NULL,
	`invite` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `clinics_owner_unique` ON `clinics` (`owner`);--> statement-breakpoint
CREATE UNIQUE INDEX `clinics_invite_unique` ON `clinics` (`invite`);--> statement-breakpoint
CREATE TABLE `doctors` (
	`id` text PRIMARY KEY NOT NULL,
	`owner` text NOT NULL,
	`name` text NOT NULL,
	`specialty` text NOT NULL,
	`clinic` text,
	`address` text NOT NULL,
	`price` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `doctors_owner_unique` ON `doctors` (`owner`);--> statement-breakpoint
CREATE TABLE `offers` (
	`id` text PRIMARY KEY NOT NULL,
	`request` text NOT NULL,
	`doctor` text NOT NULL,
	`slot` text NOT NULL,
	`price` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `request_doctor` ON `offers` (`request`,`doctor`);--> statement-breakpoint
CREATE TABLE `requests` (
	`id` text PRIMARY KEY NOT NULL,
	`patient` text NOT NULL,
	`service` text NOT NULL,
	`budget` integer NOT NULL,
	`status` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `slots` (
	`id` text PRIMARY KEY NOT NULL,
	`doctor` text NOT NULL,
	`time` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `doctor_time` ON `slots` (`doctor`,`time`);--> statement-breakpoint
CREATE TABLE `visits` (
	`id` text PRIMARY KEY NOT NULL,
	`slot` text NOT NULL,
	`patient` text NOT NULL,
	`name` text NOT NULL,
	`status` text NOT NULL,
	`price` integer NOT NULL
);
