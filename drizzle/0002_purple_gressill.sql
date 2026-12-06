CREATE TABLE `patient_consents` (
	`record` text PRIMARY KEY NOT NULL,
	`patient` text NOT NULL,
	`action` text NOT NULL,
	`edition` text NOT NULL,
	`acceptedAt` text NOT NULL
);
