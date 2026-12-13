CREATE TABLE `photos` (
	`person` text PRIMARY KEY NOT NULL,
	`data` text NOT NULL,
	`at` integer NOT NULL,
	FOREIGN KEY (`person`) REFERENCES `people`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
ALTER TABLE `reports` ADD `kind` text DEFAULT 'general' NOT NULL;